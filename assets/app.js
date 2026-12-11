// apps.farbhaus.pt: point each card's buttons at the newest release of its app.
//
// Releases live in github.com/farbhaus/releases, tagged <app>-v<version> (farbcode-v1.5.0), and
// carry the app's files. A button's data-asset is the extension of the file it downloads. Until this
// has run, or when GitHub can't be reached, the buttons open the release list, so the page always
// works.

"use strict";

const REPO = "farbhaus/releases";
const API = `https://api.github.com/repos/${REPO}/releases?per_page=100`;
const CACHE_KEY = "farbhaus-releases";
const CACHE_MS = 5 * 60 * 1000;   // the API allows 60 unauthenticated calls an hour per address

async function releases() {
    try {
        const cached = JSON.parse(sessionStorage.getItem(CACHE_KEY) || "null");
        if (cached && Date.now() - cached.at < CACHE_MS) return cached.list;
    } catch { /* storage unavailable or garbled: fetch */ }

    const res = await fetch(API, { headers: { Accept: "application/vnd.github+json" } });
    if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
    // Keep only what the page reads.
    const list = (await res.json())
        .filter(r => !r.draft && !r.prerelease)
        .map(r => ({
            tag: r.tag_name,
            url: r.html_url,
            date: r.published_at,
            assets: r.assets.map(a => ({ name: a.name, size: a.size, url: a.browser_download_url })),
        }));
    try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), list })); } catch { }
    return list;
}

// The newest release of one app, by version number (not by date: an older line can be patched later).
function newest(list, app) {
    const re = new RegExp(`^${app}-v(\\d+)\\.(\\d+)\\.(\\d+)$`);
    let best = null;
    for (const r of list) {
        const m = re.exec(r.tag);
        if (!m) continue;
        const v = m.slice(1).map(Number);
        const newer = !best || (v[0] - best.v[0] || v[1] - best.v[1] || v[2] - best.v[2]) > 0;
        if (newer) best = { ...r, v, version: v.join(".") };
    }
    return best;
}

const size = bytes => `${Math.round(bytes / 1048576)} MB`;
const day = iso => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

function fill(card, rel) {
    for (const link of card.querySelectorAll("[data-asset]")) {
        const asset = rel.assets.find(a => a.name.endsWith("." + link.dataset.asset));
        if (asset) {
            link.href = asset.url;
            link.hidden = false;
        } else {
            link.href = rel.url;                     // the release page lists whatever it has
        }
    }
    for (const span of card.querySelectorAll("[data-size]")) {
        const asset = rel.assets.find(a => a.name.endsWith("." + span.dataset.size));
        span.textContent = asset ? size(asset.size) : "";
    }

    const badge = card.querySelector("[data-version]");
    badge.textContent = rel.version;
    badge.hidden = false;

    const released = card.querySelector("[data-released]");
    released.replaceChildren(
        `Released ${day(rel.date)} · `,
        Object.assign(document.createElement("a"), { href: rel.url, textContent: "Release notes" }),
    );
}

function problem(text) {
    const status = document.getElementById("status");
    status.replaceChildren(
        text + " The buttons open ",
        Object.assign(document.createElement("a"), {
            href: `https://github.com/${REPO}/releases`, textContent: "the list of releases",
        }),
        " instead.",
    );
    status.hidden = false;
}

releases().then(list => {
    const missing = [];
    for (const card of document.querySelectorAll("[data-app]")) {
        const rel = newest(list, card.dataset.app);
        if (rel) fill(card, rel); else missing.push(card.querySelector("h2").textContent);
    }
    if (missing.length) problem(`No release of ${missing.join(" or ")} is published yet.`);
}).catch(() => problem("Couldn't reach GitHub for the latest versions."));
