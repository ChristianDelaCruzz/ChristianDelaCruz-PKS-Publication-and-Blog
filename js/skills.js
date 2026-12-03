(function () {
  "use strict";
  var root = document.documentElement;
  var page = document.querySelector(".sk");
  if (!page) return;

  /* 1. Icon fallback: if a sprite symbol is ever missing, show a text monogram instead */
  page.querySelectorAll("svg.sk-ic use").forEach(function (use) {
    var id = (use.getAttribute("href") || "").slice(1);
    if (document.getElementById(id)) return;
    var svg = use.closest("svg");
    var owner = svg.closest("[data-name]") || svg.parentElement;
    var label = (
      (owner && (owner.getAttribute("data-name") || owner.textContent)) ||
      "?"
    ).trim();
    var mono = document.createElement("span");
    mono.className = "sk-mono";
    mono.setAttribute("aria-hidden", "true");
    mono.textContent = label.slice(0, 2);
    svg.replaceWith(mono);
  });

  /* 2. Inspector panel */
  var panel = document.getElementById("sk-panel");
  var empty = panel.querySelector(".sk-panel__empty");
  var body = panel.querySelector(".sk-panel__body");
  var ui = {
    logo: panel.querySelector(".sk-panel__logo"),
    name: panel.querySelector(".sk-panel__name"),
    tag: panel.querySelector(".sk-panel__tag"),
    cat: panel.querySelector(".sk-panel__cat"),
    desc: panel.querySelector(".sk-panel__desc"),
    relTitle: panel.querySelector(".sk-panel__related h3"),
    relList: panel.querySelector(".sk-panel__related ul"),
    related: panel.querySelector(".sk-panel__related"),
    close: panel.querySelector(".sk-panel__close"),
  };
  var items = Array.prototype.slice.call(
    page.querySelectorAll(".sk-main button[data-id]"),
  );
  var sheet = window.matchMedia("(max-width: 1000px)");
  var current = null;
  var trigger = null;

  function logo(id, cls) {
    return (
      '<svg class="' +
      cls +
      '" aria-hidden="true" focusable="false"><use href="#i-' +
      id +
      '"></use></svg>'
    );
  }
  function clearTint() {
    Array.prototype.slice.call(panel.classList).forEach(function (c) {
      if (c.indexOf("t-") === 0) panel.classList.remove(c);
    });
  }
  function select(btn) {
    if (current) current.setAttribute("aria-pressed", "false");
    current = btn;
    clearTint();
    if (!btn) {
      panel.classList.remove("is-open");
      body.hidden = true;
      empty.hidden = false;
      return;
    }
    var id = btn.getAttribute("data-id");
    btn.setAttribute("aria-pressed", "true");
    panel.classList.add("t-" + id);
    ui.logo.innerHTML = logo(id, "sk-ic");
    ui.name.textContent = btn.getAttribute("data-name");
    ui.tag.textContent = btn.getAttribute("data-tag");
    ui.cat.textContent = btn.getAttribute("data-cat");
    ui.desc.textContent = btn.getAttribute("data-desc");

    var group = btn.getAttribute("data-group");
    var cat = btn.getAttribute("data-cat");
    var siblings = items.filter(function (o) {
      return (
        o !== btn &&
        o.getAttribute("data-cat") === cat &&
        o.getAttribute("data-group") === group
      );
    });
    ui.relList.innerHTML = "";
    siblings.forEach(function (o) {
      var li = document.createElement("li");
      var b = document.createElement("button");
      b.type = "button";
      b.className = "sk-rel t-" + o.getAttribute("data-id");
      b.innerHTML = logo(o.getAttribute("data-id"), "sk-ic");
      b.appendChild(document.createTextNode(o.getAttribute("data-name")));
      b.addEventListener("click", function () {
        select(o);
      });
      li.appendChild(b);
      ui.relList.appendChild(li);
    });
    ui.related.hidden = siblings.length === 0;
    ui.relTitle.textContent = "Also in " + group;

    empty.hidden = true;
    body.hidden = false;
    if (sheet.matches) {
      panel.classList.add("is-open");
      ui.name.focus({ preventScroll: true });
    }
  }
  items.forEach(function (btn) {
    btn.addEventListener("click", function () {
      trigger = btn;
      select(btn === current ? null : btn);
    });
  });
  function closePanel() {
    select(null);
    if (trigger && sheet.matches) trigger.focus({ preventScroll: true });
  }
  ui.close.addEventListener("click", closePanel);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && current && sheet.matches) closePanel();
  });

  /* 3. Category filter: fade in the chosen sections, hold the height so the page does not jump */
  var filters = Array.prototype.slice.call(page.querySelectorAll(".sk-filter"));
  var sections = Array.prototype.slice.call(page.querySelectorAll(".sk-sec"));
  var main = page.querySelector(".sk-main");
  var status = document.getElementById("sk-status");
  var release;
  function applyFilter(cat) {
    main.style.minHeight = main.offsetHeight + "px";
    var shown = 0;
    sections.forEach(function (s) {
      var on = cat === "all" || s.getAttribute("data-cat") === cat;
      s.hidden = !on;
      if (on) shown += s.querySelectorAll("button[data-id]").length;
    });
    filters.forEach(function (f) {
      f.setAttribute(
        "aria-pressed",
        String(f.getAttribute("data-filter") === cat),
      );
    });
    if (current && current.closest(".sk-sec").hidden) select(null);
    status.textContent = "Showing " + shown + " technologies.";
    clearTimeout(release);
    release = setTimeout(function () {
      main.style.minHeight = "";
    }, 600);
  }
  filters.forEach(function (f) {
    f.addEventListener("click", function () {
      applyFilter(f.getAttribute("data-filter"));
    });
  });

  /* 4. Scroll reveal for the lower sections (skipped when reduced motion is requested) */
  var rises = page.querySelectorAll(".sk-rise");
  if (
    "IntersectionObserver" in window &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    root.classList.add("sk-js");
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add("is-in");
            io.unobserve(en.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" },
    );
    rises.forEach(function (el) {
      io.observe(el);
    });
  }
})();
