#!/usr/bin/env python3
"""Records every text the app speaks with Microsoft's Egyptian neural voices.

    node tools/list-texts.mjs > texts.json
    python tools/generate-audio.py texts.json

Writes audio/<shakir|salma>/<key>.mp3 and audio/manifest.json. Only missing
clips are recorded; clips no longer used are deleted.
"""
import asyncio
import json
import sys
from pathlib import Path

import edge_tts

VOICES = {"shakir": "ar-EG-ShakirNeural", "salma": "ar-EG-SalmaNeural"}
RATE = "+0%"  # natural speed; slowing it down makes it sound robotic
# Change VERSION to record every clip again (e.g. after changing how text is spoken).
VERSION = "2"
ROOT = Path(__file__).resolve().parent.parent / "audio"


async def record(item, sem, failed):
    path = ROOT / item["voice"] / f"{item['key']}.mp3"
    async with sem:
        for attempt in range(4):
            try:
                tmp = path.with_suffix(".tmp")
                await edge_tts.Communicate(item.get("say") or item["text"], VOICES[item["voice"]], rate=RATE).save(str(tmp))
                if tmp.stat().st_size < 500:
                    raise RuntimeError("empty audio")
                tmp.replace(path)
                return
            except Exception as err:  # network hiccups: back off and retry
                if attempt == 3:
                    print(f"FAILED {item['voice']} {item['text']!r}: {err}", file=sys.stderr)
                    failed.append(item)
                else:
                    await asyncio.sleep(2 * (attempt + 1))


async def main():
    items = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    for v in VOICES:
        (ROOT / v).mkdir(parents=True, exist_ok=True)

    stamp_file = ROOT / "voice-settings.json"
    stamp = {"version": VERSION, "rate": RATE, "voices": VOICES}
    if not stamp_file.exists() or json.loads(stamp_file.read_text()) != stamp:
        print("Voice settings changed: recording every clip again")
        for v in VOICES:
            for f in (ROOT / v).glob("*.mp3"):
                f.unlink()
    stamp_file.write_text(json.dumps(stamp), encoding="utf-8")

    wanted = {(i["voice"], i["key"]) for i in items}
    for v in VOICES:
        for f in (ROOT / v).glob("*.mp3"):
            if (v, f.stem) not in wanted:
                f.unlink()
        for f in (ROOT / v).glob("*.tmp"):
            f.unlink()

    todo = [i for i in items if not (ROOT / i["voice"] / f"{i['key']}.mp3").exists()]
    print(f"{len(items)} clips needed, {len(todo)} to record")
    sem = asyncio.Semaphore(4)
    failed = []
    await asyncio.gather(*(record(i, sem, failed) for i in todo))

    manifest = {v: sorted(f.stem for f in (ROOT / v).glob("*.mp3")) for v in VOICES}
    (ROOT / "manifest.json").write_text(json.dumps(manifest, separators=(",", ":")), encoding="utf-8")
    print(f"manifest: {sum(len(k) for k in manifest.values())} clips; {len(failed)} failed")
    if len(failed) > len(todo) // 2 and todo:
        sys.exit(1)


asyncio.run(main())
