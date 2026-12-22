/* Types a research interest, erases it and types the next. The words come from content.json. */
(() => {
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let timer = 0, running = "";

  window.startTyping = () => {
    const line = document.querySelector("[data-typed]");
    if (running === line?.dataset.typed && line.dataset.on) return; // same words, already typing
    clearTimeout(timer);
    if (!line) { running = ""; return; }
    running = line.dataset.typed;
    line.dataset.on = "1";
    const words = JSON.parse(running), out = line.querySelector(".typed-now"), button = line.querySelector(".typed-pause");
    if (words.length < 2 || calm.matches) return;                  // the first words simply stay

    let word = 0, shown = [...words[0]].length, erasing = true, paused = false;
    const step = () => {
      const letters = [...words[word]];
      shown += erasing ? -1 : 1;
      out.textContent = letters.slice(0, shown).join("");
      let wait = erasing ? 32 : 70;
      if (!erasing && shown === letters.length) { erasing = true; wait = 1900; }
      else if (erasing && shown <= 0) { erasing = false; shown = 0; word = (word + 1) % words.length; wait = 350; }
      timer = setTimeout(step, wait);
    };
    button.hidden = false;
    button.onclick = () => {
      paused = !paused;
      button.setAttribute("aria-label", paused ? "Resume the typed words" : "Pause the typed words");
      line.classList.toggle("paused", paused);
      clearTimeout(timer);
      if (paused) { out.textContent = words[word]; shown = [...words[word]].length; erasing = true; } // rest on a whole phrase
      else timer = setTimeout(step, 500);
    };
    timer = setTimeout(step, 1900);
  };
})();
