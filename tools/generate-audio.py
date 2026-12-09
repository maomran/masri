#!/usr/bin/env python3
"""Records every text the app speaks.

    node tools/list-texts.mjs > texts.json
    GEMINI_API_KEY=... python tools/generate-audio.py texts.json

Two sets of clips are made:
- Microsoft's Egyptian neural voices (Shakir, Salma) through edge-tts, free.
- Gemini text-to-speech with each conversation character's own voice and a
  Cairo accent, when GEMINI_API_KEY is set (needs billing on). It moves down a
  chain of models as each one's daily limit is used up, stops at a spending
  cap, and keeps what it made; the next run carries on.

Writes audio/<voice>/<key>.mp3 and audio/manifest.json. Only missing clips are
recorded; clips no longer used are deleted.
"""
import asyncio
import base64
import json
import os
import re
import sys
import threading
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent / "audio"

# ---------- Microsoft (edge-tts) ----------
EDGE_VOICES = {"shakir": "ar-EG-ShakirNeural", "salma": "ar-EG-SalmaNeural"}
EDGE_RATE = "+0%"  # natural speed; slowing it down makes it sound robotic
EDGE_VERSION = "2"  # change to record every Microsoft clip again

# ---------- Gemini ----------
# Each TTS model has its own daily limit (about 100 a day), so the run moves
# down this chain when one is used up. GEMINI_MODELS="a,b,c" overrides it.
GEMINI_MODELS = [m.strip() for m in (os.environ.get("GEMINI_MODELS") or
                 "gemini-3.8-flash-tts,gemini-2.5-flash-preview-tts,gemini-3.8-flash-lite-tts,gemini-2.5-pro-preview-tts").split(",") if m.strip()]
GEMINI_VERSION = "2"  # change to record every Gemini clip again
# gemini-2.5 TTS follows a style line; gemini-3.x reads any directions aloud,
# so it gets only the line (spelled as said) and the voice does the rest.
GEMINI_PROMPT = (
    "Say this in Egyptian Arabic (Cairo dialect, not Modern Standard Arabic), the way a friendly person from "
    "Cairo talks: natural relaxed pace, warm and expressive. Say \u0642 as a glottal stop and \u062c as a hard g. "
    "Read only the Arabic text, exactly as written, nothing else:\n{text}"
)
GEMINI_WORKERS = int(os.environ.get("GEMINI_WORKERS", "2"))
TIME_BUDGET = float(os.environ.get("GEMINI_MINUTES", "45")) * 60
LIMIT = int(os.environ.get("GEMINI_LIMIT") or 0)  # most clips to make in one run (0: no limit)
# Spending cap across all runs, totalled in audio/gemini-usage.json (about C$5).
BUDGET_USD = float(os.environ.get("GEMINI_BUDGET_USD") or 3.6)
USD_PER_TOKEN_IN, USD_PER_TOKEN_OUT = 0.50 / 1e6, 10.0 / 1e6
USAGE_FILE = ROOT / "gemini-usage.json"
MP3_KBPS = 48


def max_secs(text):
    """Longer than this, the model probably read the directions aloud too."""
    return 3 + 0.2 * len(text)


def uses_style_line(model):
    # Chat models (not *-tts) need to be told to read the line, not answer it.
    return model.startswith("gemini-2") or "tts" not in model


MODELS_FILE = ROOT / "gemini-models.json"  # which model made each clip, for redoing one model's clips
PROBE_FILE = ROOT / "gemini-probe.json"  # which models can make speech, checked weekly

def clean_stale(items):
    """Deletes clips no longer listed, and all clips of an engine whose settings changed."""
    stamp_file = ROOT / "voice-settings.json"
    stamp = {
        "edge": {"version": EDGE_VERSION, "rate": EDGE_RATE, "voices": EDGE_VOICES},
        "gemini": {"version": GEMINI_VERSION, "prompt": GEMINI_PROMPT, "kbps": MP3_KBPS},
    }
    old = json.loads(stamp_file.read_text()) if stamp_file.exists() else {}
    if "version" in old:  # older stamp, Microsoft voices only
        old = {"edge": old}
    for engine in stamp:
        if engine in old and old[engine] != stamp[engine] or engine == "edge" and not old:
            print(f"{engine} settings changed: its clips will be recorded again")
            for d in ROOT.iterdir():
                if d.is_dir() and (d.name in EDGE_VOICES) == (engine == "edge"):
                    for f in d.glob("*.mp3"):
                        f.unlink()
    stamp_file.write_text(json.dumps(stamp), encoding="utf-8")

    wanted = {(i["voice"], i["key"]) for i in items}
    for d in ROOT.iterdir():
        if not d.is_dir():
            continue
        for f in list(d.glob("*.mp3")) + list(d.glob("*.tmp")):
            if f.suffix == ".tmp" or (d.name, f.stem) not in wanted:
                f.unlink()


# ---------- edge-tts ----------
async def edge_record(item, sem, failed):
    import edge_tts
    path = ROOT / item["voice"] / f"{item['key']}.mp3"
    async with sem:
        for attempt in range(4):
            try:
                tmp = path.with_suffix(".tmp")
                await edge_tts.Communicate(item.get("say") or item["text"], EDGE_VOICES[item["voice"]], rate=EDGE_RATE).save(str(tmp))
                if tmp.stat().st_size < 500:
                    raise RuntimeError("empty audio")
                tmp.replace(path)
                return
            except Exception as err:  # network hiccups: back off and retry
                if attempt == 3:
                    print(f"FAILED edge {item['voice']} {item['text']!r}: {err}", file=sys.stderr)
                    failed.append(item)
                else:
                    await asyncio.sleep(2 * (attempt + 1))


async def run_edge(todo):
    sem = asyncio.Semaphore(4)
    failed = []
    await asyncio.gather(*(edge_record(i, sem, failed) for i in todo))
    return failed


# ---------- Gemini ----------
class StopRecording(Exception):
    pass


stop = threading.Event()
lock = threading.Lock()
model_now = [0]  # index into GEMINI_MODELS
made_by = json.loads(MODELS_FILE.read_text()) if MODELS_FILE.exists() else {}
usage = json.loads(USAGE_FILE.read_text()) if USAGE_FILE.exists() else {"tokens_in": 0, "tokens_out": 0, "usd": 0.0, "clips": 0}


RPM = float(os.environ.get("GEMINI_RPM") or 9)  # each model allows about 10 requests a minute
next_slot = [0.0]


def pace():
    """Spaces requests out so the per-minute limit is never hit."""
    with lock:
        now = time.time()
        slot = max(now, next_slot[0])
        next_slot[0] = slot + 60 / RPM
    time.sleep(max(0, slot - now))


def halt(why):
    if not stop.is_set():
        print(why, file=sys.stderr)
    stop.set()
    raise StopRecording()


def next_model(model, why):
    """Moves to the next model in the chain; stops when there is none."""
    with lock:
        i = model_now[0]
        if GEMINI_MODELS[i] != model:
            return  # another worker already moved on
        if i + 1 >= len(GEMINI_MODELS):
            halt(f"{why} on {model}, the last model: the next run will carry on.")
        model_now[0] = i + 1
        print(f"{why} on {model}; switching to {GEMINI_MODELS[i + 1]}", file=sys.stderr)


def list_models(key):
    """The text-to-speech models this key can use."""
    try:
        req = urllib.request.Request("https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000",
                                     headers={"x-goog-api-key": key})
        with urllib.request.urlopen(req, timeout=30) as r:
            models = json.load(r).get("models", [])
        usable = [m["name"].split("/")[-1] for m in models
                  if "generateContent" in m.get("supportedGenerationMethods", ["generateContent"])]
        names = [n for n in usable if "tts" in n]
        print("TTS models this key can use:", ", ".join(names) or "none", file=sys.stderr)
        # Any other model may also speak (each has its own daily limit). Each is
        # tested once with a short line; the answer is remembered for a week.
        probe = json.loads(PROBE_FILE.read_text()) if PROBE_FILE.exists() else {}
        week = 7 * 86400
        for n in usable:
            # Music (Lyria), image, video and agent models return audio or fail but can't read
            # a line aloud: never use them, whatever a test said.
            if "tts" in n or re.search(r"lyria|music|image|banana|genie|veo|imagen|antigravity|research|robotics|computer-use|embed", n, re.I):
                continue
            seen = probe.get(n)
            if not seen or time.time() - seen["at"] > week:
                speaks = can_speak(n, key)
                if speaks is None:
                    continue
                seen = {"speaks": speaks, "at": int(time.time())}
                probe[n] = seen
                PROBE_FILE.write_text(json.dumps(probe, indent=1, sort_keys=True), encoding="utf-8")
            if seen["speaks"]:
                names.append(n)
        speakers = [n for n in names if "tts" not in n]
        print("Other models that can speak:", ", ".join(speakers) or "none",
              f"(checked {len([n for n in usable if 'tts' not in n])} models)", file=sys.stderr)
        return names
    except Exception as err:
        print(f"Could not list models: {err}", file=sys.stderr)
        return []


def can_speak(model, key):
    """One short test request: does this model return speech in a prebuilt voice?"""
    body = json.dumps({
        "contents": [{"parts": [{"text": "أهلاً وسهلاً"}]}],
        "generationConfig": {"responseModalities": ["AUDIO"],
                             "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": "Charon"}}}},
    }).encode()
    req = urllib.request.Request(f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
                                 data=body, headers={"content-type": "application/json", "x-goog-api-key": key})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            data = json.load(r)
        add_usage(data.get("usageMetadata", {}))
        parts = data.get("candidates", [{}])[0].get("content", {}).get("parts", [])
        return any(p.get("inlineData", {}).get("mimeType", "").startswith("audio") for p in parts)
    except urllib.error.HTTPError as err:
        if err.code == 429 or err.code >= 500:
            return None  # busy or out of quota today: unknown, test again next run
        return False
    except Exception:
        return None


def add_more_models(key):
    """Each model has its own daily limit, so every TTS model the key can use
    joins the end of the chain (flash before pro, which costs more)."""
    extra = sorted((n for n in list_models(key) if n not in GEMINI_MODELS), key=lambda n: ("pro" in n, n))
    if extra and not os.environ.get("GEMINI_MODELS"):
        GEMINI_MODELS.extend(extra)


def add_usage(meta):
    with lock:
        t_in, t_out = meta.get("promptTokenCount", 0), meta.get("candidatesTokenCount", 0)
        usage["tokens_in"] += t_in
        usage["tokens_out"] += t_out
        usage["usd"] = round(usage["usd"] + t_in * USD_PER_TOKEN_IN + t_out * USD_PER_TOKEN_OUT, 4)
        usage["clips"] += 1
        USAGE_FILE.write_text(json.dumps(usage, indent=1), encoding="utf-8")


def gemini_pcm(item, key):
    for _ in range(12):
        if stop.is_set():
            raise StopRecording()
        if usage["usd"] >= BUDGET_USD:
            halt(f"Spending cap of US${BUDGET_USD} reached (total so far US${usage['usd']}).")
        model = GEMINI_MODELS[model_now[0]]
        text = GEMINI_PROMPT.format(text=item["text"]) if uses_style_line(model) else (item.get("say") or item["text"])
        body = json.dumps({
            "contents": [{"parts": [{"text": text}]}],
            "generationConfig": {
                "responseModalities": ["AUDIO"],
                "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": item["voice"].capitalize()}}},
            },
        }).encode()
        pace()
        req = urllib.request.Request(
            f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
            data=body, headers={"content-type": "application/json", "x-goog-api-key": key})
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                data = json.load(r)
        except urllib.error.HTTPError as err:
            msg = err.read().decode(errors="replace")
            # Rate-limit errors also mention "plan and billing details", so only
            # these exact messages mean the account itself can't pay.
            if re.search(r"prepayment credits are depleted|BILLING_DISABLED|billing (is )?not enabled|billing account", msg, re.I):
                halt(f"Gemini billing problem, add credit and run again: {msg[:300]}")
            if err.code == 429:
                if re.search(r"PerDay|per day|daily", msg, re.I):
                    next_model(model, "Daily limit reached")
                    continue
                wait = re.search(r'"retryDelay":\s*"(\d+)', msg)
                print(f"Per-minute limit on {model}; waiting", file=sys.stderr)
                time.sleep(min(int(wait.group(1)) + 1 if wait else 20, 65))
                continue
            if err.code == 404:
                list_models(key)
                next_model(model, "Model not found")
                continue
            if err.code in (401, 403) or (err.code == 400 and "api key" in msg.lower()):
                halt(f"Gemini key refused ({err.code}): {msg[:300]}")
            if err.code >= 500:
                time.sleep(5)
                continue
            raise RuntimeError(f"HTTP {err.code} from {model}: {msg[:200]}")
        except (urllib.error.URLError, TimeoutError):
            time.sleep(5)
            continue
        add_usage(data.get("usageMetadata", {}))
        parts = data.get("candidates", [{}])[0].get("content", {}).get("parts", [])
        part = next((p for p in parts if p.get("inlineData", {}).get("data")), None)
        if not part:
            raise RuntimeError(f"no audio in reply from {model}")
        m = re.search(r"rate=(\d+)", part["inlineData"].get("mimeType", ""))
        item["_model"] = model
        return base64.b64decode(part["inlineData"]["data"]), int(m.group(1)) if m else 24000
    raise RuntimeError("gave up after retries")


def drop_noise_burst(pcm, rate):
    """Gemini often ends a clip with ~170 ms of loud hiss after the speech: a jump
    from quiet straight to very loud, noisy sound that lasts to the end. Cut it."""
    import array
    a = array.array("h", pcm)
    w = rate // 100  # 10 ms
    n = len(a) // w
    if n < 20:
        return pcm
    rms = [(sum(x * x for x in a[i * w:(i + 1) * w]) / w) ** 0.5 for i in range(n)]
    zcr = [sum((a[j] >= 0) != (a[j + 1] >= 0) for j in range(i * w, (i + 1) * w - 1)) / w for i in range(n)]
    for k in range(max(1, n - 30), n - 4):
        if rms[k - 1] < 1500 and rms[k] > 8000 and max(rms[k:]) > 14000 and sum(zcr[k:]) / (n - k) > 0.2:
            return a[:k * w].tobytes()
    return pcm


def fade_out(pcm, rate, secs=0.04):
    import array
    a = array.array("h", pcm)
    m = min(len(a), int(rate * secs))
    for i in range(m):
        a[len(a) - m + i] = int(a[len(a) - m + i] * (m - i) / m)
    return a.tobytes()


def trim(pcm, rate):
    """Cuts the silence at both ends (16-bit mono PCM)."""
    import array
    a = array.array("h", pcm)
    loud = [i for i in range(0, len(a), 240) if max(map(abs, a[i:i + 240]), default=0) > 500]
    if not loud:
        return pcm
    pad = rate // 10
    return a[max(loud[0] - pad, 0):min(loud[-1] + 240 + pad, len(a))].tobytes()


def to_mp3(pcm, rate):
    import lameenc
    enc = lameenc.Encoder()
    enc.set_bit_rate(MP3_KBPS)
    enc.set_in_sample_rate(rate)
    enc.set_channels(1)
    enc.set_quality(2)
    return enc.encode(pcm) + enc.flush()


def gemini_record(item, key, deadline, failed, done):
    path = ROOT / item["voice"] / f"{item['key']}.mp3"
    for attempt in range(3):
        if stop.is_set() or time.time() > deadline or (LIMIT and len(done) >= LIMIT):
            stop.set()
            return
        try:
            pcm, rate = gemini_pcm(item, key)
            pcm = fade_out(trim(drop_noise_burst(pcm, rate), rate), rate)
            secs = len(pcm) / 2 / rate
            if secs < 0.3 or secs > max_secs(item["text"]):
                raise RuntimeError(f"odd length {secs:.1f}s")
            tmp = path.with_suffix(".tmp")
            tmp.write_bytes(to_mp3(pcm, rate))
            tmp.replace(path)
            with lock:
                done.append(item)
                made_by[f"{item['voice']}/{item['key']}"] = item.get("_model", "")
                MODELS_FILE.write_text(json.dumps(made_by, separators=(",", ":"), sort_keys=True), encoding="utf-8")
                if len(done) % 25 == 0:
                    print(f"  {len(done)} Gemini clips so far (US${usage['usd']} spent in total)")
            return
        except StopRecording:
            return
        except Exception as err:
            if attempt == 2:
                print(f"FAILED gemini {item['voice']} {item['text']!r}: {err}", file=sys.stderr)
                failed.append(item)


def drop_long_clips(items):
    """Deletes Gemini clips longer than the line allows (they read the directions too)."""
    n = 0
    for i in items:
        f = ROOT / i["voice"] / f"{i['key']}.mp3"
        if f.exists() and f.stat().st_size * 8 / (MP3_KBPS * 1000) > max_secs(i["text"]) + 0.5:
            f.unlink()
            n += 1
    if n:
        print(f"Deleted {n} Gemini clips that were too long; they will be made again.")


def run_gemini(todo, key):
    deadline = time.time() + TIME_BUDGET
    failed, done = [], []
    add_more_models(key)
    print(f"Gemini: models {' -> '.join(GEMINI_MODELS)}; US${usage['usd']} of US${BUDGET_USD} spent so far")
    with ThreadPoolExecutor(GEMINI_WORKERS) as pool:
        for item in todo:
            pool.submit(gemini_record, item, key, deadline, failed, done)
    print(f"Gemini: recorded {len(done)}, failed {len(failed)}, left for the next run {len(todo) - len(done) - len(failed)}; "
          f"US${usage['usd']} spent in total")

def main():
    items = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    for v in {i["voice"] for i in items}:
        (ROOT / v).mkdir(parents=True, exist_ok=True)
    clean_stale(items)

    redo = os.environ.get("GEMINI_REDO", "").strip().lower()
    gem_items = [i for i in items if i["engine"] == "gemini"]
    for i in gem_items:  # GEMINI_REDO=all, a voice such as charon, or a model such as gemini-omni-1.2-flash
        f = ROOT / i["voice"] / f"{i['key']}.mp3"
        if redo and redo in ("all", i["voice"], made_by.get(f"{i['voice']}/{i['key']}", "").lower()) and f.exists():
            f.unlink()
    drop_long_clips(gem_items)

    missing = [i for i in items if not (ROOT / i["voice"] / f"{i['key']}.mp3").exists()]
    edge_todo = [i for i in missing if i["engine"] == "edge"]
    # Conversations first, in the order they are played, then everything else.
    gem_todo = sorted((i for i in missing if i["engine"] == "gemini"), key=lambda i: i.get("order", 1e9))
    print(f"{len(items)} clips listed; to record: {len(edge_todo)} Microsoft, {len(gem_todo)} Gemini")

    edge_failed = asyncio.run(run_edge(edge_todo)) if edge_todo else []

    key = os.environ.get("GEMINI_API_KEY", "").strip()
    if gem_todo and key:
        run_gemini(gem_todo, key)
    elif gem_todo:
        print("No GEMINI_API_KEY secret: skipping the Gemini voices.")

    manifest = {d.name: sorted(f.stem for f in d.glob("*.mp3"))
                for d in sorted(ROOT.iterdir()) if d.is_dir()}
    manifest = {k: v for k, v in manifest.items() if v}
    (ROOT / "manifest.json").write_text(json.dumps(manifest, separators=(",", ":")), encoding="utf-8")
    print("manifest:", {k: len(v) for k, v in manifest.items()})
    if edge_todo and len(edge_failed) > len(edge_todo) // 2:
        sys.exit(1)


if __name__ == "__main__":
    main()
