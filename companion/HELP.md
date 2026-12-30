## BibleShow 5

Control **BibleShow 5** scripture presentation software via its built-in HTTP remote control server (default port `8282`).

### Setup

1. Open **BibleShow 5** and ensure **Remote Access** is enabled (`RemoteAccess=-1` in `BibleShow.ini`, listening on port `8282`).
2. If Companion runs on a different machine (such as a NAS or Docker host), allow inbound TCP port `8282` in Windows Firewall on the BibleShow PC.
3. Enter the BibleShow PC's IP address (e.g. `192.168.0.xxx`) and port (`8282`) in the connection configuration.

### Features

- **Live Control**: Show Live, Preview, Freeze, Hide/Clear, Toggle Show/Hide, Add to Program
- **Navigation**: Next/Previous Verse, Next/Previous Chapter
- **Direct Verse Control**: Dropdown selection by Book, Chapter, and Verse (with variable support) or freeform reference parser (e.g. `John 3:16`, `Ps 23:1`, `43:3:16`, `TAM:42:17:1`)
- **Version Switching**: Auto-discovers installed Bible versions (e.g. `KJV`, `TAM`) and switches versions while keeping the current verse and display mode
- **Feedbacks**: Live/Showing, Frozen, Preview, Playing, Display State, Active Version, Active Reference
- **Variables**: `connected`, `state`, `is_live`, `version`, `reference`, `book_num`, `book_name`, `book_abbr`, `chapter`, `verse`, `verse_text`, `verse_count`, `available_versions`
- **Presets**: Ready-to-use buttons for Navigation, Live Control, Status readout, Versions, and Quick Verses
