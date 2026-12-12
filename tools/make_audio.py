"""Make MP3 audio for readings with Microsoft's neural Arabic voices (edge-tts).

Usage (from ilm/):
  .venv/bin/python tools/make_audio.py nur-yaqin-2 bidaya-1 safina-1
No tashkeel step: tested Mishkal (Dec 2026) and Microsoft's built-in vowelling sounded better.
Options: --voice ar-SA-HamedNeural  --rate -5%  --words N (only the first N words, for short clips)

Ayat are skipped and replaced with «الآية»: the voice does not know tajwid. Detection is a
heuristic: a run of 4+ fully-vowelled words, or text inside ﴿ ﴾. Unvowelled ayat are missed.
"""
import argparse
import asyncio
import json
import os
import re

import edge_tts

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BOOKS = os.path.join(ROOT, "app", "data", "books")
OUT = os.path.join(ROOT, "audio")

DIAC = re.compile(r"[ً-ْ]")
LETTER = re.compile(r"[ء-ي]")
HONORIFICS = {
    "ﷺ": " صلى الله عليه وسلم ",
    "﵊": " عليه الصلاة والسلام ",
    "﵎": " تبارك وتعالى ",
    "﵁": " رضي الله عنه ",
    "﵂": " رضي الله عنها ",
    "﵃": " رضي الله عنهم ",
    "﵀": " رحمه الله ",
    "﷿": " عز وجل ",
    "﷽": " بسم الله الرحمن الرحيم ",
}
AYAH = " ، الآية ، "


def vowelled(word):
    return len(DIAC.findall(word)) >= 2


def skip_ayat(text):
    """Replace ayat with «الآية». Ayat in these editions are vowelled while the prose is not,
    so any stretch where 3 of 5 neighbouring words carry 2+ vowel marks is treated as an ayah."""
    text = re.sub(r"﴿[^﴾]*﴾", AYAH, text)
    words = text.split(" ")
    v = [vowelled(w) for w in words]
    mark = [False] * len(words)
    for i in range(len(words)):
        win = v[i:i + 5]
        if sum(win) >= 3:
            idx = [i + k for k, x in enumerate(win) if x]
            for k in range(idx[0], idx[-1] + 1):
                mark[k] = True
    out, in_ayah = [], False
    for w, m in zip(words, mark):
        if m:
            if not in_ayah:
                out.append(AYAH.strip())
            in_ayah = True
        else:
            in_ayah = False
            out.append(w)
    return " ".join(out)


def norm_plain(t):
    return re.sub(r"[أإآ]", "ا", DIAC.sub("", t))


QURAN_MATCH_BOOKS = {"maqsad"}   # fully vowelled editions: find ayat by matching the Quran text instead


def speakable(text, quran_match=False):
    for k, v in HONORIFICS.items():
        text = text.replace(k, v)
    text = re.sub(r"«[٠-٩0-9]+»|\(\s*[٠-٩0-9]+\s*\)|\[[٠-٩0-9]+\]", "", text)   # footnote markers
    text = re.sub(r"\(\s*(فصل)\s*\)", r"\1.", text)
    if quran_match:
        from quran_match import replace_ayat
        text = re.sub(r"﴿[^﴾]*﴾", AYAH, text)
        # The hadith listing the 99 names opens with the same words as al-Hashr 22–24: read it in full.
        text = "\n".join(line if ("احصاها دخل" in norm_plain(line) or "القدوس السلام" in norm_plain(line)) else replace_ayat(line, AYAH.strip())
                         for line in text.split("\n"))
    else:
        text = skip_ayat(text)
    text = text.replace("…", "،")
    text = re.sub(r"[()\[\]«»\"]", " ", text)
    text = re.sub(r"(،\s*){2,}", "، ", text)
    return re.sub(r"\s+", " ", text).strip()


def reading_text(rid):
    book_id = rid.rsplit("-", 1)[0]
    book = json.load(open(os.path.join(BOOKS, f"{book_id}.json"), encoding="utf-8"))
    r = next(x for x in book["readings"] if x["id"] == rid)
    title = r["title"].split(":")[0] if r["title"].startswith("الدرس") else r["title"]
    parts = [title + "."]
    for b in r["blocks"]:
        parts.append(b["x"] + ("." if b["t"] == "h" else ""))
    return "\n".join(parts)


async def make(rid, voice, rate, max_words):
    text = speakable(reading_text(rid), rid.rsplit("-", 1)[0] in QURAN_MATCH_BOOKS)
    if max_words:
        text = " ".join(text.split()[:max_words])
    name = rid + (f"-{max_words}w" if max_words else "")
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, name + ".txt"), "w", encoding="utf-8") as f:
        f.write(text)
    path = os.path.join(OUT, name + ".mp3")
    await edge_tts.Communicate(text, voice, rate=rate).save(path)
    print(f"{name}: {len(text.split())} words, {os.path.getsize(path) / 1e6:.1f} MB")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("readings", nargs="+")
    ap.add_argument("--voice", default="ar-SA-HamedNeural")
    ap.add_argument("--rate", default="-5%")
    ap.add_argument("--words", type=int, default=0)
    a = ap.parse_args()
    for rid in a.readings:
        asyncio.run(make(rid, a.voice, a.rate, a.words))


if __name__ == "__main__":
    main()
