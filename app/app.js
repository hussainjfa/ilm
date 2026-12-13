/* Ilm — personal reader for Islamic knowledge.
   Plain JavaScript, no build step. All your data stays on the device (localStorage). */
"use strict";

// ------------------------------------------------------------------ constants

const SUBJECTS = [
  { id: "quran", en: "Quran", ar: "القرآن وعلومه", glyph: "ق",
    ladder: [null, ["مباحث في علوم القرآن", "مناع القطان"], ["تفسير ابن كثير (سور مختارة)", "الحافظ ابن كثير"]] },
  { id: "seerah", en: "Seerah", ar: "السيرة", glyph: "س",
    ladder: [null, ["الشمائل المحمدية", "الإمام الترمذي"], ["فقه السيرة", "د. محمد سعيد رمضان البوطي"]] },
  { id: "aqidah", en: "'Aqidah", ar: "العقيدة", glyph: "ع",
    ladder: [null, ["الخريدة البهية", "الإمام أحمد الدردير"], ["جوهرة التوحيد", "الإمام إبراهيم اللقاني"]] },
  { id: "asma", en: "Names of Allah", ar: "أسماء الله الحسنى", glyph: "ﷲ",
    ladder: [null, ["شأن الدعاء", "الإمام الخطابي"], ["الأسماء والصفات", "الإمام البيهقي"]] },
  { id: "fiqh", en: "Fiqh", ar: "الفقه الشافعي", glyph: "ف",
    ladder: [null, ["عمدة السالك وعدة الناسك", "ابن النقيب المصري"], ["منهاج الطالبين (مرجع)", "الإمام النووي"]] },
  { id: "hadith", en: "Hadith", ar: "الحديث", glyph: "ح",
    ladder: [null, ["رياض الصالحين", "الإمام النووي"], ["الأدب المفرد", "الإمام البخاري"]] },
  { id: "tazkiyah", en: "Tazkiyah", ar: "التزكية", glyph: "ز",
    ladder: [null, ["منهاج العابدين", "الإمام الغزالي"], ["إحياء علوم الدين (فصول مختارة)", "الإمام الغزالي"]] },
];
const SUBJECT = Object.fromEntries(SUBJECTS.map(s => [s.id, s]));
const BOOK_NOTES = {
  sanusiyya: "Used in place of 'Aqidat al-'Awam, which has no reliable digital text yet. Both are standard Ash'ari first texts; Umm al-Barahin is denser, so go slowly.",
  maqsad: "Suggested order: readings 34–35 first (why knowing a name should change you — the basis of every «تنبيه»), then the names from 1. Today's reading follows this order. 36–37 are his aside on the limits of knowing Allah. Readings marked optional are theory.",
  abishuja: "Replaced Safinat al-Naja, whose only digital copy had missing and garbled items. Abi Shuja' is the standard Shafi'i first text; this edition is clean."
};
const STORE_KEY = "ilm.v1";
const AR = n => String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
const ICON = {
  back: '<svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  aa: '<svg viewBox="0 0 24 24"><path d="M4 19l5-14 5 14M6 14h6M15 19l3-8 3 8M16 16.5h4"/></svg>',
  hp: '<svg viewBox="0 0 24 24" width="16" height="16" style="stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;vertical-align:-3px"><path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1v-6h3zM3 19a2 2 0 0 0 2 2h1v-6H3z"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l12-7.5z" fill="currentColor" stroke="none"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><path d="M7 4h3.5v16H7zM13.5 4H17v16h-3.5z" fill="currentColor" stroke="none"/></svg>',
  back15: '<svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><text x="12" y="15.5" font-size="7.5" text-anchor="middle" fill="currentColor" stroke="none" font-family="system-ui" font-weight="700">15</text></svg>',
  fwd15: '<svg viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/><text x="12" y="15.5" font-size="7.5" text-anchor="middle" fill="currentColor" stroke="none" font-family="system-ui" font-weight="700">15</text></svg>',
  close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  chev: '<svg viewBox="0 0 24 24" width="18" height="18" style="stroke:currentColor;fill:none;stroke-width:2"><path d="M9 18l6-6-6-6"/></svg>',
};

// ------------------------------------------------------------------ state

const defaults = () => ({
  done: {},            // readingId -> ISO date finished
  hl: [],              // highlights: {id, gid, doc, b, s, e, color, note, at}
  notes: {},           // doc -> reading note text
  rot: 0,              // index into SUBJECTS for "today"
  settings: { size: 23, theme: "auto" },
  last: null,          // {hash, y}
  apos: {},            // readingId -> seconds listened (resume point)
  rate: 1,             // audio playback speed
  srs: {},             // cardId -> {due, iv, ef, n, lapses} spaced-review state
  newDay: "", newCount: 0,   // older finished readings' cards introduced today
  memo: false,         // include memorisation cards (Arba'in hadith)
  termsOn: {},         // key-term sets being learned: setId -> true
  termDay: "", termCount: 0,   // new key terms introduced today
  recalled: {},        // readingId -> 1 once the "from memory" step was done
});
let S = load();
function load() {
  try { return Object.assign(defaults(), JSON.parse(localStorage.getItem(STORE_KEY) || "{}")); }
  catch { return defaults(); }
}
let saveTimer;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); }
    catch (e) { toast("Couldn't save — storage full? Export a backup in Settings."); }
  }, 150);
}
function saveNow() { clearTimeout(saveTimer); localStorage.setItem(STORE_KEY, JSON.stringify(S)); }
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

// ------------------------------------------------------------------ data

let CATALOG = null;
const BOOKS = {};
// Bump with every release: the version tag makes even an old offline copy fetch fresh data.
const APP_VERSION = "9";
async function getJSON(url) {
  // no-cache = always ask the server whether the file changed (a quick "not modified" when it hasn't)
  const r = await fetch(url + (url.includes("?") ? "&" : "?") + "v=" + APP_VERSION, { cache: "no-cache" });
  if (!r.ok) throw new Error(url + " " + r.status);
  return r.json();
}
async function catalog() {
  if (!CATALOG) {
    CATALOG = await getJSON("data/catalog.json");
    try { AUDIO = await getJSON("data/audio.json"); } catch { AUDIO = { base: "", items: {} }; }
  }
  return CATALOG;
}
let NAMES = null;
async function names() { return NAMES || (NAMES = await getJSON("data/names.json")); }
let AUDIO = { base: "", items: {} };   // items: readingId -> seconds
const hasAudio = rid => !!AUDIO.items[rid];
async function book(id) { return BOOKS[id] || (BOOKS[id] = await getJSON(`data/books/${id}.json`)); }
const bookFor = subj => CATALOG.find(b => b.subject === subj && b.level === 1);
const activeSubjects = () => SUBJECTS.filter(s => bookFor(s.id));
// A book can suggest an order different from the printed one (al-Maqsad: chapter 34–37 first).
const inOrder = b => b.order ? b.order.map(id => b.readings.find(r => r.id === id)).filter(Boolean) : b.readings;
const nextReading = b => inOrder(b).find(r => !S.done[r.id]) || null;
const doneCount = b => b.readings.filter(r => S.done[r.id]).length;

function todayPick() {
  // Continue the last book you finished a reading in (or, before that, the last one you opened).
  for (const id of [S.lastBook, S.lastOpened]) {
    const b = id && CATALOG.find(x => x.id === id);
    const r = b && nextReading(b);
    if (r) return { i: SUBJECTS.findIndex(s => s.id === b.subject), subject: SUBJECT[b.subject], book: b, reading: r, cont: true };
  }
  // Otherwise rotate through subjects; skip any subject whose current book is finished.
  for (let k = 0; k < SUBJECTS.length; k++) {
    const i = (S.rot + k) % SUBJECTS.length;
    const b = bookFor(SUBJECTS[i].id);
    const r = b && nextReading(b);
    if (r) return { i, subject: SUBJECTS[i], book: b, reading: r };
  }
  return null;
}
const todayISO = () => new Date().toISOString().slice(0, 10);
const finishedToday = () => Object.values(S.done).some(d => d === todayISO());

// ------------------------------------------------------------------ helpers

const $ = (sel, el = document) => el.querySelector(sel);
const app = $("#app");
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// Honorific ligature characters (﵊ ﷿ …): many fonts lack them, so show the words instead.
// The character stays in the text (hidden), so highlight positions don't move.
const LIG = { "ﷺ": "صلى الله عليه وسلم", "﵊": "عليه الصلاة والسلام", "﵁": "رضي الله عنه", "﷿": "عز وجل",
  "﷾": "سبحانه وتعالى", "﵇": "عليه السلام", "﵂": "رضي الله عنها", "﵄": "رضي الله عنهما", "﵌": "صلى الله عليه وآله وسلم",
  "﵀": "رحمه الله", "﵃": "رضي الله عنهم", "﵎": "تبارك وتعالى", "﵏": "رحمهم الله", "﵉": "عليهما السلام", "﵈": "عليهم السلام" };
const LIG_RE = new RegExp("[" + Object.keys(LIG).join("") + "]", "g");
const lig = html => html.replace(LIG_RE, c => `<span class="lig" data-t="${LIG[c]}"><span class="lig-c">${c}</span></span>`);
const escA = s => lig(esc(s));
let toastTimer;
function toast(msg, ms = 2600) {
  const t = $("#toast"); t.textContent = msg; t.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => (t.hidden = true), ms);
}
function applySettings() {
  const root = document.documentElement;
  const th = S.settings.theme;
  const dark = th === "dark" || (th === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
  root.dataset.theme = th === "sepia" ? "sepia" : dark ? "dark" : "light";
  root.style.setProperty("--reader-size", S.settings.size + "px");
}
matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", applySettings);
applySettings();

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Sabah al-khayr" : h < 18 ? "Assalamu 'alaykum" : "Masa' al-khayr";
}

// ------------------------------------------------------------------ router

window.addEventListener("hashchange", route);
async function route() {
  hideSelbar();
  closeSheet();
  await catalog();
  const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
  const [view, a, b] = parts;
  window.scrollTo(0, 0);
  try {
    if (!view) return homeView();
    if (view === "subject") return subjectView(a);
    if (view === "read") return readerView(a, b, parts[3]);
    if (view === "names") return namesView();
    if (view === "quiz") return quizView(a);
    if (view === "review") return quizView(null);
    if (view === "terms") return a ? termsView(a) : termsIndexView();
    if (view === "tafsir") return a ? tafsirSurahView(+a) : tafsirIndexView();
    if (view === "notes") return notesView(a || "highlights");
    if (view === "settings") return settingsView();
    homeView();
  } catch (e) {
    console.error(e);
    app.innerHTML = `<div class="page"><p class="empty">Something went wrong loading this page.<br>${esc(e.message)}</p><p style="text-align:center"><a class="btn" href="#/">Home</a></p></div>`;
  }
}
const go = h => { location.hash = h; };

// ------------------------------------------------------------------ home

function homeView() {
  const pick = todayPick();
  const doneToday = finishedToday();
  const days = [...Array(7)].map((_, k) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - k));
    const iso = d.toISOString().slice(0, 10);
    return Object.values(S.done).includes(iso);
  });
  const totalDone = Object.keys(S.done).length;
  const hlCount = new Set(S.hl.map(h => h.gid)).size;
  const noteCount = Object.values(S.notes).filter(Boolean).length + S.hl.filter(h => h.note).length;

  app.innerHTML = `<div class="page">
    <div class="topbar"><span style="flex:1"></span><a class="icon-btn" href="#/settings" aria-label="Settings">${ICON.gear}</a></div>
    <h1 class="hello">${greeting()}</h1>
    <p class="sub">${new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}</p>

    ${pick ? `<a class="card today" href="#/read/${pick.book.id}/${pick.reading.id}">
      <div class="kicker">${pick.cont ? (doneToday ? "Done for today · next up" : "Continue") : (doneToday ? "Done for today · next up" : "Today's reading")} · ${pick.subject.en}</div>
      <div class="book">${esc(pick.book.title)}</div>
      <div class="rtitle">${escA(pick.reading.title)}</div>
      <div class="meta"><span>~${pick.reading.minutes} min · ${doneCount(pick.book) + 1} of ${pick.book.readings.length}</span><span class="btn small">${doneToday ? "Read more" : "Start"}</span></div>
      <div class="streak" title="Last 7 days">${days.map(on => `<i class="${on ? "on" : ""}"></i>`).join("")}</div>
    </a>` : `<div class="card today"><div class="kicker">All Level 1 books finished</div><p>Masha'Allah. Level 2 books come in the next phase.</p></div>`}

    <div id="dueslot"></div>
    <div id="nameday"></div>
    <div class="nav-row">
      <a class="card" href="#/notes/highlights"><span class="n">${hlCount}</span>Highlights</a>
      <a class="card" href="#/notes/notes"><span class="n">${noteCount}</span>Notes</a>
      <a class="card" href="#/tafsir"><span class="n ar">ق</span>Tafsir</a>
      <a class="card" href="#/terms"><span class="n ar">م</span>Terms</a>
    </div>

    <div class="section-label">Your path</div>
    <div class="subjects">
      ${activeSubjects().map(s => {
        const b = bookFor(s.id); const n = doneCount(b); const nr = nextReading(b);
        return `<a class="card subject" href="#/subject/${s.id}">
          <div class="glyph">${s.glyph}</div>
          <div class="body">
            <div class="name">${s.en}<span class="ar">${s.ar}</span></div>
            <div class="next ar" style="text-align:left;direction:rtl">${esc(b.title)}${nr ? " · " + escA(nr.title) : " · ✓"}</div>
            <div class="bar"><i style="width:${(100 * n / b.readings.length).toFixed(1)}%"></i></div>
          </div>
          <span class="chev">${ICON.chev}</span>
        </a>`;
      }).join("")}
    </div>
    <p class="fine" style="margin-top:22px;text-align:center">${totalDone} readings finished · Level 1</p>
  </div>`;
  nameOfTheDay();
  dueCard();
}

// One of the 99 names each day, with the opening of al-Ghazali's explanation.
async function nameOfTheDay() {
  const slot = $("#nameday"); if (!slot) return;
  const list = await names();
  const day = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0)) / 864e5);
  const nm = list[day % list.length];
  const bk = await book("maqsad");
  const r = bk.readings.find(x => x.id === nm.r);
  let gist = "";
  for (let k = nm.b; r && k < r.blocks.length && k < nm.b + 4; k++) {
    if (r.blocks[k].t === "p") { gist = r.blocks[k].x; break; }
  }
  const w = gist.split(" "); gist = w.slice(0, 22).join(" ") + (w.length > 22 ? " …" : "");
  if (!$("#nameday")) return;
  slot.innerHTML = `<a class="card nameday" href="#/read/maqsad/${nm.r}/b${nm.b}">
    <div class="kicker">Name of the day · ${nm.i} of 99</div>
    <div class="nd-name">${esc(nm.n)}</div>
    <div class="nd-gist">${escA(gist)}</div>
  </a>`;
}

const termHref = t => t.tafsir ? `#/tafsir/${t.tafsir}` : `#/read/${t.book}/${t.rid}/b${t.b}`;

async function termsIndexView() {
  const sets = await termSets();
  app.innerHTML = `<div class="page">
    <div class="topbar"><a class="icon-btn" href="#/" aria-label="Back">${ICON.back}</a><div class="title">Key terms</div><span class="icon-btn"></span></div>
    <p class="fine" style="margin:4px 0 16px">The technical words of each subject — where the meaning in these books differs from everyday Arabic — and the formulas scholars use. Turn a set on and its terms join your daily reviews, ${NEW_TERMS_PER_DAY} new a day.</p>
    <div class="subjects">${sets.map(set => {
      const seen = set.terms.filter(t => S.srs[t.id]).length;
      return `<a class="card subject" href="#/terms/${set.id}"><div class="glyph">${set.id === "arabic" ? "ك" : esc((SUBJECT[set.id] || {}).glyph || "م")}</div>
        <div class="body"><div class="name">${esc(set.en)}<span class="ar">${esc(set.ar)}</span></div>
        <div class="next">${set.terms.length} terms${S.termsOn[set.id] ? ` · learning · ${seen} seen` : ""}</div>
        <div class="bar"><i style="width:${(100 * seen / Math.max(1, set.terms.length)).toFixed(0)}%"></i></div></div><span class="chev">${ICON.chev}</span></a>`;
    }).join("")}</div>
  </div>`;
}

async function termsView(id) {
  const set = (await termSets()).find(x => x.id === id);
  if (!set) return go("/terms");
  const on = !!S.termsOn[id];
  app.innerHTML = `<div class="page">
    <div class="topbar"><a class="icon-btn" href="#/terms" aria-label="Back">${ICON.back}</a><div class="title">${esc(set.en)} · <span class="ar">${esc(set.ar)}</span></div><span class="icon-btn"></span></div>
    <div class="card" style="display:flex;align-items:center;gap:12px;justify-content:space-between">
      <span class="fine" style="margin:0">${on ? `Learning: ${NEW_TERMS_PER_DAY} new terms a day join your reviews.` : "Learn these: they'll join your daily reviews, a few at a time."}</span>
      <button class="btn small ${on ? "ghost" : ""}" id="tog">${on ? "Stop" : "Learn these"}</button>
    </div>
    <ul class="terms">${set.terms.map((t, i) => `<li><button class="term-row" data-i="${i}">
        <span class="tm ar">${escA(t.ar)}</span><span class="te">${esc(t.en)}${S.srs[t.id] ? ' <span class="fine">✓</span>' : ""}</span></button>
        <div class="term-more" hidden>
          ${t.tr ? `<div class="fine">${esc(t.tr)}</div>` : ""}
          ${t.note ? `<p>${esc(t.note)}</p>` : ""}
          ${t.ex ? `<blockquote class="qsrc ar">${escA(t.ex)}</blockquote><a class="fine qlink" href="${termHref(t)}">See it in the reading →</a>` : ""}
        </div></li>`).join("")}</ul>
  </div>`;
  $("#tog").onclick = () => { if (on) delete S.termsOn[id]; else S.termsOn[id] = true; saveNow(); toast(on ? "Stopped" : "Added to your reviews"); termsView(id); };
  app.querySelectorAll(".term-row").forEach(b => b.onclick = () => { const m = b.nextElementSibling; m.hidden = !m.hidden; });
}

async function namesView() {
  const list = await names();
  app.innerHTML = `<div class="page">
    <div class="topbar"><a class="icon-btn" href="#/subject/asma" aria-label="Back">${ICON.back}</a><div class="title">The 99 Names</div><span class="icon-btn"></span></div>
    <p class="fine" style="margin:4px 0 16px">The list narrated by al-Tirmidhi, which al-Ghazali explains in al-Maqsad al-Asna. Tap a name to read his explanation of it.</p>
    <div class="names-grid">${list.map(x => `<a class="card" href="#/read/maqsad/${x.r}/b${x.b}"><span class="sn">${x.i}</span><span class="nm">${esc(x.n)}</span></a>`).join("")}</div>
  </div>`;
}

// ------------------------------------------------------------------ subject

function subjectView(id) {
  const s = SUBJECT[id]; const b = s && bookFor(id);
  if (!b) return go("/");
  const nr = nextReading(b);
  app.innerHTML = `<div class="page">
    <div class="topbar"><a class="icon-btn" href="#/" aria-label="Back">${ICON.back}</a><div class="title">${s.en} · <span class="ar">${s.ar}</span></div><span class="icon-btn"></span></div>
    <div class="section-label">Ladder</div>
    <div class="ladder">
      ${s.ladder.map((L, i) => i === 0
        ? `<div class="card level current"><div class="lv">LEVEL 1</div><div class="bk">${esc(b.title)}<div class="by">${esc(b.author)}</div>
            ${BOOK_NOTES[b.id] ? `<span class="tag">${esc(BOOK_NOTES[b.id])}</span>` : ""}</div></div>`
        : `<div class="card level locked"><div class="lv">LEVEL ${i + 1}</div><div class="bk">${esc(L[0])}<div class="by">${esc(L[1])}</div><span class="tag">Unlocks after Level ${i} · added in a later phase</span></div></div>`
      ).join("")}
    </div>
    <a class="card subject" href="#/terms/${id}" style="margin-top:10px"><div class="glyph">م</div><div class="body"><div class="name">Key terms<span class="ar">المصطلحات</span></div><div class="next">The technical words of this subject${S.termsOn[id] ? " · learning" : ""}</div></div><span class="chev">${ICON.chev}</span></a>
    ${id === "asma" ? `<a class="card subject" href="#/names" style="margin-top:10px"><div class="glyph">٩٩</div><div class="body"><div class="name">The 99 Names<span class="ar">الأسماء الحسنى</span></div><div class="next">Tap any name to read al-Ghazali on it</div></div><span class="chev">${ICON.chev}</span></a>` : ""}
    ${id === "quran" ? `<a class="card subject" href="#/tafsir" style="margin-top:10px"><div class="glyph">ت</div><div class="body"><div class="name">Tafsir al-Jalalayn<span class="ar">تفسير الجلالين</span></div><div class="next">Read alongside your recitation — any surah, any time</div></div><span class="chev">${ICON.chev}</span></a>` : ""}
    <div class="section-label">Readings · ${doneCount(b)} of ${b.readings.length}</div>
    <ul class="readings">
      ${b.readings.map((r, i) => `<li class="${S.done[r.id] ? "done" : r === nr ? "next" : ""}"><a href="#/read/${b.id}/${r.id}">
        <span class="num">${S.done[r.id] ? "✓" : i + 1}</span><span class="rt">${escA(r.title)}</span><span class="mins">${hasAudio(r.id) ? `<span class="hp" aria-label="has audio">${ICON.hp}</span>` : ""}${r.minutes}m</span></a></li>`).join("")}
    </ul>
    <p class="source">Source: ${esc(b.source)}</p>
  </div>`;
}

// ------------------------------------------------------------------ reader (books + tafsir share this)

let DOC = null; // {id, bookTitle, author, subject, title, blocks, labels?}

async function readerView(bookId, readingId, anchor) {
  const b = await book(bookId);
  const idx = b.readings.findIndex(r => r.id === readingId);
  const r = b.readings[idx]; if (!r) return go("/subject/" + b.subject);
  const next = b.readings[idx + 1];
  DOC = { id: r.id, bookTitle: b.title, author: b.author, subject: b.subject, title: r.title, blocks: r.blocks };
  if (S.lastOpened !== b.id) { S.lastOpened = b.id; save(); }
  const isDone = !!S.done[r.id];

  app.innerHTML = `<div class="page">
    ${readerTop(`#/subject/${b.subject}`, SUBJECT[b.subject].en)}
    <header class="doc-head"><div class="bk">${esc(b.title)}</div><h1>${escA(r.title)}</h1>
      <div class="meta">Reading ${idx + 1} of ${b.readings.length} · ~${r.minutes} min</div>
      ${hasAudio(r.id) ? `<button class="btn ghost small listen" id="listen">${ICON.hp} Listen · ${Math.round(AUDIO.items[r.id] / 60)} min${S.apos[r.id] > 5 ? " · resume" : ""}</button>` : ""}</header>
    <article class="doc" id="doc">${renderBlocks(DOC)}</article>
    ${r.fn.length ? `<details class="footnotes"><summary>Editor's footnotes (${r.fn.length})</summary><ol>${r.fn.map(f => `<li>${esc(f)}</li>`).join("")}</ol></details>` : ""}
    <section class="after">
      <div>
        <div class="section-label" style="margin-top:0">Your notes on this reading</div>
        <textarea id="rnote" placeholder="What did you learn? What do you want to remember or ask about?">${esc(S.notes[r.id] || "")}</textarea>
        <div class="saved" id="saved"></div>
      </div>
      <div class="row">
        <button class="btn ghost" id="askAll">Ask Claude about this reading</button>
      </div>
      <div class="row">
        ${isDone
          ? `<button class="btn ghost" id="undone">Mark as not finished</button>${next ? `<a class="btn" href="#/read/${b.id}/${next.id}">Next reading</a>` : ""}`
          : `<button class="btn" id="finish">Finished ✓</button>`}
      </div>
      ${isDone ? `<div class="row" id="quizrow"></div>` : ""}
    </section>
    <p class="source">${esc(b.author)} · <a href="${b.source.startsWith("http") ? esc(b.source) : "#"}" target="_blank" rel="noopener">${esc(b.source)}</a></p>
  </div>`;

  wireReader();
  if (anchor && /^b\d+$/.test(anchor)) {
    const t = $(`[data-b="${anchor.slice(1)}"]`);
    if (t) requestAnimationFrame(() => { t.scrollIntoView({ block: "start" }); scrollBy(0, -70); t.classList.add("flash"); });
  }
  const listen = $("#listen");
  if (listen) listen.onclick = () => player.load(b, r, true);
  const note = $("#rnote");
  note.addEventListener("input", () => { S.notes[r.id] = note.value; save(); $("#saved").textContent = "Saved"; });
  $("#askAll").onclick = () => askSheet(DOC.blocks.map(x => x.x).join("\n"), true);
  const fin = $("#finish");
  if (fin) fin.onclick = () => {
    S.done[r.id] = todayISO();
    S.lastBook = b.id;
    const pick = todayPick();
    // advance the rotation only when you finish today's subject
    if (SUBJECTS[S.rot]?.id === b.subject) S.rot = (S.rot + 1) % SUBJECTS.length;
    saveNow();
    toast(pick ? "Finished. Barak Allahu fik." : "Book finished!");
    quizCards().then(all => go(all.some(c => c.rid === r.id) ? "/quiz/" + r.id : "/"));
  };
  if (isDone) quizCards().then(all => {
    const qr = $("#quizrow");
    if (qr && all.some(c => c.rid === r.id)) qr.innerHTML = `<a class="btn ghost" href="#/quiz/${r.id}">Quiz me on this reading</a>`;
  });
  const und = $("#undone");
  if (und) und.onclick = () => { delete S.done[r.id]; saveNow(); readerView(bookId, readingId); };
  restoreScroll();
}

function readerTop(backHref, label) {
  return `<div class="reader-top" id="rtop"><div class="topbar" style="margin:0">
    <a class="icon-btn" href="${backHref}" aria-label="Back">${ICON.back}</a>
    <div class="title" style="font-weight:500;color:var(--muted);font-size:15px">${esc(label)}</div>
    <button class="icon-btn" id="aa" aria-label="Text size">${ICON.aa}</button></div><div class="progress" id="prog"></div></div>`;
}

function renderBlocks(doc) {
  return doc.blocks.map((blk, i) => {
    const inner = renderMarked(blk.x, S.hl.filter(h => h.doc === doc.id && h.b === i));
    const lab = doc.labels ? `<span class="ayah-n" contenteditable="false">${esc(doc.labels[i])}</span>` : "";
    if (blk.t === "h") return `<h2 data-b="${i}">${inner}</h2>`;
    if (blk.t === "s") return `<h3 data-b="${i}">${inner}</h3>`;
    return `<p data-b="${i}">${lab}<span class="tx">${inner}</span></p>`;
  }).join("");
}

function renderMarked(text, hls) {
  if (!hls.length) return escA(text);
  const cuts = new Set([0, text.length]);
  hls.forEach(h => { cuts.add(Math.max(0, h.s)); cuts.add(Math.min(text.length, h.e)); });
  const pts = [...cuts].sort((a, b) => a - b);
  let out = "";
  for (let k = 0; k < pts.length - 1; k++) {
    const a = pts[k], z = pts[k + 1], seg = escA(text.slice(a, z));
    const cover = hls.filter(h => h.s <= a && h.e >= z);
    if (!cover.length) { out += seg; continue; }
    const h = cover[cover.length - 1];
    const noted = S.hl.some(x => x.gid === h.gid && x.note);
    out += `<mark class="hl ${h.color}${noted ? " has-note" : ""}" data-gid="${h.gid}">${seg}</mark>`;
  }
  return out;
}

function rerenderDoc() {
  const el = $("#doc"); if (!el || !DOC) return;
  el.innerHTML = renderBlocks(DOC);
}

function wireReader() {
  $("#aa").onclick = textSheet;
  const top = $("#rtop"), prog = $("#prog");
  const onScroll = () => {
    top.classList.toggle("scrolled", scrollY > 10);
    const h = document.documentElement.scrollHeight - innerHeight;
    prog.style.width = (h > 0 ? Math.min(100, 100 * scrollY / h) : 0) + "%";
    S.last = { hash: location.hash, y: Math.round(scrollY) }; save();
  };
  window.onscroll = onScroll;
  $("#doc").addEventListener("click", e => {
    const m = e.target.closest("mark.hl");
    if (m && document.getSelection().isCollapsed) highlightSheet(m.dataset.gid);
  });
}
function restoreScroll() {
  if (S.last && S.last.hash === location.hash) requestAnimationFrame(() => window.scrollTo(0, S.last.y));
}

// ------------------------------------------------------------------ selection → highlight / note / ask

const selbar = $("#selbar");
let selTimer;
document.addEventListener("selectionchange", () => {
  clearTimeout(selTimer);
  selTimer = setTimeout(() => {
    const sel = currentSelection();
    if (sel) showSelbar(); else hideSelbar();
  }, 120);
});
function showSelbar() { selbar.hidden = false; }
function hideSelbar() { selbar.hidden = true; }

// Returns [{b, s, e}] for the current selection inside #doc, or null.
function currentSelection() {
  const doc = $("#doc"); const sel = document.getSelection();
  if (!doc || !sel || sel.isCollapsed || !sel.rangeCount) return null;
  const range = sel.getRangeAt(0);
  if (!doc.contains(range.commonAncestorContainer)) return null;
  const blocks = [...doc.querySelectorAll("[data-b]")].filter(el => range.intersectsNode(el));
  const parts = [];
  for (const el of blocks) {
    const tx = el.querySelector(".tx") || el;
    const len = tx.textContent.length;
    const s = tx.contains(range.startContainer) ? offsetIn(tx, range.startContainer, range.startOffset) : 0;
    const e = tx.contains(range.endContainer) ? offsetIn(tx, range.endContainer, range.endOffset) : len;
    if (e > s) parts.push({ b: +el.dataset.b, ...snapWords(DOC.blocks[+el.dataset.b].x, s, e) });
  }
  return parts.length ? parts : null;
}
// Grow a selection to whole words: cutting an Arabic word breaks its letter joining.
function snapWords(text, s, e) {
  while (s > 0 && !/\s/.test(text[s - 1])) s--;
  while (e < text.length && !/\s/.test(text[e])) e++;
  while (s < e && /\s/.test(text[s])) s++;
  while (e > s && /\s/.test(text[e - 1])) e--;
  return { s, e };
}
function offsetIn(root, node, off) {
  const r = document.createRange();
  r.setStart(root, 0);
  try { r.setEnd(node, off); } catch { return 0; }
  return r.toString().length;
}
function selectionText(parts) {
  return parts.map(p => DOC.blocks[p.b].x.slice(p.s, p.e)).join("\n");
}

let pendingSel = null;
selbar.addEventListener("pointerdown", e => { pendingSel = currentSelection(); e.preventDefault(); });
selbar.addEventListener("click", async e => {
  const btn = e.target.closest("button"); if (!btn) return;
  const parts = pendingSel || currentSelection(); pendingSel = null;
  if (!parts) return hideSelbar();
  const text = selectionText(parts);
  if (btn.dataset.color) { addHighlight(parts, btn.dataset.color); clearSel(); toast("Highlighted"); }
  else if (btn.dataset.act === "note") { const gid = addHighlight(parts, "gold"); clearSel(); highlightSheet(gid, true); }
  else if (btn.dataset.act === "ask") { clearSel(); askSheet(text, false); }
  else if (btn.dataset.act === "copy") { await copy(text); clearSel(); toast("Copied"); }
});
function clearSel() { document.getSelection().removeAllRanges(); hideSelbar(); }

function addHighlight(parts, color) {
  const gid = "h" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  parts.forEach((p, k) => S.hl.push({ id: gid + "-" + k, gid, doc: DOC.id, b: p.b, s: p.s, e: p.e, color, note: "", at: new Date().toISOString(),
    book: DOC.bookTitle, title: DOC.title, href: location.hash, text: DOC.blocks[p.b].x.slice(p.s, p.e) }));
  saveNow(); rerenderDoc();
  return gid;
}

// ------------------------------------------------------------------ sheets

const sheetWrap = $("#sheet-wrap"), sheet = $("#sheet");
sheetWrap.addEventListener("click", e => { if (e.target.dataset.close !== undefined) closeSheet(); });
function openSheet(html) { sheet.innerHTML = `<div class="grab"></div>` + html; sheetWrap.hidden = false; hideSelbar(); }
function closeSheet() { sheetWrap.hidden = true; sheet.innerHTML = ""; }

function highlightSheet(gid, focusNote = false) {
  const group = S.hl.filter(h => h.gid === gid); if (!group.length) return;
  const text = group.map(h => h.text).join("\n");
  openSheet(`<h3>Highlight</h3>
    <div class="quote">${esc(text)}</div>
    <div class="swatches" style="display:flex;gap:10px;margin-bottom:14px">
      ${["gold", "green", "blue", "rose"].map(c => `<button data-color="${c}" style="width:34px;height:34px;border-radius:17px;${group[0].color === c ? "outline:3px solid var(--accent);outline-offset:2px" : ""}" aria-label="${c}"></button>`).join("")}
    </div>
    <textarea id="hnote" placeholder="Your note on this passage">${esc(group[0].note || "")}</textarea>
    <div class="actions"><button class="btn ghost" id="hask">Ask Claude</button><button class="btn" id="hsave">Save</button></div>
    <p class="hint"><button class="danger" id="hdel">Remove highlight</button></p>`);
  if (focusNote) setTimeout(() => $("#hnote").focus(), 250);
  sheet.querySelectorAll("[data-color]").forEach(b => b.onclick = () => {
    group.forEach(h => (h.color = b.dataset.color)); saveNow(); rerenderDoc(); highlightSheet(gid);
  });
  $("#hsave").onclick = () => { group[0].note = $("#hnote").value.trim(); saveNow(); rerenderDoc(); closeSheet(); toast("Saved"); };
  $("#hask").onclick = () => { group[0].note = $("#hnote").value.trim(); saveNow(); askSheet(text, false); };
  $("#hdel").onclick = () => { S.hl = S.hl.filter(h => h.gid !== gid); saveNow(); rerenderDoc(); closeSheet(); toast("Removed"); };
}

function textSheet() {
  const sizes = [19, 21, 23, 26, 29, 33];
  openSheet(`<h3>Text</h3>
    <div class="card settings-card">
      <div class="set-row"><span>Size</span><div class="seg" id="sz">${sizes.map(s => `<button data-s="${s}" class="${S.settings.size === s ? "on" : ""}" style="font-size:${10 + s / 3}px">ع</button>`).join("")}</div></div>
      <div class="set-row"><span>Theme</span><div class="seg" id="th">${["auto", "light", "sepia", "dark"].map(t => `<button data-t="${t}" class="${S.settings.theme === t ? "on" : ""}">${t[0].toUpperCase() + t.slice(1)}</button>`).join("")}</div></div>
    </div>`);
  sheet.querySelectorAll("#sz button").forEach(b => b.onclick = () => { S.settings.size = +b.dataset.s; save(); applySettings(); textSheet(); });
  sheet.querySelectorAll("#th button").forEach(b => b.onclick = () => { S.settings.theme = b.dataset.t; save(); applySettings(); textSheet(); });
}

// ------------------------------------------------------------------ Ask Claude (no API: copy, then paste into Claude)
//
// The standing instructions (madhhab, how to answer) live once in a Claude Project ("Ilm"),
// so each copied message is short: book, section, passage, question.

const ASK_PRESETS = [
  ["Explain this simply", "Explain this simply: a clear English translation, the key terms, and the main point."],
  ["Translate it", "Translate this into clear English, staying close to the Arabic."],
  ["What's the lesson for me?", "What is the practical lesson of this for my own life and worship?"],
  ["Give me the background", "Give me the background I need to understand this: who or what is referred to, and the context."],
];

const PROJECT_INSTRUCTIONS = `I'm reading classical Islamic books in Arabic in my own app and will paste passages here with a question. Each message starts with the book, its author and the section.

About me: I'm a native Arabic speaker, but I rarely read classical Arabic. I follow the Shafi'i madhhab (not strictly) and Ash'ari 'aqidah, Ahl al-Sunnah wal-Jama'ah. I'm a regular Muslim learning for myself, not a full-time student of knowledge.

How to answer:
- Answer in English. Don't explain everyday Arabic; explain technical terms, classical usage and anything a modern reader would miss.
- Quote the key Arabic phrases you are explaining.
- Base the explanation on the text and on the well-known Shafi'i and Ash'ari commentaries. When scholars differ, say so briefly.
- If you are not sure about something (a ruling, a hadith's grading, an attribution), say so plainly instead of guessing.
- Don't give me a fatwa for my personal situation; tell me when I should ask a qualified scholar.
- Keep it reasonably short unless I ask for more.`;

function buildPrompt(passage, whole, question) {
  const subj = SUBJECT[DOC.subject];
  return `«${DOC.bookTitle}» — ${DOC.author} (${subj.en}) · «${DOC.title}»

${whole ? "The whole reading" : "Passage"}:
"""
${passage}
"""

${question}`;
}

function askSheet(passage, whole) {
  const short = passage.length > 900 ? passage.slice(0, 900) + " …" : passage;
  openSheet(`<h3>Ask Claude</h3>
    <div class="quote">${esc(short)}</div>
    <div class="choices">${ASK_PRESETS.map((p, i) => `<button class="choice" data-i="${i}">${p[0]}</button>`).join("")}</div>
    <input type="text" id="q" placeholder="Or type your own question…" enterkeyhint="done">
    <div class="actions"><button class="btn" id="qgo">Copy</button></div>
    <p class="hint">Copies the passage with your question. Paste it into your Ilm chat in Claude.</p>`);
  const send = async question => {
    await copy(buildPrompt(passage, whole, question));
    closeSheet();
    toast("Copied — paste it in Claude", 3000);
  };
  sheet.querySelectorAll(".choice").forEach(b => b.onclick = () => send(ASK_PRESETS[+b.dataset.i][1]));
  const q = $("#q");
  $("#qgo").onclick = () => send(q.value.trim() || ASK_PRESETS[0][1]);
  q.addEventListener("keydown", e => { if (e.key === "Enter") $("#qgo").click(); });
}

async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; }
  catch {
    const ta = document.createElement("textarea"); ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove(); return true;
  }
}

// ------------------------------------------------------------------ tafsir al-Jalalayn

let SURAHS = null;
async function tafsirIndexView() {
  SURAHS = SURAHS || await getJSON("data/jalalayn/index.json");
  app.innerHTML = `<div class="page">
    <div class="topbar"><a class="icon-btn" href="#/subject/quran" aria-label="Back">${ICON.back}</a><div class="title">Tafsir al-Jalalayn</div><span class="icon-btn"></span></div>
    <p class="fine" style="margin:4px 0 16px">By Jalal al-Din al-Mahalli and Jalal al-Din al-Suyuti, both Shafi'i and Ash'ari. Short enough to read next to the ayat you recite. Highlights and notes work here too.</p>
    <div class="surahs">${SURAHS.map(s => `<a class="card" href="#/tafsir/${s.n}"><span class="sn">${s.n}</span><span class="nm">${esc(s.name)}</span></a>`).join("")}</div>
  </div>`;
}

async function tafsirSurahView(n) {
  const s = await getJSON(`data/jalalayn/${n}.json`);
  DOC = { id: "jalalayn-" + n, bookTitle: "تفسير الجلالين", author: "الجلال المحلي والجلال السيوطي", subject: "quran",
    title: "سورة " + s.name, blocks: s.ayat.map(a => ({ t: "p", x: a.x })), labels: s.ayat.map(a => a.n) };
  app.innerHTML = `<div class="page">
    ${readerTop("#/tafsir", "Tafsir al-Jalalayn")}
    <header class="doc-head"><div class="bk">تفسير الجلالين</div><h1>سورة ${esc(s.name)}</h1><div class="meta">${s.ayat.length} entries</div></header>
    <article class="doc" id="doc">${renderBlocks(DOC)}</article>
    <section class="after">
      <div><div class="section-label" style="margin-top:0">Your notes on this surah</div>
      <textarea id="rnote" placeholder="Reflections on this surah…">${esc(S.notes[DOC.id] || "")}</textarea><div class="saved" id="saved"></div></div>
      <div class="row">${n > 1 ? `<a class="btn ghost" href="#/tafsir/${n - 1}">Previous surah</a>` : ""}${n < 114 ? `<a class="btn" href="#/tafsir/${n + 1}">Next surah</a>` : ""}</div>
    </section>
    <p class="source"><a href="https://shamela.ws/book/12876" target="_blank" rel="noopener">shamela.ws/book/12876</a></p>
  </div>`;
  wireReader();
  const note = $("#rnote");
  note.addEventListener("input", () => { S.notes[DOC.id] = note.value; save(); $("#saved").textContent = "Saved"; });
  restoreScroll();
}

// ------------------------------------------------------------------ notes & highlights

async function notesView(tab) {
  const groups = {};
  if (tab === "highlights") {
    const seen = new Set();
    S.hl.slice().reverse().forEach(h => {
      if (seen.has(h.gid)) return; seen.add(h.gid);
      const parts = S.hl.filter(x => x.gid === h.gid);
      (groups[h.book] = groups[h.book] || []).push({ ...parts[0], text: parts.map(p => p.text).join(" … "), note: parts[0].note });
    });
  } else {
    // reading notes + highlight notes
    for (const [doc, text] of Object.entries(S.notes)) {
      if (!text || !text.trim()) continue;
      const info = await docInfo(doc);
      (groups[info.book] = groups[info.book] || []).push({ note: text, title: info.title, href: info.href, kind: "reading" });
    }
    S.hl.filter(h => h.note).forEach(h => (groups[h.book] = groups[h.book] || []).push({ ...h, kind: "hl" }));
  }
  const books = Object.keys(groups);
  app.innerHTML = `<div class="page">
    <div class="topbar"><a class="icon-btn" href="#/" aria-label="Back">${ICON.back}</a><div class="title">Your notebook</div><span class="icon-btn"></span></div>
    <div class="tabs"><button class="${tab === "highlights" ? "on" : ""}" data-t="highlights">Highlights</button><button class="${tab === "notes" ? "on" : ""}" data-t="notes">Notes</button></div>
    ${books.length ? books.map(bk => `<div class="notes-group"><h4>${esc(bk)}</h4>
      ${groups[bk].map(h => `<a class="card hl-item" href="${esc(h.href)}">
        ${h.text ? `<div class="q ${h.color || ""}">${esc(h.text)}</div>` : ""}
        ${h.note ? `<div class="n">${esc(h.note)}</div>` : ""}
        <div class="w ar" style="text-align:left">${esc(h.title)}</div></a>`).join("")}
    </div>`).join("") : `<p class="empty">${tab === "highlights" ? "Select text while reading and tap a colour to highlight it." : "Notes you write under a reading or on a highlight show up here."}</p>`}
  </div>`;
  app.querySelectorAll(".tabs button").forEach(b => b.onclick = () => go("/notes/" + b.dataset.t));
}

async function docInfo(docId) {
  if (docId.startsWith("jalalayn-")) {
    SURAHS = SURAHS || await getJSON("data/jalalayn/index.json");
    const n = +docId.split("-")[1];
    return { book: "تفسير الجلالين", title: "سورة " + (SURAHS[n - 1]?.name || n), href: "#/tafsir/" + n };
  }
  for (const b of CATALOG) {
    const r = b.readings.find(x => x.id === docId);
    if (r) return { book: b.title, title: r.title, href: `#/read/${b.id}/${r.id}` };
  }
  return { book: "—", title: docId, href: "#/" };
}

// ------------------------------------------------------------------ settings & backup

function settingsView() {
  const used = new Blob([localStorage.getItem(STORE_KEY) || ""]).size;
  app.innerHTML = `<div class="page">
    <div class="topbar"><a class="icon-btn" href="#/" aria-label="Back">${ICON.back}</a><div class="title">Settings</div><span class="icon-btn"></span></div>
    <div class="section-label">Reading</div>
    <div class="card settings-card">
      <div class="set-row"><span>Text size</span><div class="seg" id="sz">${[19, 21, 23, 26, 29, 33].map(s => `<button data-s="${s}" class="${S.settings.size === s ? "on" : ""}" style="font-family:var(--ar);font-size:${10 + s / 3}px">ع</button>`).join("")}</div></div>
      <div class="set-row"><span>Theme</span><div class="seg" id="th">${["auto", "light", "sepia", "dark"].map(t => `<button data-t="${t}" class="${S.settings.theme === t ? "on" : ""}">${t[0].toUpperCase() + t.slice(1)}</button>`).join("")}</div></div>
    </div>
    <div class="section-label">Quizzes</div>
    <div class="card settings-card">
      <div class="set-row"><span>Memorise the Arba'in hadith<br><small class="fine">Adds "recite from memory" cards for each hadith</small></span><div class="seg" id="memo"><button data-m="0" class="${S.memo ? "" : "on"}">Off</button><button data-m="1" class="${S.memo ? "on" : ""}">On</button></div></div>
    </div>
    <div class="section-label">Ask Claude</div>
    <div class="card">
      <p class="fine" style="margin-top:0">One-time setup: in the Claude app, create a Project called "Ilm" and paste this into its instructions. Then keep one chat per book inside it. "Ask Claude" copies only the passage and your question.</p>
      <div class="row"><button class="btn ghost" id="projinst" style="width:100%">Copy Project instructions</button></div>
    </div>
    <div class="section-label">Backup</div>
    <div class="card">
      <p class="fine" style="margin-top:0">Your progress, highlights and notes live only on this phone (${(used / 1024).toFixed(1)} KB). Export a backup now and then — if you delete the app from your home screen, iPhone deletes this data with it.</p>
      <div class="row" style="display:flex;gap:10px"><button class="btn" id="exp" style="flex:1">Export backup</button><label class="btn ghost" style="flex:1">Import<input type="file" id="imp" accept="application/json,.json" hidden></label></div>
    </div>
    <div class="section-label">About</div>
    <div class="card fine">
      Texts come from al-Maktaba al-Shamela (shamela.ws) and the OpenITI corpus. Readings are split into roughly 10–15 minute pieces at chapter boundaries.<br><br>
      "Ask Claude" copies the passage with your question for you to paste into Claude. Claude can make mistakes: for rulings that affect you, ask a qualified scholar.
    </div>
    <p class="source"><button class="danger" id="reset">Reset all progress…</button></p>
  </div>`;
  app.querySelectorAll("#sz button").forEach(b => b.onclick = () => { S.settings.size = +b.dataset.s; save(); applySettings(); settingsView(); });
  app.querySelectorAll("#th button").forEach(b => b.onclick = () => { S.settings.theme = b.dataset.t; save(); applySettings(); settingsView(); });
  app.querySelectorAll("#memo button").forEach(b => b.onclick = () => { S.memo = b.dataset.m === "1"; save(); settingsView(); });
  $("#projinst").onclick = async () => { await copy(PROJECT_INSTRUCTIONS); toast("Copied — paste it into the Project instructions", 3500); };
  $("#exp").onclick = exportBackup;
  $("#imp").onchange = e => importBackup(e.target.files[0]);
  $("#reset").onclick = () => {
    if (confirm("Delete all progress, highlights and notes on this phone? Export a backup first if you might want them.")) {
      S = defaults(); saveNow(); applySettings(); toast("Reset"); go("/");
    }
  };
}

async function exportBackup() {
  const name = `ilm-backup-${todayISO()}.json`;
  const blob = new Blob([JSON.stringify(S, null, 1)], { type: "application/json" });
  const file = new File([blob], name, { type: "application/json" });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: name }); return; } catch (e) { if (e.name === "AbortError") return; }
  }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
async function importBackup(file) {
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (!data || typeof data !== "object" || !("done" in data) || !Array.isArray(data.hl)) throw new Error("not an Ilm backup");
    if (!confirm("Replace what's on this phone with this backup?")) return;
    S = Object.assign(defaults(), data); saveNow(); applySettings(); toast("Backup restored"); go("/");
  } catch (e) { toast("Couldn't read that file: " + e.message); }
}

// ------------------------------------------------------------------ quizzes: recall cards on a spaced schedule
//
// Each card is recalled from memory, then graded Again / Hard / Good / Easy. Grades set when it comes back
// (SM-2 style): Again = 10 minutes, then roughly 1 day → 3–6 days → weeks → months as you keep remembering it.

let QUIZ = null;
async function quizCards() {
  if (!QUIZ) { try { QUIZ = await getJSON("data/quiz.json"); } catch { QUIZ = []; } }
  return QUIZ.filter(c => S.memo || c.t !== "memorize");
}
const DAY = 864e5;
const startOfDay = t => { const d = new Date(t); d.setHours(4, 0, 0, 0); if (d.getTime() > t) d.setTime(d.getTime() - DAY); return d.getTime(); };
const NEW_PER_DAY = 10;      // cards from readings finished before quizzes existed
const SESSION_MAX = 25;

function schedule(st, g, now = Date.now()) {
  st = Object.assign({ n: 0, ef: 2.5, iv: 0, lapses: 0 }, st);
  if (g === 1) {
    st.n = 0; st.lapses++; st.ef = Math.max(1.3, st.ef - 0.2); st.iv = 0; st.due = now + 10 * 60e3;
    return st;
  }
  let iv;
  if (st.n === 0) iv = g === 2 ? 1 : g === 3 ? 1 : 3;
  else if (st.n === 1) iv = g === 2 ? 2 : g === 3 ? 4 : 7;
  else iv = Math.max(st.iv + 1, Math.round(st.iv * (g === 2 ? 1.2 : g === 3 ? st.ef : st.ef * 1.3)));
  if (g === 2) st.ef = Math.max(1.3, st.ef - 0.15);
  if (g === 4) st.ef += 0.15;
  st.n++; st.iv = iv; st.due = startOfDay(now) + iv * DAY;
  return st;
}
const ivLabel = st => {
  const ms = st.due - Date.now();
  if (ms < 3600e3) return Math.max(1, Math.round(ms / 60e3)) + "m";
  const d = Math.round(ms / DAY);
  return d < 1 ? "1d" : d < 30 ? d + "d" : d < 365 ? Math.round(d / 30) + "mo" : (d / 365).toFixed(1) + "y";
};

let TERMS = null;
async function termSets() { if (!TERMS) { try { TERMS = await getJSON("data/terms.json"); } catch { TERMS = []; } } return TERMS; }
const NEW_TERMS_PER_DAY = 8;
async function termCards() {
  const sets = await termSets();
  return sets.flatMap(set => set.terms.map(t => ({ ...t, t: "term", set: set.id, setName: set.en })));
}

async function dueQueue() {
  const all = [...await quizCards(), ...await termCards()], now = Date.now();
  const due = all.filter(c => S.srs[c.id] && S.srs[c.id].due <= now).sort((a, b) => S.srs[a.id].due - S.srs[b.id].due);
  if (S.newDay !== todayISO()) { S.newDay = todayISO(); S.newCount = 0; }
  if (S.termDay !== todayISO()) { S.termDay = todayISO(); S.termCount = 0; }
  const fresh = all.filter(c => c.t !== "term" && !S.srs[c.id] && S.done[c.rid]).slice(0, Math.max(0, NEW_PER_DAY - S.newCount));
  // key terms first: knowing the vocabulary makes the reading cards easier
  const freshTerms = all.filter(c => c.t === "term" && S.termsOn[c.set] && !S.srs[c.id]).slice(0, Math.max(0, NEW_TERMS_PER_DAY - S.termCount));
  return { due, fresh: [...freshTerms, ...fresh] };
}

async function dueCard() {
  const slot = $("#dueslot"); if (!slot) return;
  const { due, fresh } = await dueQueue();
  const n = due.length + fresh.length;
  if (!$("#dueslot")) return;
  slot.innerHTML = n ? `<a class="card review-card" href="#/review">
      <div><div class="kicker">Review</div><div class="rv-n">${n} card${n > 1 ? "s" : ""} due</div><div class="fine">About ${Math.max(1, Math.round(Math.min(n, SESSION_MAX) * 0.4))} min · keeps what you've read from fading</div></div>
      <span class="btn small">Start</span></a>` : "";
}

async function quizView(rid) {
  const all = await quizCards();
  let queue, title, back;
  if (rid) {
    queue = all.filter(c => c.rid === rid);
    const info = await docInfo(rid);
    title = "Quick check"; back = info.href;
  } else {
    const { due, fresh } = await dueQueue();
    queue = [...due, ...fresh].slice(0, SESSION_MAX);
    title = "Review"; back = "#/";
  }
  if (!queue.length) {
    app.innerHTML = `<div class="page"><div class="topbar"><a class="icon-btn" href="${back}" aria-label="Back">${ICON.back}</a><div class="title">${title}</div><span class="icon-btn"></span></div>
      <p class="empty">Nothing due. Come back tomorrow — reviewing a little each day is what makes it stick.</p></div>`;
    return;
  }
  const total = queue.length;
  let done = 0, again = 0, step = rid && !S.recalled[rid] ? "recall" : "q";

  const render = () => {
    const c = queue[0];
    if (!c) return finish();
    if (step === "recall") {
      app.innerHTML = `<div class="page quiz">
        ${quizTop(back, title, 0, total)}
        <div class="card qcard">
          <div class="kicker">Before the questions</div>
          <p class="qq">Without looking back: what were the main points of this reading?</p>
          <p class="fine">Say them to yourself, or jot 2–3 lines. Pulling it out of memory is what makes it stick. This goes into your notes for the reading.</p>
          <textarea id="recall" placeholder="1. …&#10;2. …"></textarea>
        </div>
        <div class="qactions"><button class="btn ghost" id="skip">Skip</button><button class="btn" id="go">Continue</button></div>
      </div>`;
      const next = () => {
        const v = $("#recall").value.trim();
        if (v) S.notes[rid] = (S.notes[rid] ? S.notes[rid] + "\n\n" : "") + "From memory:\n" + v;
        S.recalled[rid] = 1; saveNow(); step = "q"; render();
      };
      $("#go").onclick = next; $("#skip").onclick = next;
      return;
    }
    const memo = c.t === "memorize";
    const isAr = s => (s.match(/[؀-ۿ]/g) || []).length > s.length * 0.4;
    if (c.t === "term") {
      app.innerHTML = `<div class="page quiz">
        ${quizTop(back, title, done, total)}
        <div class="card qcard">
          <div class="kicker">Key term · ${esc(c.setName)}</div>
          <p class="qterm ar">${escA(c.ar)}</p>
          <p class="fine" style="text-align:center">${c.set === "arabic" ? "What does it signal in a classical text?" : "What does it mean in this science?"}</p>
          ${step === "a" ? `<div class="qa">
            <p class="qans"><b>${esc(c.en)}</b>${c.tr ? ` <span class="fine">(${esc(c.tr)})</span>` : ""}</p>
            ${c.note ? `<p class="qans" style="font-size:15px">${esc(c.note)}</p>` : ""}
            ${c.ex ? `<blockquote class="qsrc ar">${escA(c.ex)}</blockquote><a class="fine qlink" href="${termHref(c)}">See it in the reading →</a>` : ""}
          </div>` : ""}
        </div>
        ${step === "a" ? `<div class="grades">${[[1, "Again"], [2, "Hard"], [3, "Good"], [4, "Easy"]].map(([g, l]) =>
            `<button class="grade g${g}" data-g="${g}"><b>${l}</b><small>${ivLabel(schedule(S.srs[c.id], g))}</small></button>`).join("")}</div>`
          : `<div class="qactions"><button class="btn" id="show">Show answer</button></div>`}
      </div>`;
    } else
    app.innerHTML = `<div class="page quiz">
      ${quizTop(back, title, done, total)}
      <div class="card qcard">
        <div class="kicker">${memo ? "Recite from memory" : "Recall"} · <span class="ar">${esc(c.book === "maqsad" ? "المقصد الأسنى" : (CATALOG.find(b => b.id === c.book) || {}).title || "")}</span></div>
        <p class="qq ${isAr(c.q) ? "ar" : ""}">${escA(c.q)}</p>
        ${step === "a" ? `<div class="qa">
          <p class="qans ${isAr(c.a) ? "ar" : ""}">${escA(c.a)}</p>
          <blockquote class="qsrc ar">${escA(c.ar.replace(/«[٠-٩0-9]+»|\(\s*[٠-٩0-9]+\s*\)/g, "").replace(/\s+/g, " "))}</blockquote>
          <a class="fine qlink" href="#/read/${c.book}/${c.rid}/b${c.b}">Open in the reading →</a>
        </div>` : `<p class="fine">Answer in your head first — even a rough answer — then check.</p>`}
      </div>
      ${step === "a" ? `<div class="grades">${[[1, "Again"], [2, "Hard"], [3, "Good"], [4, "Easy"]].map(([g, l]) =>
          `<button class="grade g${g}" data-g="${g}"><b>${l}</b><small>${ivLabel(schedule(S.srs[c.id], g))}</small></button>`).join("")}</div>
          <p class="fine" style="text-align:center">Again = didn't remember · Hard = with effort · Good = remembered · Easy = instantly</p>`
        : `<div class="qactions"><button class="btn" id="show">Show answer</button></div>`}
    </div>`;
    if (step === "q") { $("#show").onclick = () => { step = "a"; render(); }; return; }
    app.querySelectorAll(".grade").forEach(b => b.onclick = () => {
      const g = +b.dataset.g;
      const wasNew = !S.srs[c.id];
      S.srs[c.id] = schedule(S.srs[c.id], g);
      if (wasNew && !rid) { if (c.t === "term") S.termCount++; else S.newCount++; }
      queue.shift();
      if (g === 1) { queue.push(c); again++; } else done++;
      saveNow(); step = "q"; render();
    });
  };
  const finish = () => {
    app.innerHTML = `<div class="page quiz">
      ${quizTop(back, title, total, total)}
      <div class="card qcard" style="text-align:center">
        <div class="kicker">Done</div>
        <p class="qq">${total} card${total > 1 ? "s" : ""} reviewed${again ? ` · ${again} to see again soon` : ""}</p>
        <p class="fine">They'll come back just before you'd forget them.</p>
      </div>
      <div class="qactions"><a class="btn" href="#/">Home</a></div>
    </div>`;
  };
  render();
}
const quizTop = (back, title, done, total) => `<div class="topbar"><a class="icon-btn" href="${back}" aria-label="Close">${ICON.close}</a><div class="title">${title}</div><span class="icon-btn fine" style="color:var(--muted)">${Math.min(done + 1, total)}/${total}</span></div>
  <div class="bar" style="margin:0 0 18px"><i style="width:${(100 * done / total).toFixed(0)}%"></i></div>`;

// ------------------------------------------------------------------ audio player (streams MP3s from the ilm-audio site)

const player = (() => {
  const el = $("#player"), audio = new Audio();
  audio.preload = "metadata";
  let cur = null;           // {rid, bookId, bookTitle, title}
  let lastSave = 0;
  const fmt = s => { s = Math.max(0, Math.floor(s || 0)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
  const RATES = [0.8, 1, 1.15, 1.3, 1.5];

  function render() {
    if (!cur) { el.hidden = true; document.body.classList.remove("has-player"); return; }
    el.hidden = false; document.body.classList.add("has-player");
    const dur = audio.duration || AUDIO.items[cur.rid] || 0;
    el.innerHTML = `
      <div class="pl-top">
        <a class="pl-title" href="#/read/${cur.bookId}/${cur.rid}"><span class="ar">${escA(cur.title)}</span><small class="ar">${esc(cur.bookTitle)}</small></a>
        <button class="icon-btn pl-x" data-a="close" aria-label="Stop">${ICON.close}</button>
      </div>
      <input class="pl-seek" type="range" min="0" max="${Math.round(dur)}" step="1" value="${Math.floor(audio.currentTime)}" aria-label="Position">
      <div class="pl-row">
        <span class="pl-t" id="plt">${fmt(audio.currentTime)} / ${fmt(dur)}</span>
        <button class="icon-btn" data-a="back" aria-label="Back 15 seconds">${ICON.back15}</button>
        <button class="pl-play" data-a="toggle" aria-label="${audio.paused ? "Play" : "Pause"}">${audio.paused ? ICON.play : ICON.pause}</button>
        <button class="icon-btn" data-a="fwd" aria-label="Forward 15 seconds">${ICON.fwd15}</button>
        <button class="pl-rate" data-a="rate" aria-label="Speed">${S.rate}×</button>
      </div>`;
  }
  function tick() {
    if (!cur) return;
    const seek = el.querySelector(".pl-seek"), t = $("#plt");
    if (seek && !seek.matches(":active")) seek.value = Math.floor(audio.currentTime);
    if (t) t.textContent = `${fmt(audio.currentTime)} / ${fmt(audio.duration || AUDIO.items[cur.rid])}`;
    if (Date.now() - lastSave > 5000) { S.apos[cur.rid] = Math.floor(audio.currentTime); save(); lastSave = Date.now(); }
  }

  el.addEventListener("click", e => {
    const a = e.target.closest("[data-a]")?.dataset.a; if (!a) return;
    if (a === "toggle") audio.paused ? audio.play() : audio.pause();
    if (a === "back") audio.currentTime = Math.max(0, audio.currentTime - 15);
    if (a === "fwd") audio.currentTime = Math.min(audio.duration || 1e9, audio.currentTime + 15);
    if (a === "rate") { S.rate = RATES[(RATES.indexOf(S.rate) + 1) % RATES.length]; audio.playbackRate = S.rate; save(); render(); }
    if (a === "close") { S.apos[cur.rid] = Math.floor(audio.currentTime); saveNow(); audio.pause(); audio.removeAttribute("src"); audio.load(); cur = null; render(); }
  });
  el.addEventListener("input", e => { if (e.target.classList.contains("pl-seek")) audio.currentTime = +e.target.value; });

  // Hide while reading: slide away when scrolling down, come back on scroll up, at the page end, or on play.
  let lastY = scrollY, hidden = false;
  const setHidden = h => {
    if (h === hidden) return;
    hidden = h;
    el.classList.toggle("pl-hidden", h);
    document.body.classList.toggle("player-hidden", h);
  };
  addEventListener("scroll", () => {
    if (!cur) return;
    const y = scrollY, atEnd = innerHeight + y >= document.documentElement.scrollHeight - 60;
    if (atEnd || y < 80) setHidden(false);
    else if (y > lastY + 6) setHidden(true);
    else if (y < lastY - 6) setHidden(false);
    lastY = y;
  }, { passive: true });
  addEventListener("hashchange", () => setHidden(false));
  audio.addEventListener("play", () => { setHidden(false); render(); });
  audio.addEventListener("pause", () => { if (cur) { S.apos[cur.rid] = Math.floor(audio.currentTime); saveNow(); } render(); });
  audio.addEventListener("loadedmetadata", render);
  audio.addEventListener("timeupdate", tick);
  audio.addEventListener("ended", () => {
    if (!cur) return;
    S.apos[cur.rid] = 0; saveNow(); render();
    toast(S.done[cur.rid] ? "Finished listening" : "Finished listening — tap the title to mark the reading finished", 4000);
  });
  audio.addEventListener("error", () => { if (cur) toast("Couldn't load the audio. Check your internet connection."); });

  function load(book, reading, autoplay) {
    if (cur && cur.rid === reading.id) { if (autoplay && audio.paused) audio.play(); return; }
    if (cur) { S.apos[cur.rid] = Math.floor(audio.currentTime); saveNow(); }
    cur = { rid: reading.id, bookId: book.id, bookTitle: book.title, title: reading.title };
    audio.src = AUDIO.base + reading.id + ".mp3";
    audio.playbackRate = S.rate;
    const resume = S.apos[reading.id] || 0;
    audio.addEventListener("loadedmetadata", () => { if (resume > 5 && resume < audio.duration - 5) audio.currentTime = resume; audio.playbackRate = S.rate; }, { once: true });
    if ("mediaSession" in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({ title: reading.title, artist: book.title, album: "Ilm",
        artwork: [{ src: "icons/icon-512.png", sizes: "512x512", type: "image/png" }] });
      navigator.mediaSession.setActionHandler("play", () => audio.play());
      navigator.mediaSession.setActionHandler("pause", () => audio.pause());
      navigator.mediaSession.setActionHandler("seekbackward", () => { audio.currentTime = Math.max(0, audio.currentTime - 15); });
      navigator.mediaSession.setActionHandler("seekforward", () => { audio.currentTime += 15; });
    }
    render();
    if (autoplay) audio.play().catch(() => render());
  }
  return { load };
})();

// ------------------------------------------------------------------ boot

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
route();
