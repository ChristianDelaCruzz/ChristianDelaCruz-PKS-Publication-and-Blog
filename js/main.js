// Menu, header, reveal, filters, screenshot viewer, back-to-top, form checks.
(() => {
  const $ = (s, c = document) => c.querySelector(s),
    $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const menu = $("#menu-toggle"),
    nav = $("#site-nav"),
    head = $(".site-header");
  const setMenu = (open) => {
    nav.classList.toggle("is-open", open);
    menu.setAttribute("aria-expanded", open);
    document.documentElement.classList.toggle("menu-open", open);
    $$("main, footer").forEach((el) => {
      el.inert = open;
    });
  };
  menu.addEventListener("click", () =>
    setMenu(!nav.classList.contains("is-open")),
  );
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && nav.classList.contains("is-open")) {
      setMenu(false);
      menu.focus();
    }
  });
  matchMedia("(min-width: 1181px)").addEventListener("change", (e) => {
    if (e.matches) setMenu(false);
  });
  const onScroll = () => head.classList.toggle("is-scrolled", scrollY > 8);
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  if ($("body.site")) {
    const els = $$(".reveal");
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((es) =>
        es.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-visible");
            io.unobserve(e.target);
          }
        }),
      );
      els.forEach((el) => io.observe(el));
    } else els.forEach((el) => el.classList.add("is-visible"));
    const top = $(".to-top");
    addEventListener(
      "scroll",
      () => {
        top.hidden = scrollY < innerHeight / 2;
      },
      { passive: true },
    );
  }

  $$("[data-filter]").forEach((btn) =>
    btn.addEventListener("click", () => {
      const f = btn.dataset.filter;
      $$("[data-filter]").forEach((b) =>
        b.setAttribute("aria-pressed", b === btn),
      );
      $$("[data-cats]").forEach((el) => {
        el.hidden = f !== "all" && !el.dataset.cats.split(" ").includes(f);
        el.classList.add("is-visible");
      });
    }),
  );

  // Contact details, footer social links and form delivery all come from js/config.js.
  const cfg = window.SITE_CONFIG || {};
  const labels = {
    email: "Email",
    linkedin: "LinkedIn",
    facebook: "Facebook",
    github: "GitHub",
  };
  const href = (k) => (k === "email" ? "mailto:" + cfg[k] : cfg[k]);
  const el = (tag, props) => Object.assign(document.createElement(tag), props);
  const external = (a, k) => {
    if (k !== "email") {
      a.target = "_blank";
      a.rel = "noopener";
    }
    return a;
  };
  Object.keys(labels)
    .filter((k) => cfg[k])
    .forEach((k) => {
      const social = $(".foot-social");
      if (social) {
        const li = el("li");
        li.append(
          external(
            el("a", {
              className: "btn btn--social",
              href: href(k),
              textContent: labels[k],
            }),
            k,
          ),
        );
        social.append(li);
        social.hidden = false;
      }
      const row = $(`[data-contact="${k}"]`);
      if (!row) return;
      $(".contact__value", row).replaceChildren(
        external(
          el("a", {
            href: href(k),
            textContent: k === "email" ? cfg[k] : "Visit profile",
          }),
          k,
        ),
      );
      if (k === "email") {
        const copy = el("button", { type: "button", textContent: "Copy" });
        copy.setAttribute("aria-label", "Copy email address");
        copy.addEventListener("click", async () => {
          try {
            await navigator.clipboard.writeText(cfg.email);
            copy.textContent = "Copied ✓";
          } catch {
            copy.textContent = "Copy failed";
          }
          setTimeout(() => {
            copy.textContent = "Copy";
          }, 2000);
        });
        row.append(copy);
      }
    });

  const form = $("#contact");
  if (form) {
    const status = $("#status"),
      button = $('[type="submit"]', form),
      idle = button.innerHTML;
    if (cfg.formEndpoint) $("#form-notice").hidden = true;
    const say = (text, kind) => {
      status.textContent = text;
      status.className = kind || "";
    };
    const check = (f) => {
      const msg = !f.value.trim()
        ? "This field is required."
        : !f.validity.valid
          ? "Enter a valid email address."
          : "";
      $("#" + f.id + "-e").textContent = msg;
      f.setAttribute("aria-invalid", !!msg);
      return !msg;
    };
    const fields = $$("input[required],textarea[required]", form);
    fields.forEach((f) =>
      f.addEventListener("input", () => {
        if (f.getAttribute("aria-invalid") === "true") check(f);
      }),
    );
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      say("");
      const bad = fields.filter((f) => !check(f));
      if (bad.length) return bad[0].focus();
      if (!cfg.formEndpoint)
        return say("Not sent: message delivery is not set up yet.", "is-error");
      button.disabled = true;
      button.classList.add("is-loading");
      button.textContent = "Sending…";
      try {
        const res = await fetch(cfg.formEndpoint, {
          method: "POST",
          body: new FormData(form),
          headers: { Accept: "application/json" },
          signal: AbortSignal.timeout(15000),
        });
        if (!res.ok) throw new Error(res.status);
        form.reset();
        say("Thank you. Your message was sent.", "is-success");
      } catch {
        say(
          "Your message could not be sent. Please try again later.",
          "is-error",
        );
      }
      button.disabled = false;
      button.classList.remove("is-loading");
      button.innerHTML = idle;
    });
  }
})();

// Hide the floating back-to-top control while the footer's own one is on screen.
(() => {
  const foot = document.querySelector(".foot-base"),
    float = document.querySelector(".to-top, .pks-top");
  if (foot && float && "IntersectionObserver" in window)
    new IntersectionObserver(([e]) =>
      float.classList.toggle("is-docked", e.isIntersecting),
    ).observe(foot);
})();
