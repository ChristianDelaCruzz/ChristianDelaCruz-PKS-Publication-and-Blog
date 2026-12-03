// Site-wide theme: sets <html data-theme>, remembers the choice where storage works.
(() => {
  const root = document.documentElement;
  let saved;
  try {
    saved = localStorage.getItem("theme");
  } catch {}
  root.dataset.theme =
    saved ||
    (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  document.addEventListener("DOMContentLoaded", () => {
    const btn = document.getElementById("theme-toggle");
    if (!btn) return;
    const sync = () =>
      btn.setAttribute("aria-pressed", root.dataset.theme === "dark");
    sync();
    btn.addEventListener("click", () => {
      root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
      try {
        localStorage.setItem("theme", root.dataset.theme);
      } catch {}
      sync();
    });
  });
})();
