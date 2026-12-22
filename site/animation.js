/*
  A four-scene animation of the current research: entity-based authorship.
    1 Writing together      2 Finding the key entities
    3 Who introduced them   4 How each new one connects to the earlier text
  Every frame is drawn from the scene and its progress (0 to 1) alone, so it can be paused and revisited.
  The story and summaries are made up. Edit the text below; [name:words] marks an entity.
*/
(() => {
  const box = document.getElementById("demo");
  if (!box) return;

  const STORY = [
    ["writer", "[nora:Nora] climbed to [light:the lighthouse] with [key:a brass key]."],
    ["ai", "[stairs:The old stairs] creaked in [wind:the wind]."],
    ["ai", "Then she heard [radio:a radio] playing upstairs."],
    ["ai", "[music:The music] was slow and faint."],
    ["writer", "So she sent for [boy:a boy] from [village:the village]."]
  ];
  const SUMMARIES = [
    "[nora:Nora] takes [key:a key] to [light:the lighthouse], hears [radio:a radio] and sends for [boy:a boy].",
    "At [light:the lighthouse], [nora:Nora] hears [radio:a radio] and calls on [boy:a boy] for help.",
    "In [wind:the wind], [nora:Nora] reaches [light:the lighthouse] with [key:a key] and hears [radio:a radio]."
  ];
  const KEY = { nora: "Nora", light: "the lighthouse", key: "a brass key", radio: "a radio", boy: "a boy" }; // in at least 2 of 3 summaries
  const LINKS = [
    { from: 2, to: 0, entity: "a radio", by: "ai", cue: "“and then”", name: "Narration", family: "contiguity" },
    { from: 4, to: 2, entity: "a boy", by: "writer", cue: "“and as a result”", name: "Result", family: "cause and effect" }
  ];
  const SCENES = [
    { title: "Write together", time: 9, text: "A writer and an AI take turns on a story. The usual measure counts who wrote each sentence." },
    { title: "Find key entities", time: 9, text: "Three summaries of the story are written separately. The people, places and things that at least two of them mention are the key ones." },
    { title: "See who introduced them", time: 10, text: "Each key entity goes to whoever mentioned it first. This can give a different answer from counting sentences. Does it help explain whose story it feels like?" },
    { title: "Trace how they connect", time: 10, text: "A new entity is linked to the earlier sentence it builds on. Do writers and AI make these links in the same way?" }
  ];

  /* ---------- Build ---------- */
  const names = { writer: "Writer", ai: "AI" };
  const mark = (s, wrap) => s.split(/(\[\w+:[^\]]+\])/).map(part => {
    const m = /^\[(\w+):(.+)\]$/.exec(part);
    return m ? `<span class="ent${KEY[m[1]] ? " key" : ""}" data-e="${m[1]}">${wrap(m[2])}</span>` : wrap(part);
  }).join("");
  const words = s => s.replace(/\S+/g, w => `<span class="w">${w}</span>`);
  const count = by => STORY.filter(l => l[0] === by).length;
  const owner = id => STORY.find(l => l[1].includes(`[${id}:`))[0];
  const ids = Object.keys(KEY);
  const shares = { sentences: count("writer") / STORY.length, entities: ids.filter(i => owner(i) === "writer").length / ids.length };
  const bar = (k, label) => `<div class="share"><span>${label}</span><b data-n="${k}"></b><div class="bar"><i data-bar="${k}"></i></div></div>`;

  box.innerHTML = `
    <h3>My current research, animated</h3>
    <div class="film-tabs">${SCENES.map((s, i) => `<button type="button" data-scene="${i}"><span>${s.title}</span><i></i></button>`).join("")}</div>
    <div class="film-text">${SCENES.map(s => `<p>${s.text}</p>`).join("")}</div>
    <div class="film" aria-hidden="true">
      <div class="film-story">${STORY.map(([by, s]) => `<div class="line ${by}"><small>${names[by]}</small><span>${mark(s, words)}</span></div>`).join("")}</div>
      <div class="film-board">
        <div class="board">${["writer", "ai"].map(by => `<div class="tally ${by}"><b>${names[by]}</b><div>${STORY.map((l, i) => l[0] === by ? `<i data-block="${i}"></i>` : "").join("")}</div><span data-count="${by}"></span></div>`).join("")}</div>
        <div class="board">${SUMMARIES.map((s, i) => `<div class="summary"><b>Summary ${i + 1}</b> ${mark(s, x => x)}</div>`).join("")}</div>
        <div class="board">
          <div class="bins">${["writer", "ai"].map(by => `<div class="bin ${by}"><b>Introduced by ${by === "ai" ? "the AI" : "the writer"}</b><div>${ids.filter(i => owner(i) === by).map(i => `<span class="chip-e" data-slot="${i}">${KEY[i]}</span>`).join("")}</div></div>`).join("")}</div>
          ${bar("sentences", "Writer’s share of sentences")}${bar("entities", "Writer’s share of key entities")}
        </div>
        <div class="board">${LINKS.map(l => `<div class="relation ${l.by}"><b>${l.entity}</b><span>joins with ${l.cue}</span><strong>${l.name}</strong><small>${l.family}</small></div>`).join("")}<p>Other new entities may join by resemblance, such as a parallel or a contrast.</p></div>
      </div>
      <svg class="film-arcs"><defs><marker id="film-tip" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 8 4 0 8z" fill="#1c2430"/></marker></defs>${LINKS.map(() => `<path pathLength="1" />`).join("")}</svg>
      ${ids.map(i => `<span class="chip-e flying ${owner(i)}" data-fly="${i}">${KEY[i]}</span>`).join("")}
    </div>
    <div class="film-foot"><button type="button" class="film-play"></button><span>Made-up example</span></div>`;

  const $$ = s => [...box.querySelectorAll(s)];
  const film = box.querySelector(".film"), lines = $$(".film-story .line"), boards = $$(".board"), texts = $$(".film-text p");
  const tabs = $$("[data-scene]"), play = box.querySelector(".film-play"), arcs = $$(".film-arcs > path");
  const storyWords = lines.map(l => [...l.querySelectorAll(".w")]);
  const storyEnt = Object.fromEntries($$(".film-story .ent").map(n => [n.dataset.e, n]));
  const summaries = $$(".summary"), slots = $$("[data-slot]"), flying = $$("[data-fly]"), relations = $$(".relation"), other = box.querySelector(".board > p");

  /* ---------- Draw one frame ---------- */
  const clamp = v => Math.max(0, Math.min(1, v));
  const part = (p, from, to) => clamp((p - from) / (to - from));
  const ease = v => v < .5 ? 4 * v ** 3 : 1 - (2 - 2 * v) ** 3 / 2;
  const fade = (node, v) => { node.style.opacity = v; };
  const total = storyWords.reduce((n, w) => n + w.length, 0);
  let where = {}; // positions inside the film, measured again when its size changes

  function measure() {
    const home = film.getBoundingClientRect(), rect = n => { const r = n.getBoundingClientRect(); return { x: r.left - home.left, y: r.top - home.top, w: r.width, h: r.height }; };
    where = { ent: Object.fromEntries(ids.map(i => [i, rect(storyEnt[i])])), slot: Object.fromEntries(slots.map(s => [s.dataset.slot, rect(s)])), line: lines.map(rect) };
    arcs.forEach((a, i) => {
      const from = where.line[LINKS[i].from], to = where.line[LINKS[i].to], x = from.x + from.w, gap = i ? -9 : 9;
      const y1 = from.y + from.h / 2 + (i ? 0 : gap), y2 = to.y + to.h / 2 - (i ? gap : 0), out = x + 30;
      a.setAttribute("d", `M${x + 2} ${y1}C${out} ${y1} ${out} ${y2} ${x + 5} ${y2}`);
    });
  }

  function draw(scene, p) {
    texts.forEach((n, i) => { n.style.visibility = i === scene ? "visible" : "hidden"; });
    boards.forEach((n, i) => { fade(n, i === scene ? part(p, 0, .06) : 0); });
    tabs.forEach((n, i) => {
      n.setAttribute("aria-pressed", i === scene);
      n.lastElementChild.style.transform = `scaleX(${i < scene ? 1 : i === scene ? p : 0})`;
    });

    // Story: typed in scene 1, complete afterwards
    const typed = scene ? total : part(p, .04, .82) * total;
    let n = 0;
    storyWords.forEach((list, i) => {
      const first = n;
      list.forEach(w => fade(w, clamp(typed - n++)));
      fade(lines[i], typed > first ? 1 : .18);
      lines[i].classList.toggle("done", typed >= n);
      lines[i].classList.remove("aside", "focus");
    });
    if (!scene) for (const by of ["writer", "ai"]) {
      const done = STORY.filter((l, i) => l[0] === by && lines[i].classList.contains("done")).length;
      box.querySelector(`[data-count="${by}"]`).textContent = `${done} ${done === 1 ? "sentence" : "sentences"}`;
      STORY.forEach((l, i) => { if (l[0] === by) box.querySelector(`[data-block="${i}"]`).classList.toggle("on", lines[i].classList.contains("done")); });
    }

    // Entities: candidates underlined, then only the key ones light up
    const lit = scene === 1 ? part(p, .62, .72) : scene ? 1 : 0;
    for (const [id, node] of Object.entries(storyEnt)) {
      node.classList.toggle("maybe", scene === 1 && p > .05 && (lit < .5 || !!KEY[id]));
      node.classList.toggle("lit", !!KEY[id] && lit >= .5);
    }
    if (scene === 1) summaries.forEach((s, i) => {
      const v = ease(part(p, .06 + i * .15, .16 + i * .15));
      fade(s, v); s.style.transform = `translateY(${(1 - v) * 14}px)`;
      s.querySelectorAll(".ent").forEach(e => e.classList.toggle("lit", p > .2 + i * .15 && (!!KEY[e.dataset.e] || p < .62)));
    });

    // Attribution: entities travel from their first mention to whoever wrote it
    flying.forEach((f, i) => {
      const id = f.dataset.fly, v = scene === 2 ? part(p, .1 + i * .09, .24 + i * .09) : 0, a = where.ent[id], b = where.slot[id], e = ease(v);
      const on = v > 0 && v < 1;
      f.style.visibility = on ? "visible" : "hidden";
      if (on) f.style.transform = `translate(${a.x + (b.x - a.x) * e}px, ${a.y + (b.y - a.y) * e - Math.sin(Math.PI * e) * 26}px)`;
      fade(slots.find(s => s.dataset.slot === id), scene === 2 && v === 1 ? 1 : 0);
    });
    if (scene === 2) ["sentences", "entities"].forEach((k, i) => {
      const v = ease(part(p, .6 + i * .1, .72 + i * .1)) * shares[k];
      box.querySelector(`[data-bar="${k}"]`).style.width = `${v * 100}%`;
      box.querySelector(`[data-n="${k}"]`).textContent = `${Math.round(v * 100)}%`;
    });

    // Coherence: a line back from each new entity's sentence
    arcs.forEach((a, i) => {
      const from = .1 + i * .38, v = scene === 3 ? ease(part(p, from, from + .16)) : 0;
      a.style.strokeDashoffset = 1 - v; a.style.visibility = v > .02 ? "visible" : "hidden";
      a.setAttribute("marker-end", v > .97 ? "url(#film-tip)" : "none");
      fade(relations[i], scene === 3 ? part(p, from + .12, from + .2) : 0);
    });
    if (scene === 3) {
      const active = p < .08 ? null : p < .46 ? LINKS[0] : p < .84 ? LINKS[1] : null;
      lines.forEach((l, i) => { if (active) l.classList.add(i === active.from || i === active.to ? "focus" : "aside"); });
      fade(other, part(p, .84, .9));
    }
  }

  /* ---------- Play ---------- */
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let scene = 0, p = calm ? 1 : 0, playing = !calm, visible = false, frame = 0, last = 0;
  const paint = () => { if (where.line) draw(scene, p); };
  function tick(now) {
    frame = 0;
    p += Math.min(.1, (now - (last || now)) / 1000) / SCENES[scene].time; last = now;
    if (p >= 1) { scene = (scene + 1) % SCENES.length; p = 0; }
    paint(); run();
  }
  function run() {
    if (playing && visible && !box.hidden) { if (!frame) frame = requestAnimationFrame(tick); }
    else { cancelAnimationFrame(frame); frame = 0; last = 0; }
  }
  function setPlaying(on) {
    playing = on;
    play.textContent = on ? "Pause" : "Play";
    play.setAttribute("aria-label", on ? "Pause the animation" : "Play the animation");
    run();
  }
  play.onclick = () => { if (!playing && p >= 1) { p = 0; } setPlaying(!playing); };
  tabs.forEach((t, i) => { t.onclick = () => { scene = i; p = playing ? 0 : 1; last = 0; paint(); }; }); // paused: show the finished scene
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); }, { threshold: .3 }).observe(film);
  new ResizeObserver(() => { if (film.clientWidth) { measure(); paint(); } }).observe(film);
  document.fonts?.ready.then(() => { if (film.clientWidth) { measure(); paint(); } });
  setPlaying(playing);
  box.film = { seek(s, at) { setPlaying(false); scene = s; p = at; measure(); paint(); } }; // for checking single frames
})();
