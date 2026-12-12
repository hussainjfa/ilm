"""Generate audio for every reading of the books that get audio (al-Tibyan is skipped on purpose:
it quotes ayat without vowel marks, so they can't be detected and would be read by the computer voice).

Resumable: readings that already have an MP3 are skipped. Runs a few at a time.
Run from ilm/:  .venv/bin/python tools/make_all_audio.py
"""
import asyncio
import json
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import edge_tts  # noqa: E402
from make_audio import BOOKS, OUT, QURAN_MATCH_BOOKS, reading_text, speakable  # noqa: E402

AUDIO_BOOKS = ["maqsad"]   # earlier runs: sanusiyya, arbain, bidaya, nur-yaqin, abishuja (and the dropped safina)
VOICE, RATE = "ar-SA-HamedNeural", "-5%"
PARALLEL = 3


async def one(rid, sem, stats):
    path = os.path.join(OUT, rid + ".mp3")
    if os.path.exists(path) and os.path.getsize(path) > 10_000:
        stats["skipped"] += 1
        return
    text = speakable(reading_text(rid), rid.rsplit("-", 1)[0] in QURAN_MATCH_BOOKS)
    async with sem:
        for attempt in range(4):
            try:
                tmp = path + ".part"
                await edge_tts.Communicate(text, VOICE, rate=RATE).save(tmp)
                os.replace(tmp, path)
                stats["done"] += 1
                print(f"[{stats['done'] + stats['skipped']}/{stats['total']}] {rid} {os.path.getsize(path) / 1e6:.1f} MB", flush=True)
                return
            except Exception as e:  # network hiccup or throttling: wait and retry
                print(f"  retry {rid} ({attempt + 1}): {e}", flush=True)
                await asyncio.sleep(10 * (attempt + 1))
        stats["failed"].append(rid)


async def main():
    os.makedirs(OUT, exist_ok=True)
    ids = []
    for b in AUDIO_BOOKS:
        book = json.load(open(os.path.join(BOOKS, f"{b}.json"), encoding="utf-8"))
        ids += [r["id"] for r in book["readings"]]
    stats = {"done": 0, "skipped": 0, "failed": [], "total": len(ids)}
    sem = asyncio.Semaphore(PARALLEL)
    t0 = time.time()
    await asyncio.gather(*(one(rid, sem, stats) for rid in ids))
    print(f"finished in {(time.time() - t0) / 60:.0f} min: {stats['done']} made, {stats['skipped']} already there, "
          f"{len(stats['failed'])} failed {stats['failed']}")


if __name__ == "__main__":
    asyncio.run(main())
