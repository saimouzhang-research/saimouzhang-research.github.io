/* Fills the page from content.json and handles topics, the menu and gentle arrivals. */
(() => {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const written = new Map(); // what each part was last filled with
  let topic = null;

  window.applyContent = content => {
    const parts = renderParts(content);
    const views = globeViews(content);
    for (const [name, html] of Object.entries(parts)) {
      const node = document.querySelector(`[data-part="${name}"]`);
      if (!node || (name === "places" && window.setGlobeViews)) continue; // the globe draws its own list
      const fresh = document.createElement("template");
      fresh.innerHTML = `<!--${name}-->${html}<!--/${name}-->`;
      if (written.get(name) !== html) node.replaceChildren(fresh.content);
      written.set(name, html);
    }
    window.setGlobeViews?.(views);
    const demo = document.getElementById("demo");
    demo.hidden = !content.showDemo;
    window.startTyping();
    markTopic();
  };

  function markTopic() {
    const cards = [...document.querySelectorAll("[data-topics]")];
    if (!cards.some(c => JSON.parse(c.dataset.topics).includes(topic))) topic = null;
    document.body.classList.toggle("filtering", !!topic);
    cards.forEach(c => c.classList.toggle("match", !!topic && JSON.parse(c.dataset.topics).includes(topic)));
    document.querySelectorAll("[data-topic]").forEach(b => b.setAttribute("aria-pressed", b.dataset.topic === topic));
  }

  document.addEventListener("click", e => {
    const tag = e.target.closest("[data-topic]"), place = e.target.closest("[data-place]");
    if (tag) {
      topic = topic === tag.dataset.topic ? null : tag.dataset.topic;
      markTopic();
      if (topic && tag.classList.contains("chip")) document.querySelector("[data-topics].match").scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "center" });
    }
    if (place) window.showOnGlobe?.("path", Number(place.dataset.place));
  });

  // Highlight the section being read in the top menu
  const links = [...document.querySelectorAll(".nav-links a")], sections = links.map(a => document.querySelector(a.hash));
  function markSection() {
    const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
    let current = atEnd ? sections.length - 1 : 0;
    if (!atEnd) sections.forEach((s, i) => { if (s.getBoundingClientRect().top < 140) current = i; });
    links.forEach((a, i) => i === current ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"));
  }
  addEventListener("scroll", markSection, { passive: true });
  markSection();

  // Sections below the first screen ease in as they are reached
  if (!calm && !new URLSearchParams(location.search).has("draft")) {
    const arrive = new IntersectionObserver(entries => entries.forEach(({ isIntersecting, target }) => {
      if (!isIntersecting) return;
      target.classList.add("arrived"); target.classList.remove("arriving"); arrive.unobserve(target);
    }), { rootMargin: "0px 0px -40px" });
    document.querySelectorAll(".section-card").forEach(s => {
      if (s.getBoundingClientRect().top > innerHeight) { s.classList.add("arriving"); arrive.observe(s); }
    });
    addEventListener("beforeprint", () => document.querySelectorAll(".arriving").forEach(s => s.classList.remove("arriving")));
  }

  // The edit page fills this page itself, with the draft
  if (!new URLSearchParams(location.search).has("draft")) {
    fetch("content.json", { cache: "no-cache" }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(applyContent).catch(error => console.warn("content.json did not load", error));
  }
})();
