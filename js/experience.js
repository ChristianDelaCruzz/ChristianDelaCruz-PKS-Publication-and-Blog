/* Experience page:
   1. Keeps the section nav below the sticky site header.
   2. Highlights the section currently in view in the section nav.
   3. Expandable project list opens one item at a time.
   4. Scroll reveal, same pattern as the other pages. */
(function () {
  "use strict";
  var root = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 1. Offset the section nav by the site header height when the header is sticky/fixed
  var header = document.querySelector(".site-header");
  var page = document.querySelector(".xp");
  function setTop() {
    if (!header || !page) return;
    var pos = getComputedStyle(header).position;
    var sticky = pos === "sticky" || pos === "fixed";
    page.style.setProperty(
      "--xp-top",
      sticky ? header.offsetHeight + "px" : "0px",
    );
  }
  setTop();
  window.addEventListener("resize", setTop);

  // 2. Section navigation
  var links = Array.prototype.slice.call(
    document.querySelectorAll(".xp-nav a"),
  );
  var map = {};
  links.forEach(function (a) {
    var id = a.getAttribute("href").slice(1);
    if (document.getElementById(id)) map[id] = a;
  });
  function setCurrent(id) {
    links.forEach(function (a) {
      a.removeAttribute("aria-current");
    });
    var a = map[id];
    if (!a) return;
    a.setAttribute("aria-current", "true");
    var bar = a.closest("ul");
    if (bar && bar.scrollWidth > bar.clientWidth) {
      bar.scrollLeft = a.offsetLeft - bar.clientWidth / 2 + a.clientWidth / 2;
    }
  }
  if ("IntersectionObserver" in window) {
    var navIO = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) setCurrent(e.target.id);
        });
      },
      { rootMargin: "-30% 0px -60% 0px" },
    );
    Object.keys(map).forEach(function (id) {
      navIO.observe(document.getElementById(id));
    });
  }

  // 3. Accordion: one open at a time, animated open and close
  var items = Array.prototype.slice.call(
    document.querySelectorAll('details[data-group="exp"]'),
  );
  var DUR = 280,
    EASE = "cubic-bezier(.22,.61,.36,1)";

  function body(d) {
    return d.querySelector(".xp-item__b");
  }
  function stop(d) {
    if (d._anim) {
      d._anim.cancel();
      d._anim = null;
    }
  }

  function openItem(d) {
    stop(d);
    d.classList.remove("is-closing");
    d.open = true;
    if (reduce) return;
    var b = body(d),
      h = b.offsetHeight;
    b.style.overflow = "hidden";
    d._anim = b.animate(
      [
        { height: "0px", opacity: 0 },
        { height: h + "px", opacity: 1 },
      ],
      { duration: DUR, easing: EASE },
    );
    d._anim.onfinish = d._anim.oncancel = function () {
      b.style.overflow = "";
      d._anim = null;
    };
  }

  function closeItem(d) {
    if (!d.open || d.classList.contains("is-closing")) return;
    stop(d);
    if (reduce) {
      d.open = false;
      return;
    }
    var b = body(d),
      h = b.offsetHeight;
    d.classList.add("is-closing");
    b.style.overflow = "hidden";
    d._anim = b.animate(
      [
        { height: h + "px", opacity: 1 },
        { height: "0px", opacity: 0 },
      ],
      { duration: DUR, easing: EASE },
    );
    d._anim.onfinish = function () {
      d.open = false;
      d.classList.remove("is-closing");
      b.style.overflow = "";
      d._anim = null;
    };
  }

  items.forEach(function (d) {
    d.querySelector("summary").addEventListener("click", function (e) {
      e.preventDefault(); // Enter and Space also fire click on summary
      if (d.open && !d.classList.contains("is-closing")) {
        closeItem(d);
      } else {
        items.forEach(function (o) {
          if (o !== d) closeItem(o);
        });
        openItem(d);
      }
    });
  });

  // 4. Scroll reveal (content stays visible if JS or IntersectionObserver is unavailable)
  if (!reduce && "IntersectionObserver" in window) {
    var targets = document.querySelectorAll(".xp-sec .xp-wrap");
    root.classList.add("xp-js");
    var revealIO = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            revealIO.unobserve(e.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.05 },
    );
    targets.forEach(function (t) {
      t.classList.add("xp-rise");
      revealIO.observe(t);
    });
  }
})();
