# Memiarnia

Private Android app of the repo owner: an ad-free reader for 9GAG, Demotywatory, Joe Monster, Wiocha,
Mistrzowie, Chamsko, Jbzd, Kwejk and Jeja. Written from scratch in one session on 2026-12-16.

## How to work with the owner
- Always reply in Polish.
- Commit only when asked; never `git push` (the owner pushes). No Claude co-author line in commits.
- No single-letter variable names. Keep changes small.

## Layout
- `assets/app.js` – all UI logic and the site parsers (`SOURCES`).
- `assets/index.html`, `assets/app.css`, `assets/share.svg`.
- `src/pl/domowe/memiarnia/MainActivity.java` – one WebView on the fake origin `app.local`;
  `/fetch?url=` downloads listings from allowed hosts, `/share?url=|text=` opens Android's share sheet.
- `src/pl/domowe/memiarnia/ShareProvider.java` – read-only access to the file being shared.
- Package `pl.domowe.memiarnia`, minSdk 30. Version is in `AndroidManifest.xml`.

## Releasing
Update `CHANGELOG.md`, the version in `AndroidManifest.xml` and the APK name in `README.md`, then commit and tag `vX.Y`.

## Build and install
- `./build.sh` (aapt2, javac, d8, apksigner; no Gradle; JDK in `~/tools/jdk-21*`, SDK in `~/Android/Sdk`).
- `adb install -r build/memiarnia.apk` – keeps favorites. `debug.keystore` is not in git and must be kept:
  another key means uninstalling, which deletes the favorites.
- `release/` holds the committed APK; put the new one there when committing a new version.

## Testing on the phone
Add `WebView.setWebContentsDebuggingEnabled(true);` temporarily, then
`adb forward tcp:19222 localabstract:webview_devtools_remote_<pid>` and drive the page over the DevTools
protocol (`Runtime.evaluate`). Remove the line and rebuild afterwards.

## Site quirks
- 9GAG and Jeja answer 403 to a browser User-Agent sent from Java, so none is set for them.
  Jeja then serves its desktop markup (`div.ob-left-box-images`).
- Kwejk and Jeja: the next page address is read from the current page.
- Joe Monster: no waiting room for pictures; film address is on the film page.
- In-app galleries: Demotywatory and Mistrzowie (tested only on Demotywatory).

## Owner's wishes so far
In-app galleries, waiting rooms, local-only favorites, site order and hiding, no voting or ratings,
videos start on tap with one shared mute switch, pull to refresh, optional pages instead of endless
scrolling, sharing the picture or film file.

## State on 2026-12-16
Version 1.7 (favorites search, remembered list position, dimmed seen posts, in-page full screen) is installed on the phone, committed and tagged `v1.7`. Full screen is a CSS layer plus a `/fullscreen` request that hides the system bars: Chromium's own fullscreen ended on rotation. Note: `top` is a reserved browser name, do not use it as a variable.
Actually sending a shared file to someone has not been tried.
