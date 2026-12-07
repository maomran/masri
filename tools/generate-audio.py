#!/usr/bin/env python3
"""Records every text the app speaks.

    node tools/list-texts.mjs > texts.json
    GEMINI_API_KEY=... python tools/generate-audio.py texts.json

Two sets of clips are made:
- Microsoft's Egyptian neural voices (Shakir, Salma) through edge-tts, free.
- Gemini text-to-speech with each character's own voice and a Cairo accent,
  when GEMINI_API_KEY is set (needs a key with billing on: the free tier's
  daily limit is far too small). If a limit is hit, what was recorded so far
  is kept and the next run carries on.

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
GEMINI_MODELS = [m for m in [os.environ.get("GEMINI_TTS_MODEL"),
                             "gemini-2.5-flash-preview-tts", "gemini-2.5-pro-preview-tts"] if m]
GEMINI_VERSION = "1"  # change to record every Gemini clip again
GEMINI_PROMPT = (
    "Read this aloud the way a friendly person from Cairo talks: everyday Egyptian Arabic (Masri), "
    "natural relaxed pace, warm and expressive, not formal Arabic and not slow. Say ق as a glottal stop "
    "and ج as a hard g. Read only the Arabic text, exactly as written, nothing else:\n{text}"
)
GEMINI_WORKERS = int(os.environ.get("GEMINI_WORKERS", "3"))
TIME_BUDGET = float(os.environ.get("GEMINI_MINUTES", "45")) * 60


def clean_stale(items):
    """Deletes clips no longer listed, and all clips of an engine whose settings changed."""
    stamp_file = ROOT / "voice-settings.json"
    stamp = {
        "edge": {"version": EDGE_VERSION, "rate": EDGE_RATE, "voices": EDGE_VOICES},
        "gemini": {"version": GEMINI_VERSION, "prompt": GEMINI_PROMPT},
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
model_lock = threading.Lock()
model_now = [GEMINI_MODELS[0]]


def gemini_pcm(text, voice, key):
    body = json.dumps({
        "contents": [{"parts": [{"text": GEMINI_PROMPT.format(text=text)}]}],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": voice.capitalize()}}},
        },
    }).encode()
    for _ in range(8):
        if stop.is_set():
            raise StopRecording()
        model = model_now[0]
        req = urllib.request.Request(
            f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
            data=body, headers={"content-type": "application/json", "x-goog-api-key": key})
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                data = json.load(r)
        except urllib.error.HTTPError as err:
            msg = err.read().decode(errors="replace")
            if err.code == 429:
                if re.search(r"PerDay|per day|daily", msg, re.I):
                    print("Gemini daily limit reached; the next run will carry on.", file=sys.stderr)
                    stop.set()
                    raise StopRecording()
                wait = re.search(r'"retryDelay":\s*"(\d+)', msg)
                time.sleep(int(wait.group(1)) + 1 if wait else 20)
                continue
            if err.code == 404 or (err.code == 400 and "model" in msg.lower()):
                with model_lock:
                    if model_now[0] == model:
                        i = GEMINI_MODELS.index(model)
                        if i + 1 >= len(GEMINI_MODELS):
                            print(f"No Gemini TTS model works: {msg[:300]}", file=sys.stderr)
                            stop.set()
                            raise StopRecording()
                        model_now[0] = GEMINI_MODELS[i + 1]
                        print(f"Model {model} unavailable, trying {model_now[0]}", file=sys.stderr)
                continue
            if err.code in (401, 403) or (err.code == 400 and "api key" in msg.lower()):
                print(f"Gemini key refused ({err.code}): {msg[:300]}", file=sys.stderr)
                stop.set()
                raise StopRecording()
            if err.code >= 500:
                time.sleep(5)
                continue
            raise RuntimeError(f"HTTP {err.code}: {msg[:200]}")
        except (urllib.error.URLError, TimeoutError):
            time.sleep(5)
            continue
        parts = data.get("candidates", [{}])[0].get("content", {}).get("parts", [])
        part = next((p for p in parts if p.get("inlineData", {}).get("data")), None)
        if not part:
            raise RuntimeError("no audio in reply")
        m = re.search(r"rate=(\d+)", part["inlineData"].get("mimeType", ""))
        return base64.b64decode(part["inlineData"]["data"]), int(m.group(1)) if m else 24000
    raise RuntimeError("gave up after retries")


def to_mp3(pcm, rate):
    import lameenc
    enc = lameenc.Encoder()
    enc.set_bit_rate(48)
    enc.set_in_sample_rate(rate)
    enc.set_channels(1)
    enc.set_quality(2)
    return enc.encode(pcm) + enc.flush()


def gemini_record(item, key, deadline, failed, done):
    path = ROOT / item["voice"] / f"{item['key']}.mp3"
    text = item["text"]
    for attempt in range(3):
        if stop.is_set() or time.time() > deadline:
            stop.set()
            return
        try:
            pcm, rate = gemini_pcm(text, item["voice"], key)
            secs = len(pcm) / 2 / rate
            # Sometimes the model reads the instructions too, or says nothing.
            if secs < 0.3 or secs > 4 + len(text) * 0.25:
                raise RuntimeError(f"odd length {secs:.1f}s")
            path.write_bytes(to_mp3(pcm, rate))
            done.append(item)
            return
        except StopRecording:
            return
        except Exception as err:
            if attempt == 2:
                print(f"FAILED gemini {item['voice']} {text!r}: {err}", file=sys.stderr)
                failed.append(item)


def run_gemini(todo, key):
    deadline = time.time() + TIME_BUDGET
    failed, done = [], []
    with ThreadPoolExecutor(GEMINI_WORKERS) as pool:
        for item in todo:
            pool.submit(gemini_record, item, key, deadline, failed, done)
    print(f"Gemini: recorded {len(done)}, failed {len(failed)}, left for the next run {len(todo) - len(done) - len(failed)}")


def main():
    items = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    for v in {i["voice"] for i in items}:
        (ROOT / v).mkdir(parents=True, exist_ok=True)
    clean_stale(items)

    missing = [i for i in items if not (ROOT / i["voice"] / f"{i['key']}.mp3").exists()]
    edge_todo = [i for i in missing if i["engine"] == "edge"]
    gem_todo = [i for i in missing if i["engine"] == "gemini"]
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
