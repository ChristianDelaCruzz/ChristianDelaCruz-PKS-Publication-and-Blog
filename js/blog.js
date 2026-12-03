// Technical Knowledge Hub.
// Hub (pages/blog.html): category filter and links, deep links, topic counts, learning guides
//   and related categories from js/blog-data.js, and the code examples section.
// Guide pages (blog/<slug>.html): contents, reading progress, reading time, related guides,
//   previous and next navigation.
// Code blocks (both): syntax highlighting and a copy button. The text is never changed.
(() => {
  "use strict";

  /* ---------- Helpers ---------- */

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) =>
    Array.from(scope.querySelectorAll(selector));

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const phoneQuery = window.matchMedia("(max-width: 900px)");

  function make(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  // Runs one feature. If it fails, the others still run.
  function safely(name, task) {
    try {
      task();
    } catch (error) {
      console.warn(`[knowledge hub] ${name} skipped:`, error);
    }
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function slugify(text) {
    return (
      text
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "section"
    );
  }

  function uniqueId(base) {
    let id = base;
    let n = 2;
    while (document.getElementById(id)) {
      id = `${base}-${n}`;
      n += 1;
    }
    return id;
  }

  function isPlainObject(value) {
    return Boolean(value) && typeof value === "object" && !Array.isArray(value);
  }

  function plural(count, word) {
    return `${count} ${word}${count === 1 ? "" : "s"}`;
  }

  /* ---------- Content from js/blog-data.js ----------
     window.BLOG_TOPICS    { programming: "Programming & Development", ... }
     window.BLOG_ARTICLES  [ { slug, title, category, order, excerpt, tags }, ... ]
     Both are optional. With no guides, the hub shows no guide lists. */

  function isGuide(item) {
    return (
      Boolean(item) &&
      typeof item.slug === "string" &&
      item.slug.trim() !== "" &&
      typeof item.title === "string" &&
      typeof item.category === "string"
    );
  }

  const TOPIC_NAMES = isPlainObject(window.BLOG_TOPICS)
    ? window.BLOG_TOPICS
    : {};
  const GUIDES = (
    Array.isArray(window.BLOG_ARTICLES) ? window.BLOG_ARTICLES : []
  ).filter(isGuide);

  // Categories shown as related on each card. Override per card with data-related="database systems".
  const RELATED = {
    programming: ["database", "systems"],
    database: ["programming", "systems"],
    systems: ["programming", "database", "it"],
    it: ["systems", "academic"],
    academic: ["systems", "programming"],
    insights: ["academic", "programming"],
  };

  // Guide links are one folder away from blog/, so they work from pages/ and from blog/.
  function guideHref(guide) {
    return `../blog/${encodeURIComponent(guide.slug)}.html`;
  }

  function currentSlug() {
    let file = window.location.pathname.split("/").pop() || "";
    try {
      file = decodeURIComponent(file);
    } catch {
      /* keep the raw value */
    }
    return file.replace(/\.html?$/i, "");
  }

  function categoryName(key) {
    return TOPIC_NAMES[key] || key;
  }

  // Category order: the order in blog-data.js, or the order of the cards on the page.
  function categoryOrder() {
    const named = Object.keys(TOPIC_NAMES);
    return named.length
      ? named
      : $$("[data-topic]").map((section) => section.dataset.topic);
  }

  function sortGuides(list) {
    const order = categoryOrder();
    const rank = (guide) => {
      const index = order.indexOf(guide.category);
      return index === -1 ? order.length : index;
    };
    return list
      .slice()
      .sort(
        (a, b) =>
          rank(a) - rank(b) ||
          (Number(a.order) || 0) - (Number(b.order) || 0) ||
          a.title.localeCompare(b.title),
      );
  }

  function relatedGuides(guide, all, limit = 3) {
    const tags = new Set(guide.tags || []);
    const score = (item) =>
      (item.category === guide.category ? 2 : 0) +
      (item.tags || []).filter((tag) => tags.has(tag)).length;
    return all
      .filter((item) => item !== guide && score(item) > 0)
      .sort((a, b) => score(b) - score(a))
      .slice(0, limit);
  }

  function readingMinutes(body) {
    const words = body.textContent.trim().split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.ceil(words / 200));
  }

  /* ---------- Code highlighting and copy buttons ----------
     Highlighting only wraps existing text in <span> elements, so textContent
     (used by the copy button) always matches the original code. */

  const LANGUAGE_ALIASES = {
    js: "javascript",
    mjs: "javascript",
    ts: "typescript",
    py: "python",
    "c++": "cpp",
    cc: "cpp",
    htm: "html",
    mysql: "sql",
    postgresql: "sql",
    sqlite: "sql",
    txt: "text",
    plaintext: "text",
  };

  const JS_KEYWORDS =
    "async await break case catch class const continue default delete do else export extends false finally for from function if import in instanceof let new null of return static super switch this throw true try typeof undefined var void while yield";

  const KEYWORDS = {
    python:
      "and as assert async await break class continue def del elif else except False finally for from global if import in is lambda None nonlocal not or pass raise return True try while with yield".split(
        " ",
      ),
    java: "abstract boolean break byte case catch char class continue default do double else enum extends final finally float for if implements import instanceof int interface long new null package private protected public return short static super switch this throw throws try void while true false".split(
      " ",
    ),
    javascript: JS_KEYWORDS.split(" "),
    typescript:
      `${JS_KEYWORDS} interface type enum implements private public protected readonly string number boolean any unknown never`.split(
        " ",
      ),
    dart: "abstract as async await bool break case catch class const continue default do double dynamic else enum extends false final finally for if implements import in int late new null required return static String super switch this throw true try var void while with".split(
      " ",
    ),
    php: "abstract array as break case catch class const continue default do echo else elseif extends false final finally fn for foreach function if implements interface namespace new null private protected public return static switch throw true try use while".split(
      " ",
    ),
    c: "auto bool break case catch char class const continue default delete do double else enum extern false float for if include int long namespace new nullptr private public return short signed sizeof static struct switch template this throw true try typedef union unsigned using virtual void while".split(
      " ",
    ),
    sql: "add all alter and as asc between by case check column constraint create database default delete desc distinct drop else end exists foreign from group having in index inner insert into is join key left like limit not null on or order outer primary references right select set table then union unique update values view when where".split(
      " ",
    ),
  };
  KEYWORDS.cpp = KEYWORDS.c;

  const STRING = "\"(?:\\\\.|[^\"\\\\\\n])*\"|'(?:\\\\.|[^'\\\\\\n])*'";
  const SLASH_COMMENT = "\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/";
  const COMMENTS = {
    python: "#[^\\n]*",
    sql: "--[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/",
    php: "\\/\\/[^\\n]*|#[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/",
  };

  // Rules are tried in order, so comments and strings win over keywords inside them.
  // None of the rules use capturing groups, so each rule maps to one group number.
  function rulesFor(lang) {
    if (lang === "html") {
      return {
        flags: "g",
        rules: [
          ["com", "<!--[\\s\\S]*?-->"],
          ["str", STRING],
          ["key", "<\\/?[A-Za-z][\\w-]*|\\/?>"],
        ],
      };
    }
    if (lang === "css") {
      return {
        flags: "g",
        rules: [
          ["com", "\\/\\*[\\s\\S]*?\\*\\/"],
          ["str", STRING],
          ["key", "[\\w-]+(?=\\s*:[^{}]*;)"],
          ["num", "#[0-9a-fA-F]{3,8}\\b|\\b\\d+(?:\\.\\d+)?(?:px|rem|em|%|s)?"],
        ],
      };
    }

    const keywords = KEYWORDS[lang];
    if (!keywords) return null;

    const jsLike = lang === "javascript" || lang === "typescript";
    return {
      flags: lang === "sql" ? "gi" : "g",
      rules: [
        ["com", COMMENTS[lang] || SLASH_COMMENT],
        ["str", jsLike ? `${STRING}|\`(?:\\\\.|[^\`\\\\])*\`` : STRING],
        ["num", "\\b\\d+(?:\\.\\d+)?\\b"],
        ["key", `\\b(?:${keywords.join("|")})\\b`],
      ],
    };
  }

  function highlight(code, lang) {
    const set = rulesFor(lang);
    if (!set) return;

    const source = code.textContent;
    const pattern = new RegExp(
      set.rules.map(([, rule]) => `(${rule})`).join("|"),
      set.flags,
    );
    const fragment = document.createDocumentFragment();
    let last = 0;
    let match;

    while ((match = pattern.exec(source))) {
      if (match[0].length === 0) {
        pattern.lastIndex += 1;
        continue;
      }
      // The capturing group that matched tells us which rule to use (group 1 is rule 0)
      const group = match.findIndex((value, i) => i > 0 && value !== undefined);
      const kind = set.rules[group - 1][0];
      fragment.append(
        source.slice(last, match.index),
        make("span", `tk-${kind}`, match[0]),
      );
      last = match.index + match[0].length;
    }
    fragment.append(source.slice(last));
    code.replaceChildren(fragment);
  }

  function languageOf(code) {
    const match = /language-([\w+-]+)/.exec(code.className || "");
    const raw = match ? match[1].toLowerCase() : "text";
    return LANGUAGE_ALIASES[raw] || raw;
  }

  // Clipboard API when available, with a hidden text field as the fallback (for example on file://)
  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        /* fall through to the fallback */
      }
    }
    const field = make("textarea");
    field.value = text;
    field.setAttribute("readonly", "");
    Object.assign(field.style, {
      position: "fixed",
      opacity: "0",
      left: "-9999px",
    });
    document.body.append(field);
    field.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    field.remove();
    return ok;
  }

  function enhanceCode(code) {
    const pre = code.parentElement;
    if (!pre || pre.tagName !== "PRE") return;
    if (pre.parentElement && pre.parentElement.classList.contains("code")) {
      return; // already enhanced
    }

    const lang = languageOf(code);
    const box = make("div", "code");
    const bar = make("div", "code__bar");
    const button = make("button", "", "Copy code");
    button.type = "button";
    button.setAttribute("aria-live", "polite");

    let timer = 0;
    button.addEventListener("click", async () => {
      const ok = await copyText(code.textContent);
      button.textContent = ok ? "Copied ✓" : "Copy failed";
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        button.textContent = "Copy code";
      }, 2000);
    });

    bar.append(make("span", "", lang), button);
    pre.before(box);
    box.append(bar, pre);
    pre.tabIndex = 0;
    highlight(code, lang);
  }

  /* ---------- Knowledge hub: pages/blog.html ---------- */

  function readCategory(section) {
    const heading = $("h3", section);
    const key = section.dataset.topic || "";
    return {
      key,
      section,
      name: (heading && heading.textContent.trim()) || categoryName(key),
      count: section.querySelectorAll(".mg-items > li").length,
    };
  }

  // Inserts a block above the "Show only this category" link, or at the end if there is none
  function insertBeforeLink(section, node) {
    const footer = $(".mg-dept__link", section);
    if (footer) section.insertBefore(node, footer);
    else section.append(node);
  }

  function addCardMeta(category, guideCount) {
    const description = $(".mg-dept__desc", category.section);
    if (!description) return;
    const parts = [plural(category.count, "topic")];
    if (guideCount) parts.push(plural(guideCount, "guide"));
    description.after(make("p", "mg-dept__meta", parts.join(" · ")));
  }

  function renderGuides(category, guides) {
    if (!guides.length) return;

    const block = make("div", "mg-guides");
    block.append(make("p", "mg-guides__title", "Learning guides"));

    const list = make("ul", "mg-guides__list");
    guides.forEach((guide) => {
      const item = make("li");
      const link = make("a", "", guide.title);
      link.href = guideHref(guide);
      item.append(link);
      if (guide.excerpt) item.append(make("span", "", guide.excerpt));
      list.append(item);
    });
    block.append(list);
    insertBeforeLink(category.section, block);
  }

  function renderRelated(category, byKey) {
    const keys = (
      category.section.dataset.related ||
      (RELATED[category.key] || []).join(" ")
    )
      .split(/\s+/)
      .filter((key) => key && key !== category.key && byKey.has(key));
    if (!keys.length) return;

    const block = make("div", "mg-related");
    block.append(make("p", "mg-related__title", "Related categories"));

    const row = make("div", "mg-related__row");
    keys.forEach((key) => {
      const chip = make("button", "mg-related__chip", byKey.get(key).name);
      chip.type = "button";
      chip.dataset.jump = key;
      row.append(chip);
    });
    block.append(row);
    insertBeforeLink(category.section, block);
  }

  // Fills <span data-count="programming"></span> and <span data-count="all"></span>
  function fillCounts(byKey, total) {
    $$("[data-count]").forEach((node) => {
      const key = node.dataset.count;
      if (key === "all") {
        node.textContent = String(total);
      } else {
        const category = byKey.get(key);
        node.textContent = String(category ? category.count : 0);
      }
    });
  }

  // Arrow keys, Home, and End move between the filter buttons
  function moveFocus(event, items) {
    const index = items.indexOf(document.activeElement);
    if (index === -1) return;
    const last = items.length - 1;
    const targets = {
      ArrowRight: index === last ? 0 : index + 1,
      ArrowLeft: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    };
    const next = targets[event.key];
    if (next === undefined) return;
    event.preventDefault();
    items[next].focus();
  }

  function initHub(list) {
    const filters = $$("[data-pick]");
    const categories = $$("[data-topic]", list).map(readCategory);
    if (!categories.length) return;

    const byKey = new Map(
      categories.map((category) => [category.key, category]),
    );
    const total = categories.reduce((sum, item) => sum + item.count, 0);
    const status = $("#mg-status");
    const examples = $("#examples");
    const exampleCards = examples ? $$("[data-example-for]", examples) : [];
    const ordered = sortGuides(GUIDES);

    // Optional parts first, so the jump links they create get listeners below
    categories.forEach((category) => {
      const guides = ordered.filter((guide) => guide.category === category.key);
      safely(`card details for ${category.key}`, () =>
        addCardMeta(category, guides.length),
      );
      safely(`learning guides for ${category.key}`, () =>
        renderGuides(category, guides),
      );
      safely(`related categories for ${category.key}`, () =>
        renderRelated(category, byKey),
      );
    });
    safely("topic counts", () => fillCounts(byKey, total));

    // Code examples on the hub get the same copy buttons and highlighting as guides
    if (examples) {
      $$("pre > code", examples).forEach((code) =>
        safely("code example", () => enhanceCode(code)),
      );
    }

    function setHash(id) {
      const target = id ? `#${id}` : `${location.pathname}${location.search}`;
      try {
        history.replaceState(null, "", target);
      } catch {
        /* not supported in this context, so the URL stays as it is */
      }
    }

    function show(key, options = {}) {
      const isAll = key === "all";
      const category = byKey.get(key);
      if (!isAll && !category) return false;

      filters.forEach((button) => {
        button.setAttribute(
          "aria-pressed",
          String(button.dataset.pick === key),
        );
      });
      categories.forEach((item) => {
        item.section.hidden = !isAll && item.key !== key;
      });

      // Examples follow the filter. The section hides when no example matches.
      let visibleExamples = 0;
      exampleCards.forEach((card) => {
        const match = isAll || card.dataset.exampleFor === key;
        card.hidden = !match;
        if (match) visibleExamples += 1;
      });
      if (examples) examples.hidden = visibleExamples === 0;

      list.classList.toggle("is-single", !isAll);

      // Replay the short fade on every change
      list.classList.remove("is-in");
      void list.offsetWidth;
      list.classList.add("is-in");

      if (status) {
        status.textContent = isAll
          ? `Showing all ${categories.length} knowledge categories, ${total} topics.`
          : `Showing ${category.name}, ${category.count} topics.`;
      }
      if (options.updateHash !== false) setHash(isAll ? "" : `t-${key}`);
      return true;
    }

    function scrollToCategory(key) {
      const category = byKey.get(key);
      if (!category) return;

      // Leave room for the sticky topic bar when it is stuck to the top
      const bar = $(".mg-topics");
      const barHeight =
        bar && getComputedStyle(bar).position === "sticky"
          ? bar.offsetHeight
          : 0;
      const top =
        category.section.getBoundingClientRect().top +
        window.scrollY -
        barHeight -
        24;
      window.scrollTo({
        top: Math.max(0, top),
        behavior: reducedMotion.matches ? "auto" : "smooth",
      });

      // Move focus to the category heading for keyboard and screen reader users
      const heading = $("h3", category.section);
      if (heading) {
        if (!heading.hasAttribute("tabindex")) heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
      }
    }

    function keyFromHash(hash) {
      const match = /^#t-([a-z]+)$/i.exec(hash);
      if (!match) return null;
      const key = match[1].toLowerCase();
      return byKey.has(key) ? key : null;
    }

    // Filter buttons
    filters.forEach((button) => {
      button.addEventListener("click", () => show(button.dataset.pick));
    });
    const group = filters.length ? filters[0].parentElement : null;
    if (group) {
      group.addEventListener("keydown", (event) => moveFocus(event, filters));
    }

    // Category links: contents list, "Show only this category", and related chips
    $$("[data-jump]").forEach((node) => {
      node.addEventListener("click", (event) => {
        const key = node.dataset.jump;
        if (!byKey.has(key)) return;
        event.preventDefault();
        show(key);
        scrollToCategory(key);
      });
    });

    // Deep links such as blog.html#t-database
    const initial = keyFromHash(location.hash);
    if (initial) {
      show(initial, { updateHash: false });
      window.requestAnimationFrame(() => scrollToCategory(initial));
    }
    window.addEventListener("hashchange", () => {
      const key = keyFromHash(location.hash);
      if (key) {
        show(key, { updateHash: false });
        scrollToCategory(key);
      }
    });
  }

  /* ---------- Learning guide: blog/<slug>.html ---------- */

  function buildContents(body) {
    const headings = $$("h2, h3", body);
    const list = $(".art-toc ol");
    const links = [];

    headings.forEach((heading) => {
      if (!heading.id) heading.id = uniqueId(slugify(heading.textContent));
      if (!list) return;

      const link = make("a", "", heading.textContent.trim());
      link.href = `#${heading.id}`;
      const item = make("li");
      if (heading.tagName === "H3") item.className = "is-sub";
      item.append(link);
      list.append(item);
      links.push(link);
    });

    return { headings, links };
  }

  // On phones the contents starts closed and closes again after a choice
  function setupContentsPanel(links) {
    const panel = $(".art-toc");
    if (!panel) return;

    const sync = () => {
      panel.open = !phoneQuery.matches;
    };
    sync();
    phoneQuery.addEventListener("change", sync);

    links.forEach((link) => {
      link.addEventListener("click", () => {
        if (phoneQuery.matches) panel.open = false;
      });
    });
  }

  function trackReading(body, { headings, links }) {
    const bar = $(".art-progress");
    const fill = bar ? bar.firstElementChild : null;
    let frame = 0;

    function update() {
      frame = 0;

      if (fill) {
        const rect = body.getBoundingClientRect();
        const done =
          rect.height > 0
            ? clamp((window.innerHeight - rect.top) / rect.height, 0, 1)
            : 0;
        fill.style.transform = `scaleX(${done})`;
        bar.setAttribute("aria-valuenow", String(Math.round(done * 100)));
      }

      if (links.length) {
        let current = 0;
        headings.forEach((heading, i) => {
          if (heading.getBoundingClientRect().top <= 150) current = i;
        });
        links.forEach((link, i) => {
          if (i === current) link.setAttribute("aria-current", "location");
          else link.removeAttribute("aria-current");
        });
      }
    }

    // At most one update per frame while scrolling
    function request() {
      if (!frame) frame = window.requestAnimationFrame(update);
    }

    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    update();
  }

  function renderRelatedGuides(guide, ordered) {
    const section = $(".art-related");
    const slot = $(".art-related__slot");
    const related = guide ? relatedGuides(guide, ordered) : [];

    if (section) section.hidden = related.length === 0;
    if (!slot || !related.length) return;

    const list = make("ol", "mg-rows");
    related.forEach((item) => {
      const row = make("li", "mg-row");
      const text = make("div");
      const heading = make("h4");
      const link = make("a", "", item.title);
      link.href = guideHref(item);
      heading.append(link);
      text.append(heading);
      if (item.excerpt) text.append(make("p", "mg-excerpt", item.excerpt));
      row.append(text);
      list.append(row);
    });
    slot.replaceChildren(list);
  }

  function renderPager(ordered, index) {
    const pager = $(".art-pager");
    if (!pager || index === -1) return;

    pager.replaceChildren();
    [
      [ordered[index - 1], "← Previous guide", ""],
      [ordered[index + 1], "Next guide →", "is-next"],
    ].forEach(([item, label, className]) => {
      if (!item) return;
      const link = make("a", className);
      link.href = guideHref(item);
      link.append(make("span", "", label), make("strong", "", item.title));
      pager.append(link);
    });
  }

  function initGuide(body) {
    const ordered = sortGuides(GUIDES);
    const index = ordered.findIndex((guide) => guide.slug === currentSlug());
    const guide = index === -1 ? null : ordered[index];

    safely("reading time", () => {
      const minutes = $("[data-minutes]");
      if (minutes) minutes.textContent = `${readingMinutes(body)} min read`;
    });
    safely("category label", () => {
      const label = $("[data-category]");
      if (guide && label) label.textContent = categoryName(guide.category);
    });

    // Code is enhanced before the progress bar measures the page, so the heights are final
    $$("pre > code", body).forEach((code) =>
      safely("code block", () => enhanceCode(code)),
    );

    let contents = { headings: [], links: [] };
    safely("contents", () => {
      contents = buildContents(body);
      setupContentsPanel(contents.links);
    });
    safely("reading progress", () => trackReading(body, contents));
    safely("related guides", () => renderRelatedGuides(guide, ordered));
    safely("previous and next", () => renderPager(ordered, index));
  }

  /* ---------- Start ---------- */

  const guideBody = $(".art-body");
  const hubList = $(".mg-depts");

  if (guideBody) {
    safely("learning guide", () => initGuide(guideBody));
  } else if (hubList) {
    safely("knowledge hub", () => initHub(hubList));
  }
})();
