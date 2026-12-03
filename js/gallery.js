// Screenshot viewer. Add <li data-src data-group data-caption data-w data-h> items to add screenshots.
(() => {
  const make = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  };
  document.querySelectorAll("[data-viewer]").forEach((root) => {
    const all = [...root.querySelectorAll(".viewer__data li")].map(
      (li) => li.dataset,
    );
    if (!all.length) return;
    let list = all,
      i = 0;
    const stage = make("div", "viewer__stage"),
      img = make("img"),
      bar = make("div", "viewer__bar");
    const caption = make("span"),
      count = make("span"),
      thumbs = make("div", "viewer__thumbs"),
      groups = make("div", "filters");
    const button = (cls, label, text, fn) => {
      const b = make("button", cls, text);
      b.type = "button";
      b.setAttribute("aria-label", label);
      b.addEventListener("click", fn);
      return b;
    };
    const prev = button(
      "viewer__nav viewer__prev",
      "Previous screenshot",
      "‹",
      () => show(i - 1),
    );
    const next = button(
      "viewer__nav viewer__next",
      "Next screenshot",
      "›",
      () => show(i + 1),
    );
    const full = button(
      "viewer__full",
      "Toggle fullscreen",
      "Fullscreen",
      () => (dialog.open ? dialog.close() : open()),
    );
    const box = make("div", "viewer__box"),
      dialog = make("dialog", "viewer__dialog");
    dialog.setAttribute("aria-label", "Screenshot viewer");

    function show(n) {
      i = (n + list.length) % list.length;
      const s = list[i];
      img.src = s.src;
      img.alt = s.caption;
      img.width = s.w;
      img.height = s.h;
      img.classList.remove("is-in");
      void img.offsetWidth;
      img.classList.add("is-in");
      caption.textContent = s.caption;
      count.textContent = `${i + 1} / ${list.length}`;
      [...thumbs.children].forEach((t, k) =>
        t.setAttribute("aria-current", k === i),
      );
      prev.hidden = next.hidden = thumbs.hidden = list.length < 2;
    }
    function build() {
      thumbs.replaceChildren(
        ...list.map((s, k) => {
          const b = button("viewer__thumb", "Show " + s.caption, "", () =>
            show(k),
          );
          const t = make("img");
          t.src = s.src;
          t.alt = "";
          t.loading = "lazy";
          b.append(t);
          return b;
        }),
      );
      show(0);
    }
    const names = [...new Set(all.map((s) => s.group))];
    if (names.length > 1)
      ["All", ...names].forEach((name, k) => {
        const b = button("", name, name, () => {
          list = k ? all.filter((s) => s.group === name) : all;
          [...groups.children].forEach((c) =>
            c.setAttribute("aria-pressed", c === b),
          );
          build();
        });
        b.setAttribute("aria-pressed", !k);
        groups.append(b);
      });
    function open() {
      dialog.append(box);
      dialog.showModal();
      full.textContent = "Close";
      full.focus();
    }
    dialog.addEventListener("close", () => {
      root.append(box);
      full.textContent = "Fullscreen";
      full.focus();
    });
    box.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") {
        show(i - 1);
        e.preventDefault();
      }
      if (e.key === "ArrowRight") {
        show(i + 1);
        e.preventDefault();
      }
    });
    let x = null;
    stage.addEventListener("pointerdown", (e) => {
      x = e.clientX;
    });
    stage.addEventListener("pointerup", (e) => {
      if (x !== null && Math.abs(e.clientX - x) > 45)
        show(i + (e.clientX < x ? 1 : -1));
      x = null;
    });
    box.tabIndex = 0;
    stage.append(img, prev, next);
    bar.append(caption, count, full);
    box.append(stage, bar, thumbs);
    root.append(groups, box, dialog);
    build();
  });
})();
