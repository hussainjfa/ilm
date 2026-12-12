"""Export readings as plain text for writing quiz cards, and check/merge the cards afterwards.

  python3 -I tools/export_for_quiz.py export      -> quiz/src/<group>.txt
  python3 -I tools/export_for_quiz.py merge       -> checks quiz/cards/*.json, writes app/data/quiz.json

Every card must quote its source: `ar` has to be an exact piece of the text of block `b`
in reading `rid` (ignoring vowel marks and spacing). Cards that fail this are dropped and listed.
"""
import glob
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BOOKS = os.path.join(ROOT, "app", "data", "books")
QUIZ = os.path.join(ROOT, "quiz")

GROUPS = {
    "tibyan": [("tibyan", None)],
    "nur-1": [("nur-yaqin", (1, 25))],
    "nur-2": [("nur-yaqin", (26, 50))],
    "nur-3": [("nur-yaqin", (51, 75))],
    "mutun": [("sanusiyya", None), ("arbain", None)],   # safina dropped Dec 2026
    "abishuja": [("abishuja", None)],
    "bidaya": [("bidaya", None)],
    "maqsad": [("maqsad", None)],
}


def load(book_id):
    return json.load(open(os.path.join(BOOKS, f"{book_id}.json"), encoding="utf-8"))


def export():
    os.makedirs(os.path.join(QUIZ, "src"), exist_ok=True)
    os.makedirs(os.path.join(QUIZ, "cards"), exist_ok=True)
    for g, parts in GROUPS.items():
        out = []
        for book_id, rng in parts:
            b = load(book_id)
            out.append(f"# BOOK {b['id']}: {b['title']} — {b['author']}\n")
            for i, r in enumerate(b["readings"], 1):
                if rng and not (rng[0] <= i <= rng[1]):
                    continue
                if r["title"].startswith("(اختياري)"):
                    continue
                out.append(f"\n## READING {r['id']} — {r['title']}\n")
                for bi, blk in enumerate(r["blocks"]):
                    tag = "H" if blk["t"] in ("h", "s") else "P"
                    out.append(f"[b{bi}|{tag}] {blk['x']}\n")
        path = os.path.join(QUIZ, "src", f"{g}.txt")
        with open(path, "w", encoding="utf-8") as f:
            f.write("".join(out))
        print(g, sum(1 for line in out if line.startswith("\n## READING")), "readings,", os.path.getsize(path) // 1024, "KB")


DIAC = re.compile(r"[ً-ْٰـ]")


def norm(t):
    t = DIAC.sub("", t)
    t = re.sub(r"[أإآٱ]", "ا", t).replace("ى", "ي").replace("ة", "ه")
    t = re.sub(r"[^\w\s]", " ", t)
    return re.sub(r"\s+", " ", t).strip()


def merge():
    readings = {}
    for f in glob.glob(os.path.join(BOOKS, "*.json")):
        b = json.load(open(f, encoding="utf-8"))
        for r in b["readings"]:
            readings[r["id"]] = (b["id"], r)
    cards, bad, seen = [], [], set()
    files = []
    for f in sorted(glob.glob(os.path.join(QUIZ, "cards", "*.json"))):
        rv = os.path.join(QUIZ, "reviewed", os.path.basename(f))
        files.append(rv if os.path.exists(rv) else f)   # reviewed version wins when present
    for f in files:
        for c in json.load(open(f, encoding="utf-8")):
            rid, bi = c.get("rid"), c.get("b")
            why = None
            if rid not in readings:
                why = "unknown reading"
            else:
                blocks = readings[rid][1]["blocks"]
                if not isinstance(bi, int) or not (0 <= bi < len(blocks)):
                    why = "bad block"
                elif len(norm(c.get("ar", ""))) < 6 or norm(c["ar"]) not in norm(blocks[bi]["x"]):
                    # allow the quote to sit in a neighbouring block (agents sometimes cite one off)
                    near = [k for k in range(max(0, bi - 2), min(len(blocks), bi + 3)) if norm(c.get("ar", "")) in norm(blocks[k]["x"])]
                    if near and len(norm(c.get("ar", ""))) >= 6:
                        c["b"] = near[0]
                    else:
                        why = "quote not found in text"
            if not why and (not c.get("q") or not c.get("a")):
                why = "missing question/answer"
            if why:
                bad.append((f.split("/")[-1], rid, c.get("q", "")[:60], why))
                continue
            key = (rid, c["q"])
            if key in seen:
                continue
            seen.add(key)
            c["book"] = readings[rid][0]
            c["id"] = f"{rid}#{sum(1 for x in cards if x['rid'] == rid) + 1}"
            cards.append({k: c[k] for k in ("id", "rid", "book", "b", "q", "a", "ar") if k in c} | ({"t": c["t"]} if c.get("t") else {}))
    with open(os.path.join(ROOT, "app", "data", "quiz.json"), "w", encoding="utf-8") as f:
        json.dump(cards, f, ensure_ascii=False, separators=(",", ":"))
    per = {}
    for c in cards:
        per[c["book"]] = per.get(c["book"], 0) + 1
    print("cards kept:", len(cards), per)
    print("dropped:", len(bad))
    for x in bad:
        print("  ", x)


if __name__ == "__main__":
    {"export": export, "merge": merge}[sys.argv[1]]()
