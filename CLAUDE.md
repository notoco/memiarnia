# Memiarnia

Android app of the repo owner (public repo github.com/notoco/memiarnia since 2026-12-19): an ad-free reader for 9GAG, Demotywatory, Joe Monster, Wiocha,
Mistrzowie, Chamsko, Jbzd, Kwejk, Jeja, Faktopedia, Memy.pl, Paczaizm, Anonimowe and Piekielni (text), Imgflip and Lemmy (1.14). Written from scratch in one session on 2026-12-16.

## How to work with the owner
- Always reply in Polish.
- Commit only when asked; never `git push` (the owner pushes). No Claude co-author line in commits.
- No single-letter variable names. Keep changes small.

## Layout
- `assets/app.js` – all UI logic and the site parsers (`SOURCES`).
- `assets/index.html`, `assets/app.css`, `assets/share.svg`.
- `src/pl/domowe/memiarnia/MainActivity.java` – one WebView on the fake origin `app.local`;
  `/fetch?url=` downloads listings from allowed hosts, `/share?url=|text=` opens Android's share sheet, `/save?url=` puts the file in MediaStore (Pictures|Movies/Memiarnia, no permission on API 30+).
- `src/pl/domowe/memiarnia/ShareProvider.java` – read-only access to the file being shared.
- Package `pl.domowe.memiarnia`, minSdk 30. Version is in `AndroidManifest.xml`.

## Releasing
Update `CHANGELOG.md`, the version in `AndroidManifest.xml` and
`fastlane/metadata/android/{pl-PL,en-US}/changelogs/<versionCode>.txt`, then commit and tag with `git tag -a vX.Y -m "Memiarnia X.Y"`
(annotated: the owner pushes with `--follow-tags`, which skips lightweight tags).
APKs are not in git (F-Droid's scanner refuses binaries): after the owner pushes, build the signed APK from the tag
and attach it as `memiarnia.apk`, always this name and the only APK of the release (`gh release create vX.Y build/memiarnia.apk`):
"Udostępnij aplikację" sends `…/releases/latest/download/memiarnia.apk` (DESIGN.md, chapter 6), and the app's own updater
and Obtainium read GitHub Releases. Releases before 1.22 have `memiarnia-X.Y.apk`.
Reproducible build: F-Droid (Debian trixie, `openjdk-21-jdk-headless`) runs `UNSIGNED=1 ./build.sh` on the tag and
ships our signed APK from Releases only if it equals theirs apart from the signature. So official builds must use
Debian's JDK 21 (`build.sh` picks `/usr/lib/jvm/java-21-openjdk-amd64` when javac is there), build-tools 35.0.0,
the dex zip keeps a fixed time (`zip -X`), and apksigner runs with `--alignment-preserved --v1-signing-enabled false`
(checked 2026-12-19: signed APK = unsigned APK + zero padding + signing block; Debian and Temurin JDK 21 give the same APK). Metadata for fdroiddata: fork gitlab.com/eszemene/fdroiddata,
branch `pl.domowe.memiarnia` (project id 90518738; a copy is on the owner's desktop as pl.domowe.memiarnia.yml).
Merge request https://gitlab.com/fdroid/fdroiddata/-/merge_requests/63290 opened 2026-12-20 with 1.14, asking for an
exception to the 6-month rule (public since 2026-12-19); its fork pipeline passed, including the reproducible Binaries check.
It was closed by F-Droid on 2026-12-24 only for the 6-month rule (no exception). Submit a new merge request from the same
fork branch after 2027-06-19, with the current version in the yml.
fdroid rewritemeta wants the canonical field order: AntiFeatures first, Binaries right after Repo, before Builds.
For each new version update the yml on that branch (versionName, versionCode, full commit hash, CurrentVersion*).

## Build and install
- `./build.sh` (aapt2, javac, d8, apksigner; no Gradle; JDK in `~/tools/jdk-21*`, SDK in `~/Android/Sdk`).
- `adb install -r build/memiarnia.apk` – keeps favorites.
- Since 1.12 official builds are signed with the release key `~/.android-keys/memiarnia-release.jks`
  (password in `memiarnia-release.pass`; copy on the NAS). Never lose or commit it: another key means uninstalling.
  Without it `build.sh` falls back to a local `debug.keystore`.

## Testing on the phone
Add `WebView.setWebContentsDebuggingEnabled(true);` temporarily, then
`adb forward tcp:19222 localabstract:webview_devtools_remote_<pid>` and drive the page over the DevTools
protocol (`Runtime.evaluate`). Remove the line and rebuild afterwards.

## Site quirks
- 9GAG and Jeja answer 403 to a browser User-Agent sent from Java, so none is set for them.
  Jeja then serves its desktop markup (`div.ob-left-box-images`).
- Kwejk and Jeja: the next page address is read from the current page.
- Joe Monster: no waiting room for pictures; film address is on the film page.
- Memy.pl: the waiting room is drawn by scripts, so only the main page. Paczaizm: picture is in `data-lazy-src`.
- Wykop was tried and dropped: its HTML pages are cached for hours and page 2 jumps weeks back; the API needs a key.
- In-app galleries: Demotywatory and Mistrzowie (tested only on Demotywatory).

## Owner's wishes so far
In-app galleries, waiting rooms, local-only favorites, site order and hiding, no voting or ratings,
videos start on tap with one shared mute switch, pull to refresh, optional pages instead of endless
scrolling, sharing the picture or film file.

## State on 2026-12-19
Version 1.12: backup of favorites and settings (`Backup` JavascriptInterface: `save(json)` to Downloads, `pick()` opens a file and calls `restoreBackup(text)`); new release key.
Version 1.14: the JavascriptInterface is now `App` (`version()`, `save(json)`, `pick()`); `/fetch` also allows api.github.com (update check only).
Settings live in `options` (localStorage key `options`, defaults in `DEFAULTS` in app.js; `setOption` stores and `applyOptions` sets body classes/data-theme/--text-scale). Settings screen is folding `<details>` sections.
Gestures: `options.swipeRight` (default `menu` = drawer) and `options.swipeLeft` (default `favorite`) can be menu/favorite/share/save/off; card actions click the card's own header button. Swipes must start 28px from the edges (Android's back gesture) and are ignored on a film's bottom 64px (seek bar). `html, body { touch-action: pan-y }` is required, otherwise WebView takes the sideways move and cancels the touch.
Version 1.11: double tap on a picture opens `#photo` (own pinch/drag/double-tap zoom, closed through history); save buttons (`saveButton` = `shareButton(post, 'save')`).
Version 1.10: text posts (`{title, link, text}`, `storyText()` keeps <br> breaks), Anonimowe and Piekielni; sites in a side panel (`#drawer`, closed through history so Back closes it) with Settings at its bottom; ↻ in the top bar replaced the settings icon; seen posts dim only the header.
Version 1.9 adds a ↻ button at the end of the list bar (`#sub`); it calls `open(name, index)` again, which reloads from page 1 at the top.
Version 1.8 adds Faktopedia, Memy.pl, Paczaizm and stops sideways wobble (`overflow-x: clip`, `overflow-wrap: anywhere`). Not `hidden` on html+body: body becomes the scroller and the sticky top bar, `window.scrollY`, pull to refresh and remembered places break.
Version 1.7 (favorites search, remembered list position, dimmed seen posts, in-page full screen) is installed on the phone, committed and tagged `v1.7`. Full screen is a CSS layer plus a `/fullscreen` request that hides the system bars: Chromium's own fullscreen ended on rotation. Note: `top` is a reserved browser name, do not use it as a variable.
Actually sending a shared file to someone has not been tried.
Imgflip: `/m/fun` stream, server-rendered `.base-unit`, GIFs are MP4 `video source`, next page from `a.pager-next`; units with `.base-img-has-more` (very tall series) skipped.
Lemmy: lemmy.world API `/api/v3/post/list?community_name=X%40lemmy.world&type_=All&sort=...`, next page `&page_cursor=<next_page>`. Only non-NSFW image posts whose URL path starts with /pictrs/ (any Lemmy server); Java's `media()` allows save/share of any https `/pictrs/image/` URL. memes@lemmy.world is slow (a few posts a day); lemmyshitpost is the busy one.
Checked and rejected 2026-12-20: Reddit (403/404), Memedroid, Know Your Meme, Tumblr (Cloudflare 403), iFunny (client-rendered), Imgur (viral mix, albums only as covers), FunnyJunk, Cheezburger, xkcd.
Since 1.15 there is no restored place after a restart (localStorage `places` is removed at start): coming back from the background (visibilitychange) reloads the page, so lists start fresh at the top, unless the app itself sent the user out within 5 s before (share button, an http link, the import file picker: `ownTrip`). Switching lists in the app keeps `feed.scroll` as before.
Since 1.15 the panel swipe (`swipeRight: 'menu'`) must start in the left half and may start at the very edge: MainActivity sets `setSystemGestureExclusionRects` on a 32 dp x 200 dp strip in the middle of the left edge (200 dp is Android's limit). Card swipes still start 28 px away from the edges.
1.15 additions: `SOURCES.Mix` (first key, `mix: true`, its own `load(feed)` fetching page N of each `options.mixSites` main list in parallel via `loadPage`, round-robin, `post.site` shown as a label; a site failing twice is dropped from that Mix feed; always endless). `loadPage` marks sites in `broken` (red dot in the panel). Long press (550 ms) on a card opens `#sheet` (closed through history, first in onpopstate); `card.post` holds the post; articles are not text-selectable. Theme `auto` asks `App.nightMode()`; `App.bars(theme)` colors root/status bar and sets light bar icons; `App.copy(text)` uses the clipboard. `autoCheckUpdate` runs 4 s after start, at most weekly (`updateChecked`, `updateDismissed`).
Since 1.16 two fingers on a picture (`article img, #viewer img`) call `openPhoto` and keep zooming in the same gesture through document-level handlers (`options.pinchZoom`). node is not on this shell's PATH: use /home/tomasz/.local/share/fnm/node-versions/v24.20.0/installation/bin/node (fnm).
Since 1.16 all icons are Tabler Icons (MIT, assets/icons/*.svg with assets/icons/LICENSE, credited in README), shown as CSS masks in the text color: `icon(name)` makes `span.ti.ti-<name>`; sound/full buttons swap the mask by class. Masks do not load from file:// in headless Chrome (CORS), only in the app.
Since 1.17 the look follows DESIGN.md (git-ignored in every repo: kept on disk, never published): one file, identical in Memiarnia, Przepiśnik, BrickID and Tuneport (~/Dokumenty/GitHub/…), master at ~/Pulpit/DESIGN.md; Memiarnia's exceptions are in its chapter 8, never in a copy of its own: app.css starts with chapter 7a copied as it is, then only roles (var(--accent) etc.), fixed colours only on pictures and films. Theme and accent are on <html> (data-theme, data-accent). Settings: one screen in settingsBox(), sheets through openSheet/choose/confirmSheet, post menu postMenu(card). Change shared values only in DESIGN.md, in all apps at once.
