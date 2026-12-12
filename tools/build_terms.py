"""Build app/data/terms.json from the key-term lists in quiz/terms/ (reviewed copies in quiz/terms_reviewed/ win).

For every term it finds a real example in the books of that subject: the first passage where the
term occurs (ignoring vowel marks), with a short window of words around it and a link to the spot.
Run from ilm/:  python3 -I tools/build_terms.py
"""
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BOOKS = os.path.join(ROOT, "app", "data", "books")

SETS = [  # id, English name, Arabic name, books searched for examples
    ("arabic", "Reading classical Arabic", "مفاتيح قراءة الكتب", ["bidaya", "maqsad", "abishuja", "sanusiyya", "arbain", "nur-yaqin", "tibyan"]),
    ("fiqh", "Fiqh", "الفقه", ["abishuja"]),
    ("aqidah", "'Aqidah", "العقيدة", ["sanusiyya", "maqsad"]),
    ("asma", "Names of Allah", "أسماء الله الحسنى", ["maqsad"]),
    ("hadith", "Hadith", "الحديث", ["arbain"]),
    ("quran", "Quran", "القرآن وعلومه", ["tibyan"]),
    ("seerah", "Seerah", "السيرة", ["nur-yaqin"]),
    ("tazkiyah", "Tazkiyah", "التزكية", ["bidaya"]),
]

DIAC = re.compile(r"[ً-ٰٟـ]")


def norm(t):
    t = DIAC.sub("", t)
    t = re.sub(r"[أإآٱ]", "ا", t).replace("ى", "ي").replace("ة", "ه")
    return t


def tokens(t):
    return [re.sub(r"[^ء-ي]", "", norm(w)) for w in t.split(" ")]


def find_example(term, book_ids, cache):
    """First occurrence of the term (as whole words; a leading و/ف/ب/ل/ال on the first word is allowed)."""
    tt = [w for w in tokens(term.replace("…", " ")) if w]
    if not tt:
        return None, 0
    hits, first = 0, None
    for bid in book_ids:
        book = cache.setdefault(bid, json.load(open(os.path.join(BOOKS, f"{bid}.json"), encoding="utf-8")))
        for r in book["readings"]:
            if r["title"].startswith("(اختياري)"):
                continue
            for bi, blk in enumerate(r["blocks"]):
                raw = blk["x"].split(" ")
                tk = tokens(blk["x"])
                for i in range(len(tk) - len(tt) + 1):
                    w0 = tk[i]
                    ok0 = w0 == tt[0] or any(w0 == p + tt[0] for p in ("و", "ف", "ب", "ل", "ال", "وال", "فال", "بال"))
                    if ok0 and tk[i + 1:i + len(tt)] == tt[1:]:
                        hits += 1
                        if first is None or (len(raw) < first[4] and hits < 40):
                            a, z = max(0, i - 7), min(len(raw), i + len(tt) + 7)
                            ex = ("… " if a > 0 else "") + " ".join(raw[a:z]) + (" …" if z < len(raw) else "")
                            first = (bid, r["id"], bi, ex, len(raw))
    if not first:
        return None, 0
    return {"book": first[0], "rid": first[1], "b": first[2], "ex": first[3]}, hits


def find_in_jalalayn(term):
    """Tafsir formulas (وفي قراءة، نزلت في …) live in the Jalalayn text, not in al-Tibyan."""
    tt = [w for w in tokens(term) if w]
    jdir = os.path.join(ROOT, "app", "data", "jalalayn")
    hits, first = 0, None
    for n in range(1, 115):
        s = json.load(open(os.path.join(jdir, f"{n}.json"), encoding="utf-8"))
        for a in s["ayat"]:
            raw = a["x"].split(" ")
            tk = tokens(a["x"])
            for i in range(len(tk) - len(tt) + 1):
                if tk[i:i + len(tt)] == tt or (tk[i] in ("و" + tt[0], "ف" + tt[0]) and tk[i + 1:i + len(tt)] == tt[1:]):
                    hits += 1
                    if first is None:
                        lo, hi = max(0, i - 7), min(len(raw), i + len(tt) + 7)
                        first = {"tafsir": n, "ex": ("… " if lo else "") + " ".join(raw[lo:hi]) + (" …" if hi < len(raw) else "")}
    return first, hits


def main():
    cache, out, report = {}, [], []
    for sid, en, ar, books in SETS:
        src = None
        for d in ("terms_reviewed", "terms"):
            p = os.path.join(ROOT, "quiz", d, f"{sid}.json")
            if os.path.exists(p):
                src = p
                break
        if not src:
            report.append(f"{sid}: no list yet")
            continue
        items, missing = [], []
        for k, t in enumerate(json.load(open(src, encoding="utf-8"))):
            ex, hits = None, 0
            for alt in [x.strip() for x in re.split(r"[/،]| أو ", t["ar"]) if x.strip()]:   # "سرية / السرايا": try each form
                e, h = find_example(alt, books, cache)
                if not e and sid == "quran":
                    e, h = find_in_jalalayn(alt)
                hits += h
                ex = ex or e
            item = {"id": f"term:{sid}:{norm(t['ar'])}", "ar": t["ar"], "tr": t.get("tr", ""), "en": t["en"], "note": t.get("note", "")}
            if ex:
                item.update(ex)
            else:
                missing.append(t["ar"])
            item["n"] = hits
            items.append(item)
        out.append({"id": sid, "en": en, "ar": ar, "terms": items})
        report.append(f"{sid}: {len(items)} terms, {len(items) - len(missing)} with an example; none found for: {', '.join(missing) or '—'}")
    with open(os.path.join(ROOT, "app", "data", "terms.json"), "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    print("\n".join(report))


if __name__ == "__main__":
    main()
