// DOM effects that sit outside React's tree: scroll reveals, count-up stats, timeline fill.
// Each init returns a cleanup so StrictMode's double mount doesn't stack listeners.

type Cleanup = () => void;

const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const fa = (n: number) => Math.round(n).toLocaleString("fa-IR");

// Note: don't hide revealed elements with clip-path; Chrome then never reports them as intersecting.
export function initReveal(): Cleanup {
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add("seen");
    io.unobserve(e.target);
  }), { threshold: 0.15 });
  document.querySelectorAll("[data-reveal]").forEach((el) => io.observe(el));
  return () => io.disconnect();
}

export function initTimeline(): Cleanup {
  const tl = document.querySelector<HTMLElement>(".tl");
  if (!tl) return () => {};
  const items = Array.from(tl.querySelectorAll<HTMLElement>(":scope > li"));
  const fill = () => {
    const r = tl.getBoundingClientRect();
    const line = window.innerHeight * 0.6;
    tl.style.setProperty("--p", Math.min(1, Math.max(0, (line - r.top) / r.height)).toFixed(3));
    items.forEach((li) => li.classList.toggle("lit", li.getBoundingClientRect().top < line));
  };
  addEventListener("scroll", fill, { passive: true });
  fill();
  return () => removeEventListener("scroll", fill);
}
