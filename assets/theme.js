// Light or dark, as on docs.farbhaus.pt: the system's setting until the visitor uses the switch.
// Loaded in <head> without defer, so the page never flashes in the wrong theme.

"use strict";

(() => {
    const KEY = "farbhaus-theme";
    const root = document.documentElement;
    const system = matchMedia("(prefers-color-scheme: dark)");
    const saved = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
    const apply = () => root.classList.toggle("dark", saved() ? saved() === "dark" : system.matches);

    apply();
    system.addEventListener("change", apply);

    document.addEventListener("DOMContentLoaded", () => {
        const button = document.querySelector(".switch");
        const label = () => button.setAttribute("aria-checked", root.classList.contains("dark"));
        label();
        system.addEventListener("change", label);
        button.addEventListener("click", () => {
            const dark = root.classList.toggle("dark");
            try { localStorage.setItem(KEY, dark ? "dark" : "light"); } catch { /* this page only */ }
            label();
        });
    });
})();
