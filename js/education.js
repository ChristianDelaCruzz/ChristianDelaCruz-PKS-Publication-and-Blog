// Education & Certifications: logos and photos, certificate gallery, filters with live counts,
// certificate preview, the certificate viewer, and scroll reveal.
(() => {
  "use strict";

  const page = document.querySelector(".ed");
  if (!page) return;

  const root = document.documentElement;
  const $ = (selector, scope = page) => scope.querySelector(selector);
  const $$ = (selector, scope = page) =>
    Array.from(scope.querySelectorAll(selector));

  function make(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  /* 1. Logos and photos: shown only when the file loads */
  $$("img[data-src]").forEach((img) => {
    const src = img.getAttribute("data-src");
    if (!src) return;
    const probe = new Image();
    probe.onload = () => {
      img.src = src;
      const figure = img.closest("figure");
      if (figure) figure.hidden = false;
    };
    probe.src = src;
  });

  /* 2. Certificates, read from the markup */
  const buttons = $$(".ed-item");
  const items = buttons.map((button) => {
    const d = button.dataset;
    return {
      btn: button,
      li: button.closest("li"),
      title: d.title || "",
      issuer: d.issuer || "",
      date: d.date || "",
      type: d.type || "",
      cat: d.cat || "",
      catLabel: d.catLabel || "",
      url: d.url || "",
      image: d.image || "",
      pdf: d.pdf || "",
      imageOK: false,
    };
  });

  const visibleItems = () => items.filter((it) => !it.li.hidden);
  const hasFile = (it) => it.imageOK || Boolean(it.pdf);
  const metaRows = (it) =>
    [
      ["Type", it.type],
      ["Issued by", it.issuer],
      ["Date", it.date],
      ["Category", it.catLabel],
    ].filter(([, value]) => value);

  function emptyNote(it) {
    if (it.pdf) return "Open the viewer to read it.";
    if (it.url)
      return "Use the verification link to view the credential online.";
    return "The preview for this certificate will appear here.";
  }

  /* 3. Stage: the large preview beside the list */
  const stage = document.getElementById("ed-stage");
  let current = null;

  if (stage) {
    var frame = stage.querySelector(".ed-stage__frame");
    var sTitle = stage.querySelector("h3");
    var sMeta = stage.querySelector(".ed-meta");
    var sView = stage.querySelector(".ed-stage__view");
    var sVerify = stage.querySelector(".ed-stage__verify");
  }

  function renderStage(it) {
    if (!stage) return;
    stage.classList.remove("is-in");
    void stage.offsetWidth;
    stage.classList.add("is-in");

    sTitle.textContent = it.title;
    sMeta.replaceChildren(
      ...metaRows(it).flatMap(([label, value]) => [
        make("dt", "", label),
        make("dd", "", value),
      ]),
    );

    frame.replaceChildren();
    frame.dataset.open = String(hasFile(it));
    if (it.imageOK) {
      const img = make("img");
      img.src = it.image;
      img.alt = `Certificate: ${it.title}`;
      img.decoding = "async";
      frame.append(img);
    } else {
      const box = make("div", "ed-stage__empty");
      box.append(
        make(
          "strong",
          "",
          it.pdf
            ? "PDF certificate available"
            : "Certificate preview not available",
        ),
        make("span", "", emptyNote(it)),
      );
      frame.append(box);
    }

    sView.textContent = hasFile(it) ? "View certificate" : "View details";
    sVerify.hidden = !it.url;
    if (it.url) sVerify.href = it.url;
  }

  function select(it) {
    items.forEach((other) =>
      other.btn.setAttribute("aria-current", String(other === it)),
    );
    current = it;
    renderStage(it);
  }

  buttons.forEach((button, i) => {
    button.addEventListener("click", () => select(items[i]));
  });

  // Thumbnails and the stage switch to the real image once it has loaded
  items.forEach((it) => {
    if (!it.image) return;
    const probe = new Image();
    probe.onload = () => {
      it.imageOK = true;
      const thumb = it.btn.querySelector(".ed-item__thumb");
      if (thumb) {
        const img = make("img");
        img.src = it.image;
        img.alt = "";
        img.loading = "lazy";
        img.decoding = "async";
        thumb.replaceChildren(img);
      }
      if (current === it) renderStage(it);
    };
    probe.src = it.image;
  });

  /* 4. Filters, live counts, and the links in "Areas of learning" */
  const filterButtons = $$(".ed-filter");
  const status = document.getElementById("ed-status");

  function countFor(key) {
    return key === "all"
      ? items.length
      : items.filter((it) => it.cat === key).length;
  }

  function fillCounts() {
    filterButtons.forEach((button) => {
      const badge = button.querySelector("b");
      if (badge) badge.textContent = String(countFor(button.dataset.filter));
    });
    $$("[data-area-count]").forEach((node) => {
      const n = countFor(node.dataset.areaCount);
      node.textContent = `${n} ${n === 1 ? "certificate" : "certificates"}`;
    });
  }

  function applyFilter(button) {
    const key = button.dataset.filter;
    items.forEach((it) => {
      it.li.hidden = !(key === "all" || it.cat === key);
    });
    filterButtons.forEach((other) =>
      other.setAttribute("aria-pressed", String(other === button)),
    );

    const shown = visibleItems();
    if (status) {
      status.textContent = `Showing ${shown.length} ${
        shown.length === 1 ? "certificate" : "certificates"
      }.`;
    }
    if (shown.length && (!current || current.li.hidden)) select(shown[0]);
  }

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => applyFilter(button));
  });

  // "View certificates" links in the Areas of learning section open the matching filter
  $$("[data-jump-filter]").forEach((link) => {
    link.addEventListener("click", () => {
      const target = filterButtons.find(
        (button) => button.dataset.filter === link.dataset.jumpFilter,
      );
      if (target) target.click();
    });
  });

  fillCounts();
  if (filterButtons.length) applyFilter(filterButtons[0]);
  else if (items.length) select(items[0]);

  /* 5. Certificate viewer */
  const viewer = document.getElementById("ed-viewer");
  const v = viewer
    ? {
        title: viewer.querySelector(".ed-viewer__title"),
        sub: viewer.querySelector(".ed-viewer__sub"),
        count: viewer.querySelector(".ed-viewer__count"),
        canvas: viewer.querySelector(".ed-viewer__canvas"),
        prev: viewer.querySelector(".ed-vprev"),
        next: viewer.querySelector(".ed-vnext"),
        zin: viewer.querySelector(".ed-vzin"),
        zout: viewer.querySelector(".ed-vzout"),
        full: viewer.querySelector(".ed-vfull"),
        dl: viewer.querySelector(".ed-vdl"),
        close: viewer.querySelector(".ed-vclose"),
        meta: viewer.querySelector(".ed-viewer__meta"),
        verify: viewer.querySelector(".ed-viewer__verify"),
      }
    : null;

  let list = [];
  let idx = 0;
  let zoom = 1;
  let opener = null;
  let img = null;

  function setInert(on) {
    Array.from(document.body.children).forEach((node) => {
      if (node === viewer || node.tagName === "SCRIPT") return;
      if (on) node.setAttribute("inert", "");
      else node.removeAttribute("inert");
    });
  }

  function applyZoom() {
    if (!img) return;
    img.classList.toggle("is-zoomed", zoom > 1);
    img.style.width = zoom > 1 ? `${zoom * 100}%` : "";
    if (zoom > 1) {
      v.canvas.scrollLeft = (v.canvas.scrollWidth - v.canvas.clientWidth) / 2;
      v.canvas.scrollTop = (v.canvas.scrollHeight - v.canvas.clientHeight) / 2;
    }
    v.zout.disabled = zoom <= 1;
    v.zin.disabled = zoom >= 4;
  }

  function zoomBy(step) {
    if (!img) return;
    zoom = clamp(zoom + step, 1, 4);
    applyZoom();
  }

  function show() {
    const it = list[idx];
    zoom = 1;
    img = null;
    v.canvas.replaceChildren();
    v.canvas.scrollTop = 0;
    v.canvas.scrollLeft = 0;

    v.title.textContent = it.title;
    v.sub.textContent = [it.issuer, it.date].filter(Boolean).join(", ");
    v.count.textContent = `${idx + 1} / ${list.length}`;
    v.meta.textContent = metaRows(it)
      .map(([label, value]) => `${label}: ${value}`)
      .join("   ");
    v.verify.hidden = !it.url;
    if (it.url) v.verify.href = it.url;

    if (it.imageOK) {
      img = make("img");
      img.src = it.image;
      img.alt = `Certificate: ${it.title}`;
      img.draggable = false;
      img.addEventListener("click", () => {
        zoom = zoom > 1 ? 1 : 2;
        applyZoom();
      });
      v.canvas.append(img);
    } else if (it.pdf) {
      const frameEl = make("iframe");
      frameEl.src = it.pdf;
      frameEl.title = `Certificate: ${it.title}`;
      v.canvas.append(frameEl);
    } else {
      const empty = make("div", "ed-viewer__empty");
      empty.append(
        make("strong", "", "Certificate file not available"),
        make(
          "p",
          "",
          it.url
            ? "The credential can be checked through the verification link below."
            : "This certificate has no preview file yet.",
        ),
      );
      v.canvas.append(empty);
    }

    const file = it.imageOK ? it.image : it.pdf;
    v.dl.hidden = !file;
    if (file) v.dl.href = file;

    const many = list.length > 1;
    v.prev.hidden = !many;
    v.next.hidden = !many;
    v.zin.hidden = !img;
    v.zout.hidden = !img;
    applyZoom();
  }

  function go(step) {
    if (list.length < 2) return;
    idx = (idx + step + list.length) % list.length;
    show();
  }

  function openViewer(it) {
    if (!viewer) return;
    list = visibleItems();
    idx = Math.max(0, list.indexOf(it));
    opener = document.activeElement;
    viewer.hidden = false;
    root.classList.add("ed-lock");
    setInert(true);
    show();
    v.close.focus();
  }

  function closeViewer() {
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen();
    }
    viewer.hidden = true;
    root.classList.remove("ed-lock");
    setInert(false);
    v.canvas.replaceChildren();
    if (opener && opener.focus) opener.focus();
  }

  if (viewer && stage) {
    sView.addEventListener("click", () => {
      if (current) openViewer(current);
    });
    frame.addEventListener("click", () => {
      if (current && hasFile(current)) openViewer(current);
    });

    v.close.addEventListener("click", closeViewer);
    v.prev.addEventListener("click", () => go(-1));
    v.next.addEventListener("click", () => go(1));
    v.zin.addEventListener("click", () => zoomBy(0.5));
    v.zout.addEventListener("click", () => zoomBy(-0.5));

    if (viewer.requestFullscreen && document.fullscreenEnabled) {
      v.full.addEventListener("click", () => {
        if (document.fullscreenElement) document.exitFullscreen();
        else viewer.requestFullscreen();
      });
    } else {
      v.full.hidden = true;
    }

    document.addEventListener("keydown", (event) => {
      if (viewer.hidden || event.ctrlKey || event.metaKey || event.altKey)
        return;

      if (event.key === "Escape") {
        closeViewer();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        go(-1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        go(1);
      } else if (event.key === "+" || event.key === "=") {
        zoomBy(0.5);
      } else if (event.key === "-" || event.key === "_") {
        zoomBy(-0.5);
      } else if (event.key === "0") {
        zoom = 1;
        applyZoom();
      } else if ((event.key === "f" || event.key === "F") && !v.full.hidden) {
        v.full.click();
      } else if (event.key === "Tab") {
        // Keep keyboard focus inside the open viewer
        const focusable = Array.from(
          viewer.querySelectorAll("button, a[href], iframe"),
        ).filter(
          (node) =>
            !node.hidden && !node.disabled && node.offsetParent !== null,
        );
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    });

    // Swipe between certificates on touch screens (not while zoomed)
    let startX = 0;
    let startY = 0;
    let tracking = false;
    v.canvas.addEventListener("pointerdown", (event) => {
      if (event.pointerType === "mouse" || zoom > 1) return;
      tracking = true;
      startX = event.clientX;
      startY = event.clientY;
    });
    v.canvas.addEventListener("pointerup", (event) => {
      if (!tracking) return;
      tracking = false;
      const dx = event.clientX - startX;
      const dy = event.clientY - startY;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        go(dx < 0 ? 1 : -1);
      }
    });
    v.canvas.addEventListener("pointercancel", () => {
      tracking = false;
    });
  }

  /* 6. Scroll reveal for the lower sections */
  const reveals = $$(".ed-rise");
  if (
    "IntersectionObserver" in window &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    root.classList.add("ed-js");
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" },
    );
    reveals.forEach((node) => io.observe(node));
  }
})();
