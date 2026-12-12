// apps.farbhaus.pt: fill in the newest version of each app, and point its buttons at the files.
//
// An element with data-app="<repo> <tag prefix>" shows one app, for example
//   data-app="farbhaus/releases farbcode-v"     tags farbcode-v1.5.0 in the shared public repo
//   data-app="farbhaus/FioTransfer v"           tags v2.3.3 in the app's own public repo
// Inside it:
//   data-file=".dmg"     a link to the release's file whose name ends like this
//   data-os="mac"        (mac, windows, linux) the button to highlight for a visitor on that system
//   data-version         gets the version number, data-facts the version, date and notes link
// Until this has run, or when GitHub can't be reached, the buttons open the list of releases.

"use strict";

const CACHE_MS = 5 * 60 * 1000;   // GitHub allows 60 unauthenticated calls an hour per address

async function releases(repo) {
    const key = `releases:${repo}`;
    try {
        const cached = JSON.parse(sessionStorage.getItem(key));
        if (cached && Date.now() - cached.at < CACHE_MS) return cached.list;
    } catch { /* storage unavailable or garbled: fetch */ }

    const res = await fetch(`https://api.github.com/repos/${repo}/releases?per_page=100`,
        { headers: { Accept: "application/vnd.github+json" } });
    if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
    const list = (await res.json())
        .filter(r => !r.draft && !r.prerelease)
        .map(r => ({
            tag: r.tag_name, url: r.html_url, date: r.published_at,
            files: r.assets.map(a => ({ name: a.name, size: a.size, url: a.browser_download_url })),
        }));
    try { sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), list })); } catch { /* not cached */ }
    return list;
}

// By version number, not by date: an older line can be patched later.
function newest(list, prefix) {
    let best = null;
    for (const r of list) {
        if (!r.tag.startsWith(prefix)) continue;
        const version = r.tag.slice(prefix.length);
        if (!/^\d+\.\d+\.\d+$/.test(version)) continue;
        const v = version.split(".").map(Number);
        if (!best || (v[0] - best.v[0] || v[1] - best.v[1] || v[2] - best.v[2]) > 0) best = { ...r, v, version };
    }
    return best;
}

function link(href, text) {
    const a = document.createElement("a");
    a.href = href;
    a.textContent = text;
    return a;
}

function fill(el, rel) {
    for (const a of el.querySelectorAll("[data-file]")) {
        const file = rel.files.find(f => f.name.endsWith(a.dataset.file));
        a.href = file ? file.url : rel.url;
        if (file) a.title = `${file.name}, ${Math.max(1, Math.round(file.size / 1e6))} MB`;
    }
    for (const span of el.querySelectorAll("[data-version]")) span.textContent = ` · ${rel.version}`;
    const facts = el.querySelector("[data-facts]");
    if (facts) {
        const date = new Date(rel.date).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
        facts.replaceChildren(`Version ${rel.version} · ${date} · `, link(rel.url, "Release notes"));
    }
}

// Highlight the visitor's own system when the app has more than one.
const os = /Windows/.test(navigator.userAgent) ? "windows"
    : /Linux|X11/.test(navigator.userAgent) && !/Android/.test(navigator.userAgent) ? "linux" : "mac";
for (const group of document.querySelectorAll(".actions")) {
    const mine = group.querySelector(`[data-os="${os}"]`);
    if (!mine) continue;
    for (const b of group.querySelectorAll("[data-os]")) b.classList.toggle("brand", b === mine);
}

const wanted = new Map();          // one request per repository, however many apps it holds
for (const el of document.querySelectorAll("[data-app]")) {
    const [repo, prefix] = el.dataset.app.split(" ");
    if (!wanted.has(repo)) wanted.set(repo, releases(repo));
    wanted.get(repo).then(list => {
        const rel = newest(list, prefix);
        if (!rel) throw new Error(`no release ${prefix}*`);
        fill(el, rel);
    }).catch(() => {
        const facts = el.querySelector("[data-facts]");
        if (facts) facts.replaceChildren("Couldn't look up the latest version. The buttons open the ",
            link(`https://github.com/${repo}/releases`, "list of releases"), ".");
    });
}
