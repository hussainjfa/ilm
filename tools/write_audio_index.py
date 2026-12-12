"""Write app/data/audio.json: which readings have audio, how long each is, and where the MP3s live.

Run from ilm/:  python3 -I tools/write_audio_index.py [--base URL]
Durations come from file size: edge-tts writes constant 48 kbit/s MP3.
"""
import argparse
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AUDIO = os.path.join(ROOT, "audio")
OUT = os.path.join(ROOT, "app", "data", "audio.json")

ap = argparse.ArgumentParser()
ap.add_argument("--base", default="https://hussainjfa.github.io/ilm-audio/")
ap.add_argument("--from-index", help="reuse durations from an existing audio.json (when local MP3s are deleted)")
a = ap.parse_args()

items = {}
if a.from_index:
    items = json.load(open(a.from_index, encoding="utf-8"))["items"]
else:
    for f in sorted(os.listdir(AUDIO)):
        if f.endswith(".mp3"):
            items[f[:-4]] = round(os.path.getsize(os.path.join(AUDIO, f)) * 8 / 48000)
with open(OUT, "w", encoding="utf-8") as f:
    json.dump({"base": a.base, "items": items}, f, ensure_ascii=False, separators=(",", ":"))
print(f"{len(items)} readings with audio, {sum(items.values()) / 3600:.1f} hours, base {a.base}")
