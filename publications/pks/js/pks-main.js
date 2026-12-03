// Entrance reveal. Content shows immediately if IntersectionObserver is unavailable.
(() => {
  const items = document.querySelectorAll(".pks-reveal");
  if (!("IntersectionObserver" in window))
    return items.forEach((el) => el.classList.add("is-visible"));
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add("is-visible");
      io.unobserve(e.target);
    });
  });
  items.forEach((el) => io.observe(el));
})();

// Document access. To enable it, put your PDF in publications/pks/documents/
// and set data-pdf="documents/your-file.pdf" on #pks-doc in index.html.
(() => {
  const box = document.getElementById("pks-doc");
  const file = box && box.dataset.pdf.trim();
  if (!file) return;
  const el = (tag, props) => Object.assign(document.createElement(tag), props);
  const actions = el("p", { className: "pks-actions" });
  const read = el("a", {
    className: "pks-btn pks-btn--solid",
    href: file,
    target: "_blank",
    rel: "noopener",
    textContent: "Read full paper",
  });
  const save = el("a", {
    className: "pks-btn",
    href: file,
    download: "",
    textContent: "Download PDF",
  });
  actions.append(read, save);
  const viewer = el("iframe", {
    className: "pks-viewer",
    src: file,
    title: box.dataset.title,
    loading: "lazy",
  });
  const note = el("p", {
    className: "pks-muted",
    textContent:
      "If the preview does not show on your device, use “Read full paper”.",
  });
  box.replaceChildren(actions, viewer, note);
})();
