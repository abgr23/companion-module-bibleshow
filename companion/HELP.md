## BibleShow 5

Control **BibleShow 5** scripture presentation software via its built-in HTTP remote control server (default port `8282`).

### Setup

1. Open **BibleShow 5** and ensure **Remote Access** is enabled (`RemoteAccess=-1` in `BibleShow.ini`, listening on port `8282`).
2. If Companion runs on a different machine (such as a NAS or Docker host), allow inbound TCP port `8282` in Windows Firewall on the BibleShow PC.
3. Enter the BibleShow PC's IP address (e.g. `127.0.0.1` if local, or your LAN IP) and port (`8282`) in the connection configuration.
4. *(Optional)* Set **Book Name Language** to `Auto` (Tamil book names for `TAM`, English for `KJV`), `Always English`, or `Always Tamil`.
5. *(Optional)* Set **History Save File Path** to a mounted persistent volume path if running Companion inside Docker on a NAS.

### Features

- **Page 1 — Dynamic Book → Chapter → Verse Picker (Stream Deck XL)**: Browse all 66 books (color-coded, auto Tamil/English names), 1,189 chapters, and 31,102 verses without interrupting the live verse on screen!
- **Page 2 — Verse History & Displayed Verse Font Controls**: Auto-tracks up to 140 recently viewed/displayed verses (deduplicated, newest first) with one-tap **Save History**, **Clear**, and **VERSE A+ / A-** buttons that adjust **BibleShow 5's actual Scripture Verse `Maximum Size:` slider** (`TxtVerFntMaxSld`) via the bundled Windows Font Bridge (`bridge/Start-FontBridge.bat`, port `8283`).
  - *Note*: Keep `bridge/Start-FontBridge.bat` running on the BibleShow PC and allow inbound TCP port `8283` in Windows Firewall. If BibleShow hides the slider, open **Options → Configure → Text → Verse** in BibleShow 5.
- **Page 3 — Offline TSK Cross-References**: Bundled **Treasury of Scripture Knowledge** database (332,150 top cross-references across 29,364 verses, CC-BY OpenBible.info) works **100% offline** with up to 28 highest-voted cross-references per verse (2 pages of 14 buttons).
- **Live Control & Navigation**: Show Live, Preview, Freeze, Hide/Clear, Toggle Show/Hide, Add to Program, Next/Prev Verse & Chapter, Switch/Cycle Version (`TAM` ↔ `KJV`).
- **Tamil & English Book Labels**: Automatically shows BibleShow 5's exact Tamil abbreviations (`ஆதி`, `சங்`, `லூக்`, `யோவா`, `வெளிப்`, etc.) when the active Bible version is Tamil (`TAM`), and English abbreviations (`Gen`, `Psa`, `Luke`, `John`, `Rev`, etc.) when English (`KJV`).

### Credits

- **BibleShow 5** is developed by **Miodrag Recheşan** (Romania, [BibleShow.net](https://www.bibleshow.net) / `contact@BibleShow.net`), with digital signing supported by **eBiblia Ministries**.
- Cross-reference data from [OpenBible.info](https://www.openbible.info/labs/cross-references/) (CC-BY), derived from the public-domain *Treasury of Scripture Knowledge*.
