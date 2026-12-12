# Ilm — personal Islamic knowledge reader (phase 1)

A web app you install on your iPhone home screen. No accounts, no server. Your progress, highlights and notes are stored on the phone.

## Folders
- `app/` is the whole app. This is the folder you put online.
- `raw/` holds the downloaded source texts (Shamela via turath.io, and OpenITI).
- `tools/build_books.py` turns `raw/` into `app/data/` (the readings and the Jalalayn tafsir).
- `tools/make_icons.py` draws the app icons.

## Run it on the Mac
```bash
python3 -m http.server 8765 --directory app
```
Then open http://localhost:8765

## After changing books or app code
1. `python3 -I tools/build_books.py`
2. Bump `VERSION` in `app/sw.js`, `APP_VERSION` in `app/app.js` and the `?v=` on style.css/app.js in `app/index.html` (keep all in step).
3. Run `tools/check_js.sh` before publishing. Otherwise phones can keep old cached data.

## Books (Level 1)
| Subject | Book | Source |
|---|---|---|
| Quran | al-Tibyan fi Adab Hamalat al-Quran (al-Nawawi) + Tafsir al-Jalalayn | shamela.ws 1969, 12876 |
| Seerah | Nur al-Yaqin (al-Khudari) | shamela.ws 23692 |
| 'Aqidah | Umm al-Barahin / al-Sanusiyya, used in place of 'Aqidat al-'Awam (no clean digital text found) | OpenITI JK001240 |
| Fiqh | Matn Abi Shuja' (al-Ghayah wa al-Taqrib). Replaced Safinat al-Naja, whose OpenITI text is defective | shamela.ws 11370 |
| Hadith | al-Arba'in al-Nawawiyya | shamela.ws 12836 |
| Tazkiyah | Bidayat al-Hidaya (al-Ghazali) | shamela.ws 12718 |
