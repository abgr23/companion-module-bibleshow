# BibleShow 5 Module for Bitfocus Companion

Controls **BibleShow 5** via its built-in HTTP remote control server (default port `8282`). Designed for offline installation on a NAS (Docker or native Companion) with **3 ready-to-import Stream Deck XL (8 × 4) button pages**.

See [CHANGELOG.md](CHANGELOG.md) for full version history (`v1.0.0` → `v1.1.0` → `v1.2.0`).

## Features (v1.2.0)

- **Page 1 — Dynamic Book → Chapter → Verse Picker**: Browse all 66 books (BibleShow category colors, exact 1,189 chapters and 31,102 verses) **without interrupting the live verse on screen**. Toggle **Tap Mode** between **LIVE** (`shw`) and **PRV** (`prv`).
- **Page 2 — Verse History & Font Controls**: Auto-tracks up to 140 recently viewed/displayed verses (deduplicated, newest first), with **Save History**, **Clear**, **+ Add to History**, and **A+ / A-** Stream Deck button font size controls.
  - *Note: BibleShow 5 has no HTTP endpoint or hotkey for its projector output font size; `A+` / `A-` adjusts the Stream Deck button font size.*
- **Page 3 — Offline TSK Cross-References**: Bundled **Treasury of Scripture Knowledge** database (332,150 highest-voted cross-references across 29,364 verses, up to 28 per verse) runs **100% offline** inside `bibleshow-1.2.0.tgz`.
- **Tamil & English Book Names**: Shows BibleShow 5's exact Tamil abbreviations (`ஆதி`, `சங்`, `லூக்`, `யோவா`, `வெளிப்`, etc.) for `TAM` and English abbreviations for `KJV` (configurable in settings: `Auto` / `Always English` / `Always Tamil`).
- **Live Display & Navigation**: Show Live (`shw`), Preview (`prv`), Freeze (`frz`), Hide/Clear (`hid`), Toggle Show/Hide, Add to Program (`add`), Next/Previous Verse & Chapter, Switch/Cycle Version (`TAM` ↔ `KJV`), Freeform Reference Parser (`John 3:16`, `1 Cor 13:4`, `43:3:16`, `TAM:42:17:1`).

## Offline Installation (NAS / Docker)

1. In **Bitfocus Companion → Modules → Import module package**, upload **`bibleshow-1.2.0.tgz`**.
2. In **Buttons → Import / Export → Import**, import the 3 Stream Deck XL pages (map `bibleshow` to your existing connection):
   - **`BibleShow5-XL-Page1-Picker.companionconfig`** — Book → Chapter → Verse Picker
   - **`BibleShow5-XL-Page2-History.companionconfig`** — Verse History, Save/Clear & Font+ / Font-
   - **`BibleShow5-XL-Page3-TSK.companionconfig`** — Offline TSK Cross-References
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
