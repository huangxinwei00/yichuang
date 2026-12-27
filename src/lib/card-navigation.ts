const root = document.documentElement.dataset.root!;
const key = "gx:cards:" + root;
export function handoff(value: object) {
  try {
    sessionStorage.setItem(
      key,
      JSON.stringify({ ...value, expires: Date.now() + 60000 }),
    );
  } catch {}
}
export function receive() {
  try {
    const data = sessionStorage.getItem(key);
    sessionStorage.removeItem(key);
    if (data) {
      const state = JSON.parse(data);
      if (state.expires > Date.now() && state.expires <= Date.now() + 60000)
        return state;
    }
  } catch {}
}
export function originLinks() {
  const entry = document.querySelector<HTMLAnchorElement>("[data-to-cards]");
  if (!entry) return;
  const input = (id: string) =>
    document.getElementById(id) as HTMLInputElement | null;
  const reader = document.getElementById("reader");
  const catalog = document.getElementById("catalog");
  const id = Number(reader?.dataset.id || 0);
  entry.addEventListener("click", (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0)
      return;
    handoff({
      to: "cards",
      id,
      depth: reader?.dataset.depth,
      mode: input("mode")?.value,
      layout: catalog?.dataset.layout,
      filter: input("filter")?.value,
      angle: input("angle")?.value,
      zoom: input("zoom")?.value,
      x: catalog?.parentElement?.scrollLeft,
      y: catalog?.parentElement?.scrollTop,
      scroll: scrollY,
    });
  });
  const s = receive();
  if (!s || s.to !== "return" || id !== s.id) return;
  const restore = (key: string, v: unknown) => {
    const el = input(key);
    if (el && typeof v === "string") {
      el.value = v;
      el.dispatchEvent(new Event("input"));
    }
  };
  if (reader) {
    restore("mode", s.mode);
    Array.from(reader.querySelectorAll<HTMLElement>("button[data-depth]"))
      .find((x) => x.dataset.depth === s.depth)
      ?.click();
  } else {
    Array.from(document.querySelectorAll<HTMLElement>("[data-view]"))
      .find((x) => x.dataset.view === s.layout)
      ?.click();
    restore("angle", s.angle);
    restore("zoom", s.zoom);
    if (s.filter) restore("filter", s.filter);
  }
  requestAnimationFrame(() => {
    if (catalog) catalog.parentElement?.scrollTo(s.x || 0, s.y || 0);
    window.scrollTo(0, s.scroll || 0);
    entry.focus({ preventScroll: true });
  });
}
