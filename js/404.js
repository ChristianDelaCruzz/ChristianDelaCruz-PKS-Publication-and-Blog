// 404 page: in-page links that survive <base>, and a slight pointer parallax.
(() => {
  // With <base href="/">, "#main" would navigate to the home page, so handle it here.
  document.querySelectorAll('a[href="#main"]').forEach((a) =>
    a.addEventListener("click", (e) => {
      e.preventDefault();
      const main = document.getElementById("main");
      main.focus({ preventScroll: true });
      main.scrollIntoView();
    }),
  );

  const art = document.querySelector(".e404__art"),
    main = document.getElementById("main");
  const calm = matchMedia("(prefers-reduced-motion: reduce)"),
    mouse = matchMedia("(hover: hover) and (pointer: fine)");
  main.addEventListener("pointermove", (e) => {
    if (calm.matches || !mouse.matches) return;
    art.style.translate = `${(e.clientX / innerWidth - 0.5) * 14}px ${(e.clientY / innerHeight - 0.5) * 10}px`;
  });
  main.addEventListener("pointerleave", () => {
    art.style.translate = "";
  });
})();
