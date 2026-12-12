"""Find Quran quotations in a text by matching against the Quran (taken from the ﴿ ﴾ quotes in Tafsir al-Jalalayn).

Used for books printed fully vowelled (al-Maqsad al-Asna), where "vowelled words = ayah" doesn't work.
A run of 4+ consecutive words that occurs in the Quran (ignoring vowels and spelling variants) counts as an ayah,
except a few dhikr phrases that people say in ordinary speech.
"""
import glob
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
N = 4

DIAC = re.compile(r"[ً-ٰٟۖ-ۭـ]")


def norm_word(w):
    w = DIAC.sub("", w)
    w = re.sub(r"[أإآٱ]", "ا", w).replace("ى", "ي").replace("ة", "ه").replace("ؤ", "و").replace("ئ", "ي")
    return re.sub(r"[^ء-ي]", "", w)


DHIKR = {tuple(norm_word(w) for w in p.split()) for p in [
    "بسم الله الرحمن الرحيم", "الحمد لله رب العالمين", "لا إله إلا الله", "لا إله إلا هو",
    "إنا لله وإنا إليه راجعون", "حسبنا الله ونعم الوكيل", "سبحان الله وبحمده", "لا حول ولا قوة إلا بالله",
    # hadith / du'a / prose wording that happens to match an ayah (checked against al-Maqsad, Dec 2026)
    "من كان يؤمن بالله واليوم الآخر", "الله لا إله إلا أنت", "لا إله إلا أنت", "الله في الدنيا والآخرة",
]}

_index = None


def index():
    """4-gram -> (surah, ayah) for the whole Quran."""
    global _index
    if _index is None:
        _index = {}
        names = json.load(open(os.path.join(ROOT, "app", "data", "jalalayn", "index.json"), encoding="utf-8"))
        for s in names:
            data = json.load(open(os.path.join(ROOT, "app", "data", "jalalayn", f"{s['n']}.json"), encoding="utf-8"))
            for a in data["ayat"]:
                words = [norm_word(w) for f in re.findall(r"﴿([^﴾]*)﴾", a["x"]) for w in f.split()]
                words = [w for w in words if w]
                for i in range(len(words) - N + 1):
                    _index.setdefault(tuple(words[i:i + N]), (s["name"], a["n"]))
    return _index


def find_ayat(text):
    """Return [(start_word, end_word, ref)] spans in text.split(' ') that quote the Quran."""
    idx = index()
    raw = text.split(" ")
    keep = [(k, norm_word(w)) for k, w in enumerate(raw)]
    keep = [(k, w) for k, w in keep if w]          # skip punctuation-only tokens
    hit = [False] * len(keep)
    refs = {}
    for i in range(len(keep) - N + 1):
        g = tuple(w for _, w in keep[i:i + N])
        if g in idx:
            for j in range(i, i + N):
                hit[j] = True
            refs.setdefault(i, idx[g])
    spans, i = [], 0
    while i < len(keep):
        if not hit[i]:
            i += 1
            continue
        j = i
        while j + 1 < len(keep) and hit[j + 1]:
            j += 1
        words = tuple(w for _, w in keep[i:j + 1])
        if words not in DHIKR:
            ref = next((refs[k] for k in range(i, j + 1) if k in refs), None)
            spans.append((keep[i][0], keep[j][0], ref))
        i = j + 1
    return spans


def replace_ayat(text, marker="، الآية ،"):
    words = text.split(" ")
    spans = find_ayat(text)
    out, k = [], 0
    for a, b, _ in spans:
        out.extend(words[k:a])
        out.append(marker)
        k = b + 1
    out.extend(words[k:])
    return " ".join(out)
