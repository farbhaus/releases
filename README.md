# FARBHAUS releases

Downloads of the FARBHAUS apps. This repository holds only release builds and their update
feeds; the source code is not public.

## Farbplay

HDR reference viewer for Farbström rooms. macOS 14+, Apple Silicon.

Download `Farbplay-macos-arm64.zip` from the newest
[`farbplay-v…` release](https://github.com/farbhaus/releases/releases?q=farbplay&expanded=true),
unzip it and move Farbplay to Applications. The app is signed and notarized by Apple, and keeps
itself up to date from then on (Farbplay ▸ Check for Updates…).

## Farbcode

Coming soon.

---

`farbplay/appcast.xml` is the update feed the installed app checks. Every update is signed, and
the app refuses any that isn't.
