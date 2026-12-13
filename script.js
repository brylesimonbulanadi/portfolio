// script.js — add before </body> as: <script src="script.js" defer></script>
// Creates the helper elements itself, so no extra HTML is needed.
document.body.insertAdjacentHTML("afterbegin",
  '<div id="progress"></div>' +
  '<button id="to-top" type="button" aria-label="Back to top">↑</button>' +
  '<div id="lightbox" role="dialog" aria-label="Design preview"><button id="lightbox-close" type="button" aria-label="Close">✕</button><img src="" alt=""></div>');

/* ===== extra.js — paste inside your existing <script>, after showDesign(0); startDesignSlider(); ===== */

// 1. Scroll progress bar + back-to-top button
const progress = document.getElementById("progress");
const toTop = document.getElementById("to-top");
function onScroll() {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  progress.style.width = (max > 0 ? (window.scrollY / max) * 100 : 0) + "%";
  toTop.classList.toggle("show", window.scrollY > 600);
}
window.addEventListener("scroll", onScroll, { passive: true });
toTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
onScroll();

// 2. Highlight the nav link for the section in view
const navAnchors = [...navLinks.querySelectorAll("a")];
const sectionObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    navAnchors.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + entry.target.id));
  });
}, { rootMargin: "-45% 0px -50% 0px" });
navAnchors.forEach((a) => {
  const target = document.querySelector(a.getAttribute("href"));
  if (target) sectionObserver.observe(target);
});

// 3. Design slider: pause on hover, arrow keys, swipe, counter
const slider = document.querySelector(".design-slider");
const counter = document.createElement("div");
counter.className = "slider-count";
document.getElementById("design-dots").before(counter);
const baseShow = showDesign;
showDesign = function (i) { baseShow(i); counter.textContent = `${designIndex + 1} / ${designItems.length}`; };
showDesign(designIndex);

slider.addEventListener("mouseenter", () => clearInterval(designTimer));
slider.addEventListener("mouseleave", startDesignSlider);
slider.tabIndex = 0;
slider.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft") { showDesign(designIndex - 1); startDesignSlider(); }
  if (e.key === "ArrowRight") { showDesign(designIndex + 1); startDesignSlider(); }
});
let touchX = null;
slider.addEventListener("touchstart", (e) => { touchX = e.touches[0].clientX; }, { passive: true });
slider.addEventListener("touchend", (e) => {
  if (touchX === null) return;
  const dx = e.changedTouches[0].clientX - touchX;
  if (Math.abs(dx) > 50) { showDesign(designIndex + (dx < 0 ? 1 : -1)); startDesignSlider(); }
  touchX = null;
});

// 4. Lightbox: click a design to view it full size
const lightbox = document.getElementById("lightbox");
const lightboxImg = lightbox.querySelector("img");
designItems.forEach((slide) => {
  slide.querySelector("img").addEventListener("click", (e) => {
    lightboxImg.src = e.target.src;
    lightboxImg.alt = e.target.alt;
    lightbox.classList.add("open");
    clearInterval(designTimer);
  });
});
function closeLightbox() { lightbox.classList.remove("open"); startDesignSlider(); }
lightbox.addEventListener("click", (e) => { if (e.target !== lightboxImg) closeLightbox(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeLightbox(); });

// 5. Scroll-reveal animation on every section (content stays visible if JS is off)
document.documentElement.classList.add("js");
const revealSelectors = [
  ".kicker", ".accent-line", "section h2", ".section-copy",
  ".card", ".timeline-item", ".focus", ".chips .chip", ".list li", ".contact-content > *"
];
const seen = new Set();
document.querySelectorAll("main section:not(.hero)").forEach((section) => {
  let order = 0;
  section.querySelectorAll(revealSelectors.join(",")).forEach((el) => {
    if (seen.has(el)) return;
    seen.add(el);
    el.classList.add("reveal");
    // Stagger siblings slightly (capped so nothing waits long)
    el.style.setProperty("--d", Math.min(order++ * 0.07, 0.5) + "s");
  });
});
const revealObserver = new IntersectionObserver((entries, obs) => {
  entries.forEach((entry) => {
    const isHeading = entry.target.tagName === "H2";
    if (entry.isIntersecting) {
      entry.target.classList.add("in");
      if (!isHeading) obs.unobserve(entry.target);   // other items animate once
    } else if (isHeading) {
      entry.target.classList.remove("in");            // headings replay every time you scroll back
    }
  });
}, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
seen.forEach((el) => revealObserver.observe(el));

// 6. Seminars & training: show the first few, "More" reveals the rest
(function () {
  const timeline = document.querySelector(".timeline");
  if (!timeline) return;
  const LIMIT = 4;
  const items = [...timeline.querySelectorAll(".timeline-item")];
  if (items.length <= LIMIT) return;

  const hidden = items.slice(LIMIT);
  hidden.forEach((el) => el.classList.add("is-hidden"));

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "more-btn";
  btn.setAttribute("aria-expanded", "false");
  btn.textContent = `More (${hidden.length}) ▾`;
  timeline.after(btn);

  let open = false;
  btn.addEventListener("click", () => {
    open = !open;
    hidden.forEach((el) => el.classList.toggle("is-hidden", !open));
    btn.setAttribute("aria-expanded", String(open));
    btn.textContent = open ? "Show less ▴" : `More (${hidden.length}) ▾`;
    timeline.classList.toggle("expanded", open);
    if (!open) document.getElementById("training").scrollIntoView({ behavior: "smooth" });
  });
})();

// 7. Designs: Canva / Photoshop tabs + a separate Photoshop slider
(function () {
  const tabs = [...document.querySelectorAll(".design-tab")];
  const panels = [...document.querySelectorAll(".design-panel")];
  tabs.forEach((tab) => tab.addEventListener("click", () => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.classList.toggle("active", on);
      t.setAttribute("aria-selected", String(on));
    });
    panels.forEach((p) => { p.hidden = p.id !== tab.dataset.target; });
  }));

  const track = document.getElementById("ps-slides");
  if (!track) return;
  const items = track.querySelectorAll(".slide");
  const dotsBox = document.getElementById("ps-dots");
  const slider = track.parentElement;
  const panel = track.closest(".design-panel");
  let index = 0, timer;

  const counter = document.createElement("div");
  counter.className = "slider-count";
  dotsBox.before(counter);

  items.forEach((_, n) => {
    const dot = document.createElement("button");
    dot.className = "slider-dot";
    dot.type = "button";
    dot.setAttribute("aria-label", `Show Photoshop design ${n + 1}`);
    dot.addEventListener("click", () => { show(n); start(); });
    dotsBox.appendChild(dot);
  });

  function show(n) {
    index = (n + items.length) % items.length;
    track.style.transform = `translateX(-${index * 100}%)`;
    dotsBox.querySelectorAll(".slider-dot").forEach((d, k) => d.classList.toggle("active", k === index));
    counter.textContent = `${index + 1} / ${items.length}`;
  }
  function start() {
    clearInterval(timer);
    timer = setInterval(() => { if (!panel.hidden) show(index + 1); }, 5000);
  }

  document.getElementById("ps-prev").addEventListener("click", () => { show(index - 1); start(); });
  document.getElementById("ps-next").addEventListener("click", () => { show(index + 1); start(); });
  slider.addEventListener("mouseenter", () => clearInterval(timer));
  slider.addEventListener("mouseleave", start);
  slider.tabIndex = 0;
  slider.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") { show(index - 1); start(); }
    if (e.key === "ArrowRight") { show(index + 1); start(); }
  });
  let x0 = null;
  slider.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  slider.addEventListener("touchend", (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 50) { show(index + (dx < 0 ? 1 : -1)); start(); }
    x0 = null;
  });

  // Click to enlarge (uses the same lightbox as the Canva slider)
  items.forEach((slide) => slide.querySelector("img").addEventListener("click", (e) => {
    lightboxImg.src = e.target.src;
    lightboxImg.alt = e.target.alt;
    lightbox.classList.add("open");
    clearInterval(timer);
  }));
  lightbox.addEventListener("click", start);

  show(0);
  start();
})();
