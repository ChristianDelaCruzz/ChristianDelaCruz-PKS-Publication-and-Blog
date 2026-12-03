// Home call-to-action: show social links only for addresses filled in js/config.js.
(() => {
  const list = document.querySelector(".cta-social"),
    cfg = window.SITE_CONFIG || {};
  if (!list) return;
  [
    ["email", "Email"],
    ["linkedin", "LinkedIn"],
    ["facebook", "Facebook"],
    ["github", "GitHub"],
  ].forEach(([key, label]) => {
    if (!cfg[key]) return;
    const li = document.createElement("li"),
      a = document.createElement("a");
    a.className = "btn";
    a.textContent = label;
    a.href = key === "email" ? "mailto:" + cfg[key] : cfg[key];
    if (key !== "email") {
      a.target = "_blank";
      a.rel = "noopener";
    }
    li.append(a);
    list.append(li);
    list.hidden = false;
  });
})();
