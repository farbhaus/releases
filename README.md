# FARBHAUS releases

**Download the apps at [apps.farbhaus.pt](https://apps.farbhaus.pt).**

This repository only holds the release builds and the download page; the source code isn't public.
Each app's builds are the releases tagged `<app>-v<version>` (`farbcode-v1.5.0`, `farbplay-v0.5.0`),
copied unchanged from the app's own release. The page lists the newest of each.

`farbcode/` holds what installed copies of Farbcode check for updates: `appcast.xml` (the Mac's
Sparkle feed), `el9/` (the dnf repository; its packages are this repo's release files) and
`RPM-GPG-KEY-farbcode`, the key every package is signed with. Farbcode's release workflow writes them.
