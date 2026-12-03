// Project screenshot lightbox and filter feedback.
// To add screenshots to a project, add more links with the same data-shot value.
(() => {
  const links = [...document.querySelectorAll("a[data-shot]")];
  const make = (tag, cls, text) =>
    Object.assign(document.createElement(tag), {
      className: cls || "",
      textContent: text || "",
    });
  const button = (cls, label, text, fn) => {
    const b = make("button", cls, text);
    b.type = "button";
    b.setAttribute("aria-label", label);
    b.addEventListener("click", fn);
    return b;
  };

  if (links.length && window.HTMLDialogElement) {
    const dialog = make("dialog", "pf-box");
    dialog.setAttribute("aria-label", "Screenshot viewer");
    const img = make("img"),
      stage = make("div", "pf-box__stage"),
      bar = make("div", "pf-box__bar");
    const caption = make("p"),
      count = make("span"),
      thumbs = make("div", "pf-box__thumbs");
    caption.setAttribute("aria-live", "polite");
    let list = [],
      i = 0,
      opener;
    const show = (n) => {
      i = (n + list.length) % list.length;
      const a = list[i];
      img.src = a.href;
      img.alt = a.dataset.caption;
      caption.textContent = a.dataset.caption;
      count.textContent = `${i + 1} / ${list.length}`;
      [...thumbs.children].forEach((t, k) =>
        t.setAttribute("aria-current", k === i),
      );
    };
    const prev = button(
      "pf-box__nav pf-box__prev",
      "Previous screenshot",
      "‹",
      () => show(i - 1),
    );
    const next = button(
      "pf-box__nav pf-box__next",
      "Next screenshot",
      "›",
      () => show(i + 1),
    );
    const close = button("pf-box__close", "Close viewer", "Close ✕", () =>
      dialog.close(),
    );
    const open = (items, from) => {
      list = items;
      opener = from;
      prev.hidden = next.hidden = thumbs.hidden = list.length < 2;
      thumbs.replaceChildren(
        ...list.map((a, k) => {
          const b = button(
            "pf-box__thumb",
            "Show " + a.dataset.caption,
            "",
            () => show(k),
          );
          b.append(Object.assign(make("img"), { src: a.href, alt: "" }));
          return b;
        }),
      );
      show(0);
      dialog.showModal();
      close.focus();
    };
    stage.append(img, prev, next);
    bar.append(caption, count, close);
    dialog.append(bar, stage, thumbs);
    document.body.append(dialog);

    dialog.addEventListener("close", () => opener && opener.focus());
    dialog.addEventListener("click", (e) => {
      if (e.target === dialog) dialog.close();
    });
    dialog.addEventListener("keydown", (e) => {
      if (list.length > 1 && e.key === "ArrowLeft") {
        show(i - 1);
        e.preventDefault();
      }
      if (list.length > 1 && e.key === "ArrowRight") {
        show(i + 1);
        e.preventDefault();
      }
    });
    let x = null;
    stage.addEventListener("pointerdown", (e) => {
      x = e.clientX;
    });
    stage.addEventListener("pointerup", (e) => {
      if (list.length > 1 && x !== null && Math.abs(e.clientX - x) > 45)
        show(i + (e.clientX < x ? 1 : -1));
      x = null;
    });

    links.forEach((a) =>
      a.addEventListener("click", (e) => {
        if (e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        open(
          links.filter((l) => l.dataset.shot === a.dataset.shot),
          a,
        );
      }),
    );
    const all = document.querySelector("[data-shot-all]");
    if (all) {
      all.hidden = false;
      all.addEventListener("click", () => open(links, all));
    }
  }

  // main.js does the filtering; this adds the fade, the spoken count and index links.
  const projects = [...document.querySelectorAll("[data-cats]")];
  const buttons = [...document.querySelectorAll("[data-filter]")];
  const section = document.querySelector(".pf-systems");
  buttons.forEach((b) =>
    b.addEventListener("click", () => {
      const shown = projects.filter((p) => !p.hidden);
      shown.forEach((p) => {
        p.classList.remove("pf-in");
        void p.offsetWidth;
        p.classList.add("pf-in");
      });
      if (section)
        section.hidden = !section.querySelector("[data-cats]:not([hidden])");
      document.getElementById("pf-status").textContent =
        `${shown.length} project${shown.length === 1 ? "" : "s"} shown`;
    }),
  );
  document.querySelectorAll(".pf-toc a").forEach((a) =>
    a.addEventListener("click", () => {
      const target = document.querySelector(a.hash);
      if (target && (target.hidden || target.closest("[hidden]")))
        buttons[0].click();
    }),
  );
})();
