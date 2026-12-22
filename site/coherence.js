/*
  A small Centering theory demo. Each sentence lists its entities in order of
  prominence (subject, object, others). For each neighbouring pair:
    center  = the most prominent entity of the earlier sentence that the later one mentions
    Continue: same center, and it is also the most prominent now      Retain: same center, but not the most prominent
    Smooth shift: new center, and it is the most prominent            Rough shift: new center, and it is not
*/
(() => {
  const box = document.getElementById("coherence");
  if (!box) return;
  const names = { maya: "Maya", system: "the AI system", sentence: "the sentence" };
  const story = [
    { html: "<mark class='maya'>Maya</mark> opened a blank document.", entities: ["maya", "document"] },
    { html: "<mark class='maya'>She</mark> asked <mark class='system'>an AI system</mark> for <mark class='sentence'>a first sentence</mark>.", entities: ["maya", "system", "sentence"] },
    { html: "<mark class='maya'>She</mark> rewrote <mark class='sentence'>the sentence</mark> twice.", entities: ["maya", "sentence"] },
    { html: "<mark class='system'>The system</mark> then suggested an ending to <mark class='maya'>her</mark>.", entities: ["system", "ending", "maya"] },
    { html: "<mark class='system'>It</mark> also flagged a gap in the argument.", entities: ["system", "gap", "argument"] }
  ];
  const meaning = {
    "Continue": c => `${c} stays in focus.`,
    "Retain": c => `Still about ${c}, but something else takes the lead.`,
    "Smooth shift": c => `The focus moves to ${c}.`,
    "Rough shift": c => `The focus jumps to ${c}, which is not in the lead.`,
    "No link": () => "Nothing carries over from the sentence before."
  };
  let order = story.map((_, i) => i), spot = null;

  function transitions() {
    let previous = null;
    return order.slice(1).map((n, i) => {
      const now = story[n].entities, center = story[order[i]].entities.find(e => now.includes(e)) || null;
      let kind = "No link";
      if (center) {
        const same = !previous || previous === center, lead = now[0] === center;
        kind = same ? (lead ? "Continue" : "Retain") : (lead ? "Smooth shift" : "Rough shift");
      }
      previous = center;
      return { kind, center };
    });
  }
  function draw() {
    const links = transitions(), shifts = links.filter(l => !/Continue|Retain/.test(l.kind)).length;
    const list = box.querySelector("ol");
    list.toggleAttribute("data-spot", !!spot);
    list.innerHTML = order.map((n, i) => {
      const link = links[i - 1];
      const upper = t => t[0].toUpperCase() + t.slice(1);
      return `<li>${link ? `<div class="link${/Continue|Retain/.test(link.kind) ? "" : " shift"}"><b>${link.kind}</b><span>${upper(meaning[link.kind](names[link.center] || ""))}</span></div>` : ""}<div class="line">${story[n].html}</div></li>`;
    }).join("");
    list.querySelectorAll("mark").forEach(m => m.classList.toggle("on", m.classList.contains(spot)));
    box.querySelector("[role=status]").textContent = `The focus shifts or breaks ${shifts === 1 ? "once" : `${shifts} times`} in this order.`;
    box.querySelectorAll("[data-entity]").forEach(b => b.setAttribute("aria-pressed", b.dataset.entity === spot));
  }

  box.innerHTML = `
    <h3>Try it: what holds a text together?</h3>
    <p>Centering theory tracks who or what stays in focus from one sentence to the next. Shuffle this short example and watch the focus shift. Pronouns keep their original meaning.</p>
    <div class="controls">
      <button type="button" data-act="shuffle">Shuffle sentences</button>
      <button type="button" data-act="restore">Original order</button>
    </div>
    <ol></ol>
    <p role="status"></p>
    <div class="controls" aria-label="Follow one entity">${Object.entries(names).map(([k, v]) => `<button type="button" class="${k}" data-entity="${k}">Follow ${v}</button>`).join("")}</div>`;
  box.addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.entity) spot = spot === b.dataset.entity ? null : b.dataset.entity;
    if (b.dataset.act === "restore") order = story.map((_, i) => i);
    if (b.dataset.act === "shuffle") {
      const before = order.join();
      do {
        for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
      } while (order.join() === before || order.every((n, i) => n === i));
    }
    draw();
  });
  draw();
})();
