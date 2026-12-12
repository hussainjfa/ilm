"""Turn the raw downloaded books (raw/) into app data (app/data/).

Each book becomes a list of short "readings" (about 10-15 minutes each).
A reading is a list of blocks: {"t": "h", "x": heading} or {"t": "p", "x": paragraph}.
Footnotes are kept per reading in "fn".

Run:  python3 -I tools/build_books.py   (from the ilm/ folder)
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "raw")
OUT = os.path.join(ROOT, "app", "data")

TARGET_WORDS = 900   # aim for ~10-15 min of careful reading
MAX_WORDS = 1400
MIN_WORDS = 350

BOOKS = [
    # id, source, file, subject, level, title, author, short note
    dict(id="tibyan", src="turath", sid=1969, subject="quran", level=1,
         title="التبيان في آداب حملة القرآن", author="الإمام النووي (ت ٦٧٦هـ)"),
    dict(id="nur-yaqin", src="turath", sid=23692, subject="seerah", level=1,
         title="نور اليقين في سيرة سيد المرسلين", author="الشيخ محمد الخضري (ت ١٣٤٥هـ)"),
    dict(id="sanusiyya", src="openiti", file="openiti_sanusiyya.txt", subject="aqidah", level=1,
         title="أم البراهين (متن السنوسية)", author="الإمام محمد بن يوسف السنوسي (ت ٨٩٥هـ)"),
    dict(id="safina", src="openiti", file="openiti_safina.txt", subject="fiqh", level=1,
         title="سفينة النجا", author="الشيخ سالم بن سمير الحضرمي (ت ١٢٧١هـ)"),
    dict(id="arbain", src="turath", sid=12836, subject="hadith", level=1,
         title="الأربعون النووية", author="الإمام النووي (ت ٦٧٦هـ)"),
    dict(id="bidaya", src="turath", sid=12718, subject="tazkiyah", level=1,
         title="بداية الهداية", author="الإمام أبو حامد الغزالي (ت ٥٠٥هـ)"),
]

AR_DIGITS = str.maketrans("0123456789", "٠١٢٣٤٥٦٧٨٩")


def words(s):
    return len(s.split())


# ---------------------------------------------------------------- turath (Shamela)

TITLE_SPAN = re.compile(r'<span data-type="title"[^>]*>(.*?)</span>', re.S)
FN_SEP = re.compile(r"\n_{5,}\n")
SENT_END = re.compile(r"[.!؟?:»\"\)\]﴾﴿]\s*$")


def turath_blocks(sid):
    """Return a flat list of blocks for the whole book plus footnotes attached to blocks."""
    d = json.load(open(os.path.join(RAW, f"turath_{sid}.json"), encoding="utf-8"))
    blocks = []
    for page in d["pages"]:
        page_start = True
        text = page["text"]
        notes = []
        parts = FN_SEP.split(text, maxsplit=1)
        if len(parts) == 2:
            text, fn = parts
            notes = [n.strip() for n in fn.split("\n") if n.strip()]
        for line in text.split("\n"):
            line = line.strip()
            if not line:
                continue
            m = TITLE_SPAN.search(line)
            if m:
                before = line[: m.start()].strip()
                if before:
                    blocks.append({"t": "p", "x": clean(before)})
                blocks.append({"t": "h", "x": clean(m.group(1))})
                rest = line[m.end():].strip()
                if rest:
                    blocks.append({"t": "p", "x": clean(rest)})
            else:
                line = clean(line)
                prev = blocks[-1] if blocks else None
                # a paragraph cut by a printed-page break: no sentence-ending mark before the break
                if page_start and prev and prev["t"] == "p" and not SENT_END.search(prev["x"]):
                    prev["x"] += " " + line
                else:
                    blocks.append({"t": "p", "x": line})
            page_start = False
        if notes and blocks:
            blocks[-1].setdefault("fn", []).extend(clean(n) for n in notes)
    return [b for b in blocks if b["x"]]


def clean(s):
    s = re.sub(r"<[^>]+>", "", s)
    s = re.sub(r"[ \t ]+", " ", s)
    return s.strip()


# ---------------------------------------------------------------- OpenITI

def openiti_blocks(fname, stop_at=None):
    lines = open(os.path.join(RAW, fname), encoding="utf-8-sig").read().split("\n")
    paras = []
    for line in lines:
        if line.startswith("#META") or line.startswith("######"):
            continue
        if stop_at and stop_at in line:
            break
        if line.startswith("# "):
            paras.append(line[2:])
        elif line.startswith("~~"):
            if paras:
                paras[-1] += " " + line[2:]
        elif line.strip() and paras:
            paras[-1] += " " + line.strip()
    blocks = []
    for p in paras:
        p = re.sub(r"PageV\d+P\d+", "", p)
        p = re.sub(r"\bms\d+\b", "", p)
        p = re.sub(r"\|\s*\d+\s*", "", p)            # OpenITI section markers  "| 1 (...) 1"
        p = re.sub(r"\)\s*\d+\s*$", ")", p)
        p = re.sub(r"\(\s*ص\s*\)\s*", "", p)          # "( ص )" = matn marker
        p = mechanical_fixes(p)
        p = clean(p)
        if p:
            blocks.append({"t": "p", "x": p})
    return blocks


def mechanical_fixes(s):
    """Only spacing/typing slips that do not change meaning."""
    s = s.replace("لاإله", "لا إله").replace("إلاالله", "إلا الله")
    s = re.sub(r"\s+([،,.:؛])", r"\1", s)
    s = re.sub(r"([،,:؛])(?=\S)", r"\1 ", s)
    s = re.sub(r"\(\s*فصل\s*\)", "(فصل)", s)
    return s


# ---------------------------------------------------------------- per-book shaping

def safina_blocks():
    blocks = openiti_blocks("openiti_safina.txt", stop_at="متن سفينة الصلاة")
    # first two paragraphs are basmala + khutba
    return blocks


def sanusiyya_blocks():
    return [b for b in openiti_blocks("openiti_sanusiyya.txt") if b["x"] != "متن السنوسية"]


def split_sections(blocks):
    """Group blocks into sections that start at each heading."""
    sections, cur = [], {"title": None, "blocks": []}
    for b in blocks:
        if b["t"] == "h":
            if cur["blocks"] or cur["title"]:
                sections.append(cur)
            cur = {"title": b["x"], "blocks": [b]}
        else:
            cur["blocks"].append(b)
    if cur["blocks"]:
        sections.append(cur)
    return sections


def sec_words(sec):
    return sum(words(b["x"]) for b in sec["blocks"])


def chunk_paragraphs(blocks, title):
    """Split a long run of blocks into readings near TARGET_WORDS at paragraph boundaries."""
    out, cur, n = [], [], 0
    for b in blocks:
        w = words(b["x"])
        if cur and n + w > MAX_WORDS or (cur and n >= TARGET_WORDS and b["t"] == "p" and n + w > TARGET_WORDS * 1.15):
            out.append(cur)
            cur, n = [], 0
        cur.append(b)
        n += w
    if cur:
        if out and n < MIN_WORDS / 2:
            out[-1].extend(cur)
        else:
            out.append(cur)
    return out


def make_readings(blocks, fallback_title):
    sections = split_sections(blocks)
    readings, cur, cur_titles, n = [], [], [], 0

    def flush():
        nonlocal cur, cur_titles, n
        if cur:
            readings.append({"titles": cur_titles, "blocks": cur})
        cur, cur_titles, n = [], [], 0

    for sec in sections:
        w = sec_words(sec)
        if w > MAX_WORDS:
            flush()
            parts = chunk_paragraphs(sec["blocks"], sec["title"])
            for i, part in enumerate(parts):
                t = sec["title"] or fallback_title
                readings.append({"titles": [t + (f" ({i + 1})" if len(parts) > 1 else "")], "blocks": part})
            continue
        if cur and n + w > TARGET_WORDS * 1.2:
            flush()
        cur.extend(sec["blocks"])
        if sec["title"]:
            cur_titles.append(sec["title"])
        n += w
        if n >= TARGET_WORDS:
            flush()
    flush()
    # merge a tiny last reading into the previous one
    if len(readings) > 1 and sum(words(b["x"]) for b in readings[-1]["blocks"]) < MIN_WORDS:
        last = readings.pop()
        readings[-1]["blocks"].extend(last["blocks"])
        readings[-1]["titles"].extend(last["titles"])
    return readings


def merge_tiny(readings):
    """Fold any reading shorter than MIN_WORDS into its neighbour."""
    rw = lambda r: sum(words(b["x"]) for b in r["blocks"])
    changed = True
    while changed and len(readings) > 1:
        changed = False
        for i, r in enumerate(readings):
            if rw(r) < MIN_WORDS:
                j = i + 1 if i == 0 else i - 1
                a, b = (r, readings[j]) if j > i else (readings[j], r)
                merged = {"titles": a["titles"] + b["titles"], "blocks": a["blocks"] + b["blocks"]}
                lo = min(i, j)
                readings[lo:lo + 2] = [merged]
                changed = True
                break
    return readings


DIAC = re.compile(r"[\u064B-\u0652\u0670\u0640]")


def is_basmala(t):
    return DIAC.sub("", t).strip() == "بسم الله الرحمن الرحيم"


def first_words(blocks, n=6):
    """For mutun without headings: name the reading after its first real paragraph."""
    for b in blocks:
        x = b["x"]
        if is_basmala(x) or x.startswith("الحمد لله"):
            continue
        x = re.sub(r"^\(?فصل\)?\s*", "", x)
        w = x.split()
        if len(w) < 4:
            continue
        return " ".join(w[:n]).rstrip("،,:.؛") + (" …" if len(w) > n else "")
    return ""


def reading_title(titles, fallback, i, blocks=()):
    titles = [t for t in titles if t and not is_basmala(t)]
    if not titles:
        fw = first_words(blocks)
        return f"الدرس {str(i + 1).translate(AR_DIGITS)}: {fw}" if fw else f"الدرس {str(i + 1).translate(AR_DIGITS)}"
    if len(titles) == 1:
        return titles[0]
    return f"{titles[0]} … {titles[-1]}"


DENSE = {"arbain": 380, "safina": 330, "sanusiyya": 300}   # mutun: shorter readings


def build_book(cfg):
    global TARGET_WORDS, MAX_WORDS, MIN_WORDS
    TARGET_WORDS = DENSE.get(cfg["id"], 900)
    MAX_WORDS = int(TARGET_WORDS * 1.55)
    MIN_WORDS = int(TARGET_WORDS * 0.4)
    if cfg["src"] == "turath":
        blocks = turath_blocks(cfg["sid"])
        source = f"https://shamela.ws/book/{cfg['sid']}"
    elif cfg["id"] == "safina":
        blocks = safina_blocks()
        source = "OpenITI corpus (from Shamela repository book 37367)"
    else:
        blocks = sanusiyya_blocks()
        source = "OpenITI corpus (JK001240)"

    if cfg["id"] in ("safina", "sanusiyya"):
        # no headings in these mutun: plain chunking
        readings = [{"titles": [], "blocks": part} for part in chunk_paragraphs(blocks, cfg["title"])]
    else:
        readings = make_readings(blocks, cfg["title"])
    readings = merge_tiny(readings)

    out = []
    for i, r in enumerate(readings):
        fn = []
        body = []
        for b in r["blocks"]:
            body.append({"t": b["t"], "x": b["x"]})
            fn.extend(b.get("fn", []))
        w = sum(words(b["x"]) for b in body)
        out.append({
            "id": f"{cfg['id']}-{i + 1}",
            "title": reading_title(r["titles"], cfg["title"], i, r["blocks"]),
            "words": w,
            "minutes": max(3, round(w / (45 if cfg["id"] in DENSE else 70))),   # slow, reflective Arabic reading
            "blocks": body,
            "fn": fn,
        })
    book = {k: cfg[k] for k in ("id", "subject", "level", "title", "author")}
    book["source"] = source
    book["readings"] = out
    return book


# ---------------------------------------------------------------- Jalalayn

def build_jalalayn():
    d = json.load(open(os.path.join(RAW, "turath_12876.json"), encoding="utf-8"))
    pages = d["pages"]
    heads = d["٘"]["ٚ"]
    # page numbers in headings are 1-based indexes into pages
    marks = []
    for h in heads:
        marks.append((h["page"], h["level"], h["title"].strip()))
    surahs = []
    lead = "\n".join(clean(pages[p]["text"]) for p in range(0, marks[0][0] - 1)).strip()
    for i, (pg, lvl, title) in enumerate(marks):
        end = marks[i + 1][0] if i + 1 < len(marks) else len(pages) + 1
        text = "\n".join(clean(TITLE_SPAN.sub("", pages[p - 1]["text"])) for p in range(pg, end) if p - 1 < len(pages))
        text = text.strip()
        if lvl == 1:
            surahs.append({"name": title, "ayat": []})
            if i == 0 and lead:
                surahs[-1]["ayat"].append({"n": "١", "x": lead})
            # the surah's first ayah comes under the surah heading itself
            if text:
                surahs[-1]["ayat"].append({"n": "١", "x": text})
        elif surahs:
            if text:
                surahs[-1]["ayat"].append({"n": title, "x": text})
    qdir = os.path.join(OUT, "jalalayn")
    os.makedirs(qdir, exist_ok=True)
    index = []
    for i, s in enumerate(surahs):
        with open(os.path.join(qdir, f"{i + 1}.json"), "w", encoding="utf-8") as f:
            json.dump(s, f, ensure_ascii=False, separators=(",", ":"))
        index.append({"n": i + 1, "name": s["name"], "count": len(s["ayat"])})
    with open(os.path.join(qdir, "index.json"), "w", encoding="utf-8") as f:
        json.dump(index, f, ensure_ascii=False, separators=(",", ":"))
    return len(surahs)


def main():
    os.makedirs(os.path.join(OUT, "books"), exist_ok=True)
    catalog = []
    for cfg in BOOKS:
        book = build_book(cfg)
        with open(os.path.join(OUT, "books", f"{book['id']}.json"), "w", encoding="utf-8") as f:
            json.dump(book, f, ensure_ascii=False, separators=(",", ":"))
        catalog.append({k: book[k] for k in ("id", "subject", "level", "title", "author", "source")}
                       | {"readings": [{"id": r["id"], "title": r["title"], "minutes": r["minutes"]} for r in book["readings"]]})
        ws = [r["words"] for r in book["readings"]]
        print(f"{book['id']:10s} readings={len(ws):3d} words min/avg/max={min(ws)}/{sum(ws)//len(ws)}/{max(ws)}")
    with open(os.path.join(OUT, "catalog.json"), "w", encoding="utf-8") as f:
        json.dump(catalog, f, ensure_ascii=False, separators=(",", ":"))
    print("jalalayn surahs:", build_jalalayn())


if __name__ == "__main__":
    sys.exit(main())
