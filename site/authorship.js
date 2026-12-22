/*
  A small demo of entity-based authorship. Visitors choose who wrote each sentence
  and compare two measures of the writer's contribution:
    sentence share = sentences by the writer / all sentences
    entity share   = key entities first mentioned by the writer / all key entities
  <mark> shows the first mention of a key person, place or thing. The story is made up.
*/
(() => {
  const box = document.getElementById("demo");
  if (!box) return;
  const start = ["writer", "ai", "ai", "ai", "writer"];
  const story = [
    "<mark>Nora</mark> opened the door of <mark>the lighthouse</mark> and found <mark>a brass key</mark>.",
    "It was cold and heavier than it looked.",
    "She turned it over in the dim light.",
    "Somewhere above, <mark>an old radio</mark> began to play.",
    "At the top of the stairs stood <mark>a boy</mark> she had never met."
  ];
  const entities = story.map(s => s.split("<mark>").length - 1);
  let author = [...start];

  box.innerHTML = `
    <h3>Try it: who wrote this story?</h3>
    <p>Choose who wrote each sentence and compare two answers. One counts sentences. The other counts who first introduced the key people, places and things, shown highlighted.</p>
    <ol>${story.map((s, i) => `<li><span class="line">${s}</span><button type="button" data-line="${i}"></button></li>`).join("")}</ol>
    <div class="shares">
      ${["sentences", "entities"].map(k => `<div><span>Writer’s share of ${k === "sentences" ? "sentences" : "key people, places and things"}</span><b id="share-${k}"></b><div class="bar"><i id="bar-${k}"></i></div></div>`).join("")}
    </div>
    <p role="status"></p>
    <button type="button" data-reset>Start again</button>
    <p class="note">Made-up example.</p>`;

  function draw() {
    const share = weights => {
      const total = weights.reduce((a, b) => a + b, 0);
      return Math.round(100 * weights.reduce((sum, w, i) => sum + (author[i] === "writer" ? w : 0), 0) / total);
    };
    const values = { sentences: share(story.map(() => 1)), entities: share(entities) };
    for (const [k, v] of Object.entries(values)) {
      box.querySelector(`#share-${k}`).textContent = `${v}%`;
      box.querySelector(`#bar-${k}`).style.width = `${v}%`;
    }
    box.querySelectorAll("li").forEach((li, i) => {
      const byWriter = author[i] === "writer", button = li.querySelector("button");
      li.className = author[i];
      button.textContent = byWriter ? "Writer" : "AI";
      button.setAttribute("aria-label", `Sentence ${i + 1}: written by ${byWriter ? "the writer" : "AI"}. Switch to ${byWriter ? "AI" : "the writer"}.`);
    });
    const gap = values.entities - values.sentences;
    box.querySelector("[role=status]").textContent = Math.abs(gap) < 5 ? "Here both measures give about the same answer."
      : gap > 0 ? "The writer introduced more of the story’s world than the sentence count suggests."
      : "The AI introduced more of the story’s world than the sentence count suggests.";
  }
  box.addEventListener("click", e => {
    const button = e.target.closest("button");
    if (!button) return;
    if (button.dataset.line) author[button.dataset.line] = author[button.dataset.line] === "writer" ? "ai" : "writer";
    else author = [...start];
    draw();
  });
  draw();
})();
