/* Turns content.json into the page's HTML. Used by the page and by the edit page. */
(root => {
  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const safeUrl = u => /^(https?:\/\/|mailto:|#)/i.test(String(u ?? "").trim()) ? String(u).trim() : "";
  const list = v => Array.isArray(v) ? v : [];
  const image = src => /^(data:image\/|[\w][\w./-]*$)/.test(src || "") ? esc(src) : "";

  // Text may use **bold**, _italic_ and [words](https://address)
  const style = t => esc(t).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/(^|[\s(])_(.+?)_(?=[\s.,;:!?)]|$)/g, "$1<em>$2</em>");
  function text(value) {
    let out = "", last = 0;
    const source = String(value ?? "");
    for (const m of source.matchAll(/\[([^\]]+)\]\(([^)\s]+)\)/g)) {
      const url = safeUrl(m[2]);
      out += style(source.slice(last, m.index));
      const kind = /^https?:\/\/(www\.)?(youtu\.be|youtube\.com)\//i.test(url) ? "youtube-button" : "globe-link";
      out += url ? `<a class="${kind}" href="${esc(url)}" target="_blank" rel="noopener">${style(m[1])}</a>` : style(m[1]);
      last = m.index + m[0].length;
    }
    return out + style(source.slice(last));
  }
  const anchor = (words, url, cls) => safeUrl(url) ? `<a${cls ? ` class="${cls}"` : ""} href="${esc(safeUrl(url))}" target="_blank" rel="noopener">${words}</a>` : words;
  const topicData = t => esc(JSON.stringify(list(t)));
  const tags = t => list(t).length ? `<div class="tags">${list(t).map(x => `<button type="button" class="tag" data-topic="${esc(x)}" aria-pressed="false">${esc(x)}</button>`).join("")}</div>` : "";
  const hasPlace = e => Number.isFinite(parseFloat(e.lat)) && Number.isFinite(parseFloat(e.lon));

  const icons = {
    linkedin: "M6.94 8.5H3.56V20h3.38V8.5zM5.25 3A1.97 1.97 0 1 0 5.3 6.94 1.97 1.97 0 0 0 5.25 3zM20.44 13.03c0-3.45-1.84-5.05-4.3-5.05-1.98 0-2.87 1.09-3.37 1.86V8.5H9.39c.04.89 0 11.5 0 11.5h3.38v-6.42c0-.34.02-.68.13-.93.27-.68.88-1.38 1.9-1.38 1.34 0 1.88 1.02 1.88 2.52V20H20v-6.97z",
    scholar: "M12 3 1 9l11 6 11-6-11-6zm0 14.18-7-3.82V16c0 2.76 3.13 5 7 5s7-2.24 7-5v-2.64l-7 3.82z"
  };
  const icon = (url, name, path) => safeUrl(url) ? `<a class="icon-link" href="${esc(safeUrl(url))}" target="_blank" rel="noopener" aria-label="${name}" title="${name}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg></a>` : "";
  const row = (key, value) => value ? `<div class="sidebar-row"><div class="sidebar-key">${key}</div>${value}</div>` : "";

  function typedLine(c) {
    const words = list(c.typedWords).map(w => String(w).trim()).filter(Boolean);
    if (!words.length) return "";
    const longest = words.reduce((a, b) => b.length > a.length ? b : a);
    const lead = esc(c.typedLead);
    // The full list is for screen readers; the invisible longest phrase keeps the page from jumping
    return `
          <p class="typed" data-typed="${esc(JSON.stringify(words))}"><span class="sr-only">${lead} ${esc(words.join(", "))}.</span><span class="typed-box" aria-hidden="true"><span class="typed-size">${lead} ${esc(longest)}|</span><span>${lead} <span class="typed-now">${esc(words[0])}</span><span class="typed-caret"></span></span></span><button type="button" class="typed-pause" aria-label="Pause the typed words" hidden></button></p>`;
  }

  function renderParts(c) {
    const p = c.profile || {}, name = esc(p.name);
    const used = new Set([...list(c.research), ...list(c.publications)].flatMap(x => list(x.topics)));
    return {
      brand: name,
      profile: `
  <img src="${image(p.photo)}" alt="${name}" class="profile-photo" />
  ${row("Email", p.email && `<div class="sidebar-value"><a class="text-link" href="mailto:${esc(p.email)}">${esc(p.email)}</a></div>`)}
  ${row("Current role", p.role && `<div class="sidebar-value">${esc(p.role)}</div>`)}
  ${row("Links", `<div class="sidebar-links">${icon(p.linkedin, "LinkedIn", icons.linkedin)}${icon(p.scholar, "Google Scholar", icons.scholar)}</div>`)}
`,
      intro: `<h1>${name}</h1>` + typedLine(c) + list(c.intro).map(t => `
          <p class="intro">${text(t)}</p>`).join(""),
      note: text(c.influencesNote),
      places: list(c.influences).map(p => `
                <div class="mentor-detail-entry"><strong>${esc(p.city)}</strong><p>${list(p.people).map(x => anchor(esc(x.name), x.url, "globe-link")).join("; ")} (${esc(p.university)})</p></div>`).join(""),
      topics: list(c.topics).map(t => used.has(t) ? `<button type="button" class="chip" data-topic="${esc(t)}" aria-pressed="false">${esc(t)}</button>` : `<span class="chip">${esc(t)}</span>`).join("\n          "),
      research: list(c.research).map(r => `
            <div class="research-item" data-topics="${topicData(r.topics)}"><h3>${esc(r.title)}</h3><p>${text(r.text)}</p>${tags(r.topics)}</div>`).join(""),
      education: list(c.education).map((e, i) => `
            <div class="trajectory-item">
              ${image(e.logo) ? `<img src="${image(e.logo)}" alt="${esc(e.school)} logo" class="uni-photo" />` : "<span></span>"}
              <div><h3>${anchor(esc(e.school), e.url, "uni-link")}</h3><div class="meta">${[text(e.degree), esc(e.dates)].filter(Boolean).join(" · ")}</div>${hasPlace(e) ? `<button type="button" class="show-place" data-place="${i}">Show on the globe</button>` : ""}</div>
            </div>`).join(""),
      news: list(c.news).map(n => `
            <div class="news-item"><span class="news-year">${esc(n.year)}</span><span class="news-text">${text(n.text)}</span></div>`).join(""),
      publications: list(c.publications).map(b => `
            <div class="pub-item" data-topics="${topicData(b.topics)}">
              <div class="pub-year">${esc(b.year)}</div>
              <div class="pub-main"><div class="pub-title">${anchor(esc(b.title), b.url)}</div><div class="pub-authors">${text(b.authors)}</div><div class="pub-venue">${text(b.venue)}</div>${tags(b.topics)}${safeUrl(b.url) ? `<div class="pub-links">${anchor("Paper", b.url)}</div>` : ""}</div>
            </div>`).join(""),
      contact: `<p>${text(c.contact)}</p><div class="contact-links">${p.email ? `<a class="text-link" href="mailto:${esc(p.email)}">Email</a>` : ""}${anchor("Google Scholar", p.scholar, "text-link")}</div>`,
      footer: `© ${new Date().getFullYear()} ${name}.`
    };
  }

  // The same parts written into the page's source, so it reads well before scripts run
  function fillPage(html, c) {
    for (const [name, value] of Object.entries(renderParts(c))) {
      const open = `<!--${name}-->`, close = `<!--/${name}-->`, from = html.indexOf(open), to = html.indexOf(close);
      if (from < 0 || to < from) throw new Error(`index.html has no place for "${name}"`);
      html = html.slice(0, from + open.length) + value + html.slice(to);
    }
    return html;
  }

  function globeViews(c) {
    const place = (p, more) => ({ lat: parseFloat(p.lat), lon: parseFloat(p.lon), label: p.pin || p.school || p.city || "", side: p.side, title: p.city, building: p.building, map: p.mapSearch || p.building, ...more });
    const start = e => parseInt((String(e.dates).match(/\d{4}/) || [9999])[0], 10);
    const stops = list(c.education).map((e, i) => ({ e, i })).filter(s => hasPlace(s.e)).sort((a, b) => start(a.e) - start(b.e));
    return {
      mentors: { places: list(c.influences).filter(hasPlace).map(p => place(p, {
        uni: p.university,
        people: list(p.people).map(x => ({ name: x.name, url: safeUrl(x.url), text: x.text })) })), routes: [] },
      path: { places: stops.map(({ e, i }) => place(e, { index: i, uni: e.school, uniUrl: safeUrl(e.url), people: [{ name: e.dates, text: e.degree }] })),
        routes: stops.slice(1).map((_, i) => [i, i + 1]) }
    };
  }

  Object.assign(root, { renderParts, fillPage, globeViews });
})(globalThis);
