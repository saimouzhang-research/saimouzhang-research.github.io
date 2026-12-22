/* Interactive globe: drag to turn it in any direction, pinch or +/- to zoom. Its places come from content.json. */
(() => {
  const root = document.getElementById("globe");
  const canvas = document.getElementById("globe-canvas");
  const surface = document.getElementById("globe-surface"); // round, takes the touches
  const panel = document.getElementById("globe-panel");
  const spinButton = document.getElementById("globe-spin");
  if (!root || !window.d3 || !window.topojson) return;

  const ctx = canvas.getContext("2d");
  let views = { mentors: { places: [], routes: [] }, path: { places: [], routes: [] } };
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const MIN_ZOOM = 1, MAX_ZOOM = 24, RAD = Math.PI / 180;
  const COLORS = {
    seaLight: "#fdf3df", sea: "#f3dfbb", grid: "rgba(140,104,56,.17)",
    land: "#b18e5d", border: "rgba(255,247,230,.6)", pin: "#2563eb", ink: "#1c2430"
  };

  const projection = d3.geoOrthographic().clipAngle(90).precision(0.4);
  const path = d3.geoPath(projection, ctx);
  const graticule = d3.geoGraticule10();
  let maps = {};               // { low, high }: land and borders at two levels of detail
  let size = 0, zoom = 1;
  let rotation = [68, -42, 0]; // opens on the Atlantic, so both sides are visible
  let view = "mentors", selected = null, spinning = !calm;
  let drift = null, flight = null, moving = false, frame = 0, last = 0, settle = 0;

  /* ---------- Rotation with quaternions, so no direction ever locks up ---------- */
  const toCartesian = ([lon, lat]) => {
    const l = lon * RAD, p = lat * RAD;
    return [Math.cos(p) * Math.cos(l), Math.cos(p) * Math.sin(l), Math.sin(p)];
  };
  const toQuaternion = ([l, p, g]) => {
    l *= RAD / 2; p *= RAD / 2; g *= RAD / 2;
    const sl = Math.sin(l), cl = Math.cos(l), sp = Math.sin(p), cp = Math.cos(p), sg = Math.sin(g), cg = Math.cos(g);
    return [cl * cp * cg + sl * sp * sg, sl * cp * cg - cl * sp * sg, cl * sp * cg + sl * cp * sg, cl * cp * sg - sl * sp * cg];
  };
  const toAngles = ([a, b, c, d]) => [
    Math.atan2(2 * (a * b + c * d), 1 - 2 * (b * b + c * c)) / RAD,
    Math.asin(Math.max(-1, Math.min(1, 2 * (a * c - d * b)))) / RAD,
    Math.atan2(2 * (a * d + b * c), 1 - 2 * (c * c + d * d)) / RAD
  ];
  const multiply = ([a1, b1, c1, d1], [a2, b2, c2, d2]) => [
    a1 * a2 - b1 * b2 - c1 * c2 - d1 * d2, a1 * b2 + b1 * a2 + c1 * d2 - d1 * c2,
    a1 * c2 - b1 * d2 + c1 * a2 + d1 * b2, a1 * d2 + b1 * c2 - c1 * b2 + d1 * a2
  ];
  const between = (v, w) => {  // the turn that carries point v to point w
    const x = [v[1] * w[2] - v[2] * w[1], v[2] * w[0] - v[0] * w[2], v[0] * w[1] - v[1] * w[0]];
    const length = Math.hypot(...x);
    if (!length) return [1, 0, 0, 0];
    const t = Math.acos(Math.max(-1, Math.min(1, v[0] * w[0] + v[1] * w[1] + v[2] * w[2]))) / 2, s = Math.sin(t) / length;
    return [Math.cos(t), x[2] * s, -x[1] * s, x[0] * s];
  };
  const slerp = (a, b) => {
    let dot = a.reduce((sum, v, i) => sum + v * b[i], 0);
    if (dot < 0) { b = b.map(v => -v); dot = -dot; }
    const angle = Math.acos(Math.min(1, dot)), s = Math.sin(angle);
    return t => s < 1e-6 ? b : a.map((v, i) => (Math.sin((1 - t) * angle) * v + Math.sin(t * angle) * b[i]) / s);
  };

  const radius = () => (size / 2 - 8) * zoom;
  function turn(dx, dy) {      // roll the globe under the pointer by dx, dy pixels
    const r = radius(), length = Math.hypot(dx, dy), limit = r * 0.9;
    if (!length) return;
    const k = length > limit ? limit / length : 1, c = size / 2;
    projection.rotate(rotation);
    const from = toCartesian(projection.invert([c, c]));
    const to = toCartesian(projection.invert([c + dx * k, c + dy * k]));
    rotation = toAngles(multiply(toQuaternion(rotation), between(from, to)));
  }

  /* ---------- Drawing ---------- */
  const facing = p => d3.geoDistance([p.lon, p.lat], projection.invert([size / 2, size / 2])) < 1.5;

  function drawLabel(p, boxes) {  // left out where it would cover another label
    const on = p === selected, [x, y] = p.at;
    ctx.font = '600 13px -apple-system, "Segoe UI", Inter, Helvetica, Arial, sans-serif';
    const w = ctx.measureText(p.label).width + 14;
    let left = p.side === "left" ? x - 12 - w : x + 12;
    if (left < 2) left = x + 12;
    if (left + w > size - 2) left = x - 12 - w;
    if (boxes.some(b => left < b[0] + b[2] && b[0] < left + w && y - 12 < b[1] + b[3] && b[1] < y + 12)) return;
    ctx.beginPath(); ctx.roundRect(left, y - 12, w, 24, 7);
    ctx.fillStyle = on ? COLORS.pin : "rgba(255,255,255,.93)"; ctx.fill();
    ctx.fillStyle = on ? "#fff" : COLORS.ink;
    ctx.textBaseline = "middle"; ctx.fillText(p.label, left + 7, y + 1);
    boxes.push(p.box = [left, y - 12, w, 24]);
  }

  function draw() {
    if (!size) return;           // not laid out yet
    const c = size / 2, r = radius();
    projection.scale(r).translate([c, c]).rotate(rotation).clipExtent([[-2, -2], [size + 2, size + 2]]);
    ctx.clearRect(0, 0, size, size);
    ctx.save(); ctx.beginPath(); ctx.arc(c, c, c, 0, 7); ctx.clip(); // stays round when zoomed in

    const sea = ctx.createRadialGradient(c - r * .35, c - r * .4, r * .1, c, c, r);
    sea.addColorStop(0, COLORS.seaLight); sea.addColorStop(1, COLORS.sea);
    ctx.beginPath(); ctx.arc(c, c, r, 0, 7); ctx.fillStyle = sea; ctx.fill();

    ctx.beginPath(); path(graticule); ctx.strokeStyle = COLORS.grid; ctx.lineWidth = 1; ctx.stroke();
    const map = (moving && zoom < 2.5 && maps.low) || maps.high || maps.low;
    if (map) {
      ctx.beginPath(); path(map.land); ctx.fillStyle = COLORS.land; ctx.fill();
      ctx.beginPath(); path(map.borders); ctx.strokeStyle = COLORS.border; ctx.lineWidth = .8; ctx.stroke();
    }

    const shade = ctx.createRadialGradient(c - r * .35, c - r * .4, r * .35, c, c, r);
    shade.addColorStop(0, "rgba(82,54,20,0)"); shade.addColorStop(1, "rgba(82,54,20,.3)");
    ctx.beginPath(); ctx.arc(c, c, r, 0, 7); ctx.fillStyle = shade; ctx.fill();

    const { places, routes } = views[view];
    ctx.strokeStyle = COLORS.pin; ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
    for (const [a, b] of routes) {
      const from = places[a], to = places[b];
      ctx.beginPath(); path({ type: "LineString", coordinates: [[from.lon, from.lat], [to.lon, to.lat]] }); ctx.stroke();
    }
    ctx.restore();

    for (const p of places) {
      p.box = p.at = null;
      if (!facing(p)) continue;
      const [x, y] = projection([p.lon, p.lat]) || [];
      if (!(Math.hypot(x - c, y - c) < c - 4)) continue;
      p.at = [x, y];
      const on = p === selected;
      ctx.beginPath(); ctx.arc(x, y, on ? 13 : 10, 0, 7); ctx.fillStyle = "rgba(37,99,235,.22)"; ctx.fill();
      ctx.beginPath(); ctx.arc(x, y, on ? 7 : 5.5, 0, 7); ctx.fillStyle = COLORS.pin; ctx.fill();
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke();
    }
    const boxes = [];            // the chosen place gets its label first
    places.filter(p => p.at).sort((a, b) => (b === selected) - (a === selected)).forEach(p => drawLabel(p, boxes));
  }

  /* ---------- Animation: frames run only while something moves ---------- */
  function tick(now) {
    frame = 0;
    const dt = Math.min(50, now - (last || now)); last = now;
    if (flight) {
      const t = Math.min(1, (now - flight.start) / flight.time), e = t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
      rotation = toAngles(flight.turn(e)); zoom = flight.zoom(e);
      if (t === 1) flight = null;
    } else if (drift) {
      turn(drift[0] * dt, drift[1] * dt);
      const slow = Math.exp(-dt / 320); drift = [drift[0] * slow, drift[1] * slow];
      if (Math.hypot(...drift) < .01) drift = null;
    } else if (spinning && !pointers.size) {
      rotation = [rotation[0] + dt * .006, rotation[1], rotation[2]];
    }
    moving = !!(flight || drift || pointers.size || spinning);
    draw();
    if (flight || drift || (spinning && onScreen && !pointers.size)) request(); else { last = 0; rest(); }
  }
  function request() { if (!frame) frame = requestAnimationFrame(tick); }
  function rest() {            // redraw with full detail once it stops
    clearTimeout(settle);
    settle = setTimeout(() => { if (!frame && !pointers.size) { moving = false; draw(); } }, 120);
  }
  function setSpin(on) {
    spinning = on;
    spinButton.textContent = on ? "Pause" : "Spin";
    spinButton.setAttribute("aria-label", on ? "Pause the spinning globe" : "Spin the globe");
    request();
  }
  function flyTo(target, toZoom) {
    drift = null; setSpin(false);
    const from = zoom, dip = Math.min(from, toZoom, 1.4);
    const zoomAt = t => { // ease out to see the way, then in again
      const straight = Math.exp(Math.log(from) * (1 - t) + Math.log(toZoom) * t);
      return Math.max(MIN_ZOOM, straight * Math.pow(dip / Math.max(from, toZoom), .5 * Math.sin(Math.PI * t)));
    };
    const turnAt = slerp(toQuaternion(rotation), toQuaternion(target));
    if (calm) { rotation = target; zoom = toZoom; flight = null; }
    else flight = { start: performance.now(), time: 1300, turn: turnAt, zoom: zoomAt };
    request();
  }
  function zoomBy(k) {
    flight = null; setSpin(false);
    zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom * k)); request();
  }

  /* ---------- Details beside the globe ---------- */
  const el = (tag, props = {}, ...children) => { const n = Object.assign(document.createElement(tag), props); n.append(...children); return n; };
  const link = (text, href) => el("a", { className: "globe-link", href, target: "_blank", rel: "noopener", textContent: text });

  function showPanel() {
    panel.replaceChildren();
    if (!selected) {
      const list = el("div", { className: "place-list" });
      for (const p of views[view].places) {
        const b = el("button", { type: "button", className: "place-button" },
          el("strong", { textContent: view === "mentors" ? p.people.map(x => x.name).join(", ") : p.uni || p.title }),
          el("span", { textContent: view === "mentors" ? p.uni : p.people[0].name }));
        b.onclick = () => select(p, true);
        list.append(b);
      }
      panel.append(list);
      return;
    }
    const p = selected;
    const back = el("button", { type: "button", className: "place-back", textContent: "← All places" });
    back.onclick = () => { reset(); panel.querySelector("button").focus({ preventScroll: true }); };
    panel.append(back, el("h3", { textContent: p.title }));
    for (const x of p.people) {
      panel.append(el("div", { className: "mentor-detail-entry" },
        el("strong", {}, x.url ? link(x.name, x.url) : x.name), el("p", { textContent: x.text })));
    }
    const facts = el("div", { className: "place-facts" });
    if (p.uni) facts.append(el("p", {}, link(p.uni, p.uniUrl)));
    if (p.dept) facts.append(el("p", {}, link(p.dept, p.deptUrl)));
    if (p.building) facts.append(el("p", { textContent: p.building }));
    facts.append(el("p", {}, link(p.building ? "Building on map" : "City on map", "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(p.map))));
    panel.append(facts);
  }
  function select(p, focus) {
    selected = p; showPanel(); flyTo([-p.lon, -p.lat, 0], 7);
    if (focus) panel.querySelector(".place-back").focus({ preventScroll: true });
  }
  function reset() {
    selected = null; showPanel();
    flyTo(view === "mentors" ? [68, -42, 0] : [62, -42, 0], 1);
  }

  /* ---------- Pointer, touch, wheel and keyboard ---------- */
  const pointers = new Map();
  let travelled = 0, pinch = 0;
  const local = e => { const b = canvas.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  const hit = ([x, y]) => views[view].places.filter(p => p.at)
    .map(p => ({ p, d: p.box && x >= p.box[0] && x <= p.box[0] + p.box[2] && y >= p.box[1] && y <= p.box[1] + p.box[3] ? 0 : Math.hypot(x - p.at[0], y - p.at[1]) }))
    .filter(h => h.d < 18).sort((a, b) => a.d - b.d)[0]?.p;

  surface.addEventListener("pointerdown", e => {
    if (e.button) return;
    surface.setPointerCapture(e.pointerId);
    if (!pointers.size) travelled = 0;
    pointers.set(e.pointerId, { at: local(e), time: e.timeStamp });
    flight = drift = null; pinch = 0;
  });
  surface.addEventListener("pointermove", e => {
    const at = local(e), p = pointers.get(e.pointerId);
    if (!p) { surface.style.cursor = hit(at) ? "pointer" : "grab"; return; }
    const dx = at[0] - p.at[0], dy = at[1] - p.at[1], dt = Math.max(1, e.timeStamp - p.time);
    travelled += Math.hypot(dx, dy);
    p.at = at; p.time = e.timeStamp;
    if (travelled < 4) return;
    if (spinning) setSpin(false);
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()], gap = Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]);
      if (pinch) zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom * gap / pinch));
      pinch = gap; turn(dx / 2, dy / 2);
    } else {
      surface.style.cursor = "grabbing";
      turn(dx, dy); p.speed = [dx / dt, dy / dt];
    }
    request();
  });
  const release = e => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    pointers.delete(e.pointerId); pinch = 0; surface.style.cursor = "grab";
    if (e.type === "pointerup" && travelled < 4) { const place = hit(p.at); if (place) return select(place); }
    else if (!calm && !pointers.size && p.speed && e.timeStamp - p.time < 60) drift = p.speed.map(v => Math.max(-2, Math.min(2, v)));
    request();
  };
  surface.addEventListener("pointerup", release);
  surface.addEventListener("pointercancel", release);
  surface.addEventListener("wheel", e => { // plain scrolling still moves the page
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault(); zoomBy(Math.exp(-e.deltaY * .01));
  }, { passive: false });
  surface.addEventListener("dblclick", () => zoomBy(1.8));
  surface.addEventListener("keydown", e => {
    const step = { ArrowLeft: [30, 0], ArrowRight: [-30, 0], ArrowUp: [0, 30], ArrowDown: [0, -30] }[e.key];
    if (step) { flight = drift = null; setSpin(false); turn(...step); }
    else if (e.key === "+" || e.key === "=") zoomBy(1.4);
    else if (e.key === "-") zoomBy(1 / 1.4);
    else return;
    e.preventDefault();
  });

  document.getElementById("globe-in").onclick = () => zoomBy(1.6);
  document.getElementById("globe-out").onclick = () => zoomBy(1 / 1.6);
  document.getElementById("globe-reset").onclick = reset;
  spinButton.onclick = () => setSpin(!spinning);
  const tabs = root.querySelectorAll("[data-view]");
  function setView(name) {
    view = name;
    tabs.forEach(t => t.setAttribute("aria-pressed", t.dataset.view === name));
  }
  tabs.forEach(tab => { tab.onclick = () => { setView(tab.dataset.view); reset(); }; });

  window.setGlobeViews = next => {
    const at = views[view].places.indexOf(selected);
    views = next;
    selected = views[view].places[at] || null;
    root.classList.add("ready");
    showPanel(); request();
  };
  window.showOnGlobe = (name, index) => {
    const place = views[name].places.find(p => p.index === index);
    if (!place) return;
    setView(name); select(place);
    root.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "center" });
  };

  /* ---------- Start ---------- */
  let onScreen = true;
  new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; if (onScreen) request(); }).observe(canvas);
  new ResizeObserver(() => {
    const ratio = Math.min(2, devicePixelRatio || 1);
    size = canvas.clientWidth;
    canvas.width = canvas.height = Math.round(size * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    draw(); request();
  }).observe(canvas);

  const load = file => fetch(file).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(world => ({
    land: topojson.merge(world, world.objects.countries.geometries),
    borders: topojson.mesh(world, world.objects.countries, (a, b) => a !== b)
  }));
  setSpin(spinning);
  load("globe/data/countries-110m.json").then(m => { maps.low = m; request(); })
    .then(() => load("globe/data/countries-50m.json")).then(m => { maps.high = m; request(); })
    .catch(error => console.warn("Globe map data did not load", error));
})();
