// Active section, reading progress, back-to-top and the collapsible mobile contents.
(() => {
  const toc = document.querySelector(".pks-toc");
  const article = document.querySelector(".pks-article");
  const links = [...toc.querySelectorAll("a")];
  const sections = links.map((a) => document.querySelector(a.hash));
  const bar = document.querySelector(".pks-progress");
  const top = document.querySelector(".pks-top");
  const mobile = matchMedia("(max-width: 900px)");

  const setToc = () => {
    toc.open = !mobile.matches;
  };
  setToc();
  mobile.addEventListener("change", setToc);
  links.forEach((a) =>
    a.addEventListener("click", () => {
      if (mobile.matches) toc.open = false;
    }),
  );
  toc.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && mobile.matches) {
      toc.open = false;
      toc.querySelector("summary").focus();
    }
  });

  const update = () => {
    const line =
      (parseFloat(
        getComputedStyle(document.documentElement).scrollPaddingTop,
      ) || 0) + 20;
    let current = 0;
    sections.forEach((s, i) => {
      if (s.getBoundingClientRect().top <= line) current = i;
    });
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2)
      current = sections.length - 1;
    links.forEach((a, i) =>
      i === current
        ? a.setAttribute("aria-current", "location")
        : a.removeAttribute("aria-current"),
    );
    const r = article.getBoundingClientRect();
    const done = Math.min(
      1,
      Math.max(0, -(r.top - line) / Math.max(1, r.height - innerHeight + line)),
    );
    bar.firstElementChild.style.transform = `scaleX(${done})`;
    bar.setAttribute("aria-valuenow", Math.round(done * 100));
    top.hidden = scrollY < innerHeight;
  };
  addEventListener("scroll", update, { passive: true });
  addEventListener("resize", update);
  update();
})();
