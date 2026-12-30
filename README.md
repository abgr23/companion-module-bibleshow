# BibleShow 5 Module for Bitfocus Companion

Controls **BibleShow 5** via its built-in HTTP remote control server (default port `8282`). Designed for offline installation on a NAS (Docker or native Companion) with **3 ready-to-import Stream Deck XL (8 × 4) button pages**.

See [CHANGELOG.md](CHANGELOG.md) for full version history (`v1.0.0` → `v1.6.5`).

## Features (v1.6.5)

- **Page 31 (`BS Picker`) — Dynamic Book → Chapter → Verse Picker**: Matches Beta Page `51` 1:1. Browse all 66 books (BibleShow category colors, exact 1,189 chapters and 31,102 verses) **without interrupting the live verse on screen**, and auto-follows BibleShow when the live book/chapter/verse changes. Shows **reference + Tamil-safe verse snippet** (per-feedback `showVerseText` & `snippetChars: 40`). Toggle **Tap Mode** between **LIVE** (`shw`) and **PRV** (`prv`).
- **Page 32 (`BS History`) — Verse History & Font Controls**: Auto-tracks up to 140 recently viewed/displayed verses (deduplicated, newest first, saved with snippets, `snippetChars: 48`), with **Save History**, **Clear**, **+ Add to History**, and Verse Font **A+ / A-** controls (via optional `bridge/BibleShow-FontBridge.ps1`).
- **Page 33 (`BS TSK`) — Offline TSK Cross-References**: Matches Beta Page `53` 1:1. Bundled **Treasury of Scripture Knowledge** database (332,150 highest-voted cross-references across 29,364 verses, up to 28 per verse) runs **100% offline** inside `bibleshow-1.6.5.tgz`. Short-press previews (`prv`) and auto-pins source verse; long-press (`500 ms`) sends live (`shw`). Includes **`tsk_verse_display`** at `(0,6)` (tap to page text, hold `500 ms` to show live) and **`↻ SYNC (8282)`** at `(0,7)` (green when connected). Also provides **`tsk_verse_chunk_slot`** for building a panoramic 7-button reader strip.
- **Exact Beta-Matching Config Format**: `BibleShow5-XL-AllPages.companionconfig` uses the same `version: 6` (`type: "full"`) format as `BibleShowBeta-XL-Pages51-53.companionconfig` with `size: "auto"` on all dynamic slot & reader buttons (Companion v5 converts `auto` to `Shrink to fit` automatically, and Companion v4 also imports it cleanly).
- **Tamil & English Book Names**: Shows BibleShow 5's exact Tamil abbreviations (`ஆதி`, `சங்`, `லூக்`, `யோவா`, `வெளிப்`, etc.) for `TAM` and English abbreviations for `KJV` (configurable in settings: `Auto` / `Always English` / `Always Tamil`). Uses `visualLength()` so Tamil combining vowel signs (`\p{M}`) never prematurely truncate snippets.
- **Live Display & Navigation**: Show Live (`shw`), Preview (`prv`), Freeze (`frz`), Hide/Clear (`hid`), Toggle Show/Hide, Add to Program (`add`), Next/Previous Verse & Chapter, Switch/Cycle Version (`TAM` ↔ `KJV`), Freeform Reference Parser (`John 3:16`, `JHN 3:16`, `1 Cor 13:4`, `43:3:16`, `TAM:42:17:1`), plus API v1-inspired `display`, `autoplay`, `can.*`, and `live_ref` variables.

## Offline Installation (NAS / Docker)

1. In **Bitfocus Companion → Modules → Import module package**, upload **`bibleshow-1.6.5.tgz`**.
2. In **Buttons → Import / Export → Import**, upload the **single config file**:
   - **`BibleShow5-XL-AllPages.companionconfig`** — contains all 3 Stream Deck XL pages (**`31`: `BS Picker`**, **`32`: `BS History`**, **`33`: `BS TSK`**) and the `bibleshow` connection template. Select only those pages and map `bibleshow` to your existing connection (so your other pages remain untouched).
3. In the **BibleShow** connection settings:
   - Enable **Remote Access** in BibleShow 5 (default port `8282`).
   - Enter the BibleShow PC's LAN IP address and port `8282` (allow inbound TCP `8282` in Windows Firewall).
   - *(Optional)* Set **History Save File Path** to a mounted persistent volume path on Docker/NAS so saved history survives container rebuilds.
   - *(Optional)* If Tamil text appears as boxes (`□□□`) in your NAS container, install a Tamil font (e.g. Noto Sans Tamil) or set **Book Name Language** to `Always English`.

## Verified BibleShow 5 HTTP Endpoints

| Action | Path |
| --- | --- |
| Current state | `GET /` |
| List versions & books | `GET /::::books` |
| List chapters / verses | `GET /::::chapters` / `GET /::::verses` |
| Show / Preview / Freeze / Add | `GET /{VER}:{BOOK}:{CHAPTER}:{VERSE}:shw\|prv\|frz\|add` |
| Select/navigate to verse | `GET /{VER}:{BOOK}:{CHAPTER}:{VERSE}:` |
| Hide / clear live verse | `GET /::::hid` |
| Next / Previous verse | `GET /::::next` / `GET /::::back` |
| Next / Previous chapter | `GET /::::ahead` / `GET /::::behind` |
| Switch version (books view) | `GET /{VER}::::kb1` |

## Credits & Data Sources

- **BibleShow 5** is created and maintained by **Miodrag Recheşan** (Romania, [BibleShow.net](https://www.bibleshow.net) / `contact@BibleShow.net`), with code-signing support provided by **eBiblia Ministries**. Huge thanks to Miodrag for building BibleShow and generously sharing the new BibleShow HTTP API (v1) documentation to help improve this Companion integration.
  - *Note*: This is an independent community Bitfocus Companion module and is not officially affiliated with BibleShow.
- **Cross-Reference Data**: Derived from [OpenBible.info](https://www.openbible.info/labs/cross-references/) (CC-BY), based on the public-domain *Treasury of Scripture Knowledge* (TSK).
