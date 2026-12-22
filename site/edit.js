/* The edit page: forms for content.json, a live preview, and publishing to GitHub. */
(() => {
  const OWNER = "saimouzhang-research", REPO = "saimouzhang-research.github.io", BRANCH = "main";
  const API = `https://api.github.com/repos/${OWNER}/${REPO}`;
  const DRAFT = "page-draft", KEY = "page-key";
  const $ = id => document.getElementById(id);

  /* ---------- What can be edited ---------- */
  const t = (key, label, more) => ({ key, label, type: "text", ...more });
  const long = (key, label, more) => ({ key, label, type: "long", ...more });
  const topics = { key: "topics", label: "Topics", type: "words", note: "Separate with commas. Use the same words as in Topics to connect them." };
  const position = [
    t("city", "City shown"), t("pin", "Short label on the globe"),
    { key: "side", label: "Label sits", type: "choice", options: [["right", "Right of the pin"], ["left", "Left of the pin"]] },
    { key: "lat", label: "Latitude", type: "number", min: -90, max: 90, note: "In Google Maps, right-click the building and click the two numbers to copy them. The first is the latitude." },
    { key: "lon", label: "Longitude", type: "number", min: -180, max: 180 }
  ];
  const SECTIONS = [
    { title: "Name, photo and contact details", key: "profile", fields: [t("name", "Name"), { key: "photo", label: "Photo", type: "image" }, t("email", "Email"), t("role", "Current role"), t("linkedin", "LinkedIn address", { url: true }), t("scholar", "Google Scholar address", { url: true })] },
    { title: "Typed words under your name", before: [t("typedLead", "Words that stay")], list: "typedWords", one: "phrase", plain: true, short: true },
    { title: "Introduction", list: "intro", one: "paragraph", plain: true },
    { title: "Key influences (globe)", before: [long("influencesNote", "Line above the globe")], list: "influences", one: "place", name: p => (p.people || []).map(x => x.name).join(", ") || p.city,
      fields: [{ key: "people", label: "People", type: "list", one: "person", name: p => p.name, fields: [t("name", "Name"), t("url", "Their university or personal page", { url: true }), long("text", "How they shaped your thinking")] },
        t("university", "University"), ...position] },
    { title: "Topics", list: "topics", one: "topic", plain: true, short: true },
    { title: "Research", list: "research", one: "research area", name: r => r.title, fields: [t("title", "Title"), long("text", "Text"), topics], after: [{ key: "showDemo", label: "Show the “Who wrote this story?” demo", type: "check" }] },
    { title: "Education", list: "education", one: "school", name: e => e.school, fields: [t("school", "School"), t("url", "School page", { url: true }), t("degree", "Degree or role"), t("dates", "Dates"), { key: "logo", label: "Logo", type: "image" }, ...position, t("building", "Building"), t("mapSearch", "Address for the map link")] },
    { title: "News", list: "news", one: "news item", name: n => n.text, fields: [t("year", "Year"), long("text", "Text")] },
    { title: "Publications", list: "publications", one: "publication", name: p => p.title, fields: [t("title", "Title"), t("url", "Link to the paper", { url: true }), long("authors", "Authors", { note: "Put your own name between ** and ** to make it bold." }), t("venue", "Journal or book"), t("year", "Year"), topics] },
    { title: "Contact", before: [long("contact", "Text")] }
  ];

  let live = "", content = null, publishing = false;
  const text = () => JSON.stringify(content, null, 2) + "\n";
  const store = (area, key, value) => { try { value == null ? area.removeItem(key) : area.setItem(key, value); return true; } catch { return false; } };
  const read = (area, key) => { try { return area.getItem(key); } catch { return null; } };
  const status = message => { $("status").textContent = message; };

  /* ---------- Forms ---------- */
  let ids = 0;
  const el = (tag, props = {}, ...children) => { const n = Object.assign(document.createElement(tag), props); n.append(...children); return n; };

  function field(object, f) {
    const id = `f${++ids}`, box = el("div");
    const save = value => { object[f.key] = value; changed(); };
    if (f.type === "list") { box.append(el("label", { textContent: f.label })); listEditor(box, object, { ...f, list: f.key }); return box; }
    if (f.type === "check") {
      const input = el("input", { type: "checkbox", id, checked: !!object[f.key] });
      input.onchange = () => save(input.checked);
      box.append(el("label", { className: "check" }, input, f.label));
      return box;
    }
    box.append(el("label", { htmlFor: id, textContent: f.label }));
    if (f.type === "image") {
      const thumb = el("img", { className: "thumb", alt: "", src: object[f.key] || "" });
      thumb.hidden = !object[f.key];
      const input = el("input", { type: "file", id, accept: "image/*" });
      input.onchange = async () => {
        if (!input.files[0]) return;
        try { const data = await shrink(input.files[0]); save(data); thumb.src = data; thumb.hidden = false; }
        catch { status("That image could not be opened. Try a JPG or PNG file."); }
      };
      box.append(thumb, input);
      return box;
    }
    let input;
    if (f.type === "long") input = el("textarea", { id });
    else if (f.type === "choice") input = el("select", { id }, ...f.options.map(([value, label]) => el("option", { value, textContent: label })));
    else input = el("input", { id, type: f.type === "number" ? "number" : f.url ? "url" : "text" });
    if (f.type === "number") Object.assign(input, { step: "any", min: f.min, max: f.max });
    input.value = f.type === "words" ? (object[f.key] || []).join(", ") : object[f.key] ?? (f.type === "choice" ? f.options[0][0] : "");
    input.oninput = () => save(f.type === "words" ? input.value.split(",").map(x => x.trim()).filter(Boolean)
      : f.type === "number" ? (input.value === "" ? "" : Number(input.value)) : input.value);
    if (f.url) input.onblur = () => { if (input.value && !/^https?:\/\//i.test(input.value)) { input.value = "https://" + input.value.trim(); save(input.value); } };
    box.append(input);
    if (f.note) box.append(el("p", { className: "note", textContent: f.note }));
    return box;
  }

  function listEditor(parent, object, spec) {
    const holder = el("div"), items = object[spec.list] ||= [];
    const build = openAt => {
      holder.replaceChildren(...items.map((item, i) => {
        const label = () => {
          const words = String((spec.plain ? items[i] : spec.name(item)) || `New ${spec.one}`);
          return words.length > 70 ? words.slice(0, 68).trimEnd() + "…" : words;
        };
        const title = el("summary", { textContent: label() });
        const body = el("details", { className: "item", open: i === openAt }, title);
        if (spec.plain) body.append(field(items, spec.short ? t(i, "Text") : long(i, "Text")));
        else spec.fields.forEach(f => body.append(field(item, f)));
        body.addEventListener("input", () => { title.textContent = label(); });
        const move = (to, words) => {
          const b = el("button", { type: "button", textContent: words, disabled: to < 0 || to >= items.length });
          b.onclick = () => { items.splice(to, 0, items.splice(i, 1)[0]); build(to); changed(); };
          return b;
        };
        const remove = el("button", { type: "button", textContent: "Remove" });
        remove.onclick = () => {
          const [gone] = items.splice(i, 1); build(); changed();
          const undo = el("button", { type: "button", textContent: "Undo remove" });
          undo.onclick = () => { items.splice(i, 0, gone); build(i); changed(); };
          holder.prepend(undo); undo.focus();
        };
        body.append(el("div", { className: "tools" }, move(i - 1, "Move up"), move(i + 1, "Move down"), remove));
        return body;
      }));
      const add = el("button", { type: "button", textContent: `Add ${spec.one}` });
      add.onclick = () => { items.push(spec.plain ? "" : {}); build(items.length - 1); changed(); holder.querySelector(":scope > details:last-of-type input, :scope > details:last-of-type textarea")?.focus(); };
      holder.append(add);
    };
    build(); parent.append(holder);
  }

  function buildForm() {
    $("sections").replaceChildren(...SECTIONS.map((s, i) => {
      const fields = el("div", { className: "fields" });
      if (s.key) s.fields.forEach(f => fields.append(field(content[s.key], f)));
      (s.before || []).forEach(f => fields.append(field(content, f)));
      if (s.list) listEditor(fields, content, s);
      (s.after || []).forEach(f => fields.append(field(content, f)));
      return el("details", { className: "section", open: s.list === "intro" }, el("summary", { textContent: s.title }), fields);
    }));
  }

  async function shrink(file) { // phones and cameras make files far larger than a page needs
    const bitmap = await createImageBitmap(file), k = Math.min(1, 960 / Math.max(bitmap.width, bitmap.height));
    const canvas = el("canvas", { width: Math.round(bitmap.width * k), height: Math.round(bitmap.height * k) });
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", .87);
  }

  /* ---------- Draft and preview ---------- */
  let timer = 0;
  function showPreview() {
    try { $("preview").contentWindow.applyContent?.(content); } catch (error) { console.warn("Preview", error); }
  }
  function changed() {
    const same = text() === live;
    $("publish").disabled = $("discard").disabled = same || publishing;
    if (!publishing) status(same ? "Everything is published." : "You have unpublished changes. They are kept in this browser.");
    clearTimeout(timer);
    timer = setTimeout(() => {
      showPreview();
      if (!store(localStorage, DRAFT, same ? null : JSON.stringify({ live, content })) && !same) status("You have unpublished changes. This browser can't keep them, so publish before you leave.");
    }, 250);
  }
  $("preview").addEventListener("load", () => content && showPreview());
  $("discard").onclick = () => {
    const kept = content;
    content = JSON.parse(live); buildForm(); changed();
    const undo = el("button", { type: "button", className: "link", textContent: "Undo" });
    undo.onclick = () => { content = kept; buildForm(); changed(); };
    $("status").append(" Changes discarded. ", undo);
  };
  $("toggle").onclick = () => {
    const on = document.body.classList.toggle("previewing");
    $("toggle").textContent = on ? "Back to editing" : "Show preview";
    $("toggle").setAttribute("aria-pressed", on);
  };

  /* ---------- Publishing ---------- */
  const savedKey = () => read(sessionStorage, KEY) || read(localStorage, KEY);
  async function github(path, key, options = {}) {
    let response;
    try {
      response = await fetch(API + path, { cache: "no-store", ...options, body: options.body && JSON.stringify(options.body),
        headers: { Accept: options.raw ? "application/vnd.github.raw+json" : "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", ...(key && { Authorization: `Bearer ${key}` }) } });
    } catch { throw new Error("GitHub could not be reached. Check your connection and try again."); }
    if (response.status === 401) throw Object.assign(new Error("GitHub did not accept this key. It may have expired. Create a new one and paste it here."), { badKey: true });
    if (response.status === 403 || response.status === 404) throw Object.assign(new Error(`This key can't change your page. When you create it, pick the repository ${REPO} and keep the Contents permission on "Read and write".`), { badKey: true });
    if (response.status === 409 || response.status === 422) throw new Error("GitHub could not save the change, perhaps because the page changed at the same moment. Try again.");
    if (!response.ok) throw new Error(`GitHub answered with an error (${response.status}). Try again in a minute.`);
    return options.raw ? response.text() : response.json();
  }

  async function publish(key, overwrite) {
    const { object: { sha: parent } } = await github(`/git/ref/heads/${BRANCH}`, key);
    const [commit, current, page] = await Promise.all([
      github(`/git/commits/${parent}`, key),
      github(`/contents/content.json?ref=${parent}`, key, { raw: true }),
      github(`/contents/index.html?ref=${parent}`, key, { raw: true })
    ]);
    if (current !== live && !overwrite) throw Object.assign(new Error("Your page was changed somewhere else after you opened this editor. Publishing now replaces those changes with what you see here."), { conflict: true });

    const next = JSON.parse(text()), files = [];
    const holders = [[next.profile, "photo"], ...next.education.map(e => [e, "logo"])];
    for (const [object, name] of holders) { // new images become files of their own
      const data = /^data:image\/jpeg;base64,(.+)$/.exec(object[name] || "");
      if (!data) continue;
      const blob = await github("/git/blobs", key, { method: "POST", body: { content: data[1], encoding: "base64" } });
      object[name] = `images/${name}-${blob.sha.slice(0, 10)}.jpg`;
      files.push({ path: object[name], mode: "100644", type: "blob", sha: blob.sha });
    }
    const json = JSON.stringify(next, null, 2) + "\n";
    files.push({ path: "content.json", mode: "100644", type: "blob", content: json }, { path: "index.html", mode: "100644", type: "blob", content: fillPage(page, next) });
    const tree = await github("/git/trees", key, { method: "POST", body: { base_tree: commit.tree.sha, tree: files } });
    const made = await github("/git/commits", key, { method: "POST", body: { message: "Update page content", tree: tree.sha, parents: [parent] } });
    await github(`/git/refs/heads/${BRANCH}`, key, { method: "PATCH", body: { sha: made.sha, force: false } });
    return json;
  }

  let overwrite = false;
  function openDialog() {
    const saved = !!savedKey();
    $("key-step").hidden = saved; $("key-saved").hidden = !saved;
    $("problem").textContent = ""; $("confirm").textContent = "Publish now"; overwrite = false;
    if (!$("dialog").open) $("dialog").showModal();
  }
  function forget() { store(sessionStorage, KEY, null); store(localStorage, KEY, null); }
  $("publish").onclick = openDialog;
  $("cancel").onclick = () => $("dialog").close();
  $("forget").onclick = () => { forget(); openDialog(); };
  $("confirm").onclick = async () => {
    const typed = $("key").value.trim(), key = typed || savedKey();
    if (!key) { $("problem").textContent = "Paste your key first."; $("key").focus(); return; }
    publishing = true; $("confirm").disabled = true; $("problem").textContent = ""; $("confirm").textContent = "Publishing…";
    const before = text();
    try {
      const json = await publish(key, overwrite);
      if (typed) store($("remember").checked ? localStorage : sessionStorage, KEY, typed);
      $("key").value = "";
      const editedMeanwhile = text() !== before;
      live = json; publishing = false;
      if (!editedMeanwhile) { content = JSON.parse(json); }
      changed();
      $("dialog").close();
      status("Published. Your page updates in about a minute.");
    } catch (error) {
      if (error.badKey) { forget(); $("key-step").hidden = false; $("key-saved").hidden = true; }
      overwrite = !!error.conflict;
      $("problem").textContent = error.message;
      $("confirm").textContent = overwrite ? "Publish mine anyway" : "Try again";
    } finally { publishing = false; $("confirm").disabled = false; }
  };
  $("copy").onclick = async () => {
    if (/"data:image\//.test(text())) { $("problem").textContent = "This draft has a new image, so it needs a key to publish."; return; }
    try { await navigator.clipboard.writeText(text()); $("copy").textContent = "Copied"; } catch { $("problem").textContent = "This browser did not allow copying."; }
  };
  $("repo-name").textContent = REPO;
  $("manual-link").href = `https://github.com/${OWNER}/${REPO}/edit/${BRANCH}/content.json`;
  $("key-link").href = "https://github.com/settings/personal-access-tokens/new?" + new URLSearchParams({ name: "Edit my page", description: `Lets the edit page update ${REPO}`, target_name: OWNER, expires_in: "365", contents: "write" });

  /* ---------- Start ---------- */
  (async () => {
    try { live = await github(`/contents/content.json?ref=${BRANCH}`, null, { raw: true }); JSON.parse(live); }
    catch {
      const response = await fetch("content.json", { cache: "no-cache" });
      if (!response.ok) throw new Error(response.status);
      live = await response.text();
    }
    content = JSON.parse(live);
    const draft = JSON.parse(read(localStorage, DRAFT) || "null");
    if (draft?.content) { content = draft.content; live = draft.live; } // keeps the version the draft started from, so publishing can warn
    buildForm(); changed(); showPreview();
  })().catch(error => { console.error(error); status("Your page's content could not be loaded. Reload to try again."); });
})();
