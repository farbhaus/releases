# FARBHAUS releases

**Download the apps at [apps.farbhaus.pt](https://apps.farbhaus.pt).**

This repository only holds the release builds and the download pages; the source code isn't public.
Each app's builds are the releases tagged `<app>-v<version>` (`farbcode-v1.5.0`, `farbplay-v0.5.0`,
`fargo-v0.4.0`), published by the app's own release workflow. FioTransfer is released from
[its own repository](https://github.com/farbhaus/FioTransfer).

The site is plain HTML, served from `main` by GitHub Pages: `index.html` is the overview and
`<app>/index.html` is each app's page, to share on its own. `assets/app.js` finds the newest version of
each app and points the download buttons at its files, so a release needs no change here. The look is
that of [docs.farbhaus.pt](https://docs.farbhaus.pt); its values are at the top of `assets/style.css`.
Each `og.png` is the picture shown when that page's link is shared.

`farbcode/` also holds what installed copies of Farbcode check for updates: `appcast.xml` (the Mac's
Sparkle feed), `el9/` (the dnf repository; its packages are this repo's release files) and
`RPM-GPG-KEY-farbcode`, the key every package is signed with. Farbcode's release workflow writes them.

After every push, and once an hour, the "Check the site" workflow makes sure apps.farbhaus.pt serves every
file exactly as it is on `main`, and asks Pages to redeploy if it doesn't (`.github/check-site.sh`; run it
with `--check` to look by hand). A failed run means the site is still wrong after two redeploys.
