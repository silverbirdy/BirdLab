(() => {
  const demo = document.querySelector("[data-drive]");
  if (!demo) return;
  const questions = Array.from(demo.querySelectorAll("[data-drive-question]"));
  const result = demo.querySelector("[data-drive-result]");
  const score = demo.querySelector("[data-drive-score]");
  const review = demo.querySelector("[data-drive-review]");
  const responses = new Map();

  function focus(node) {
    node.focus({preventScroll: true});
    node.scrollIntoView({block: "nearest"});
  }

  function reveal(question) {
    questions.forEach((entry) => { entry.hidden = entry !== question; });
    result.hidden = true;
    focus(question.querySelector("h3"));
  }

  function submitResult() {
    const total = questions.filter((panel) => responses.get(panel).correct).length;
    review.replaceChildren();
    for (const question of questions) {
      const response = responses.get(question);
      const line = document.createElement("li");
      const stem = document.createElement("strong");
      stem.textContent = question.querySelector("h3").firstElementChild.textContent;
      line.append(stem);
      if (!response.correct) {
        const selection = document.createElement("p");
        selection.textContent = `${demo.dataset.picked} · ${response.picked.join(" / ")}`;
        line.append(selection);
      }
      const answer = document.createElement("p");
      answer.textContent = `${demo.dataset.mark} · ${response.expected.join(" / ")}`;
      line.append(answer);
      review.append(line);
    }
    questions.forEach((question) => { question.hidden = true; });
    score.textContent = demo.dataset.score.replace("{score}", String(total));
    result.hidden = false;
    focus(score);
  }

  const resetters = [];
  questions.forEach((question, index) => {
    const form = question.querySelector("form");
    const inputs = Array.from(form.querySelectorAll("input"));
    const button = form.querySelector("[data-drive-check]");
    const selection = form.querySelector("[data-drive-selection]");
    const feedback = question.querySelector("[data-drive-feedback]");
    const next = question.querySelector("[data-drive-next]");
    const expected = question.dataset.expect.split(",");
    const need = Number(question.dataset.count);
    const labelOf = (choice) => choice.closest("label").querySelector(".drive-choice-copy").firstElementChild.textContent;

    function update() {
      const picked = inputs.filter((choice) => choice.checked).length;
      button.disabled = picked !== need;
      selection.textContent = picked > need ? demo.dataset.over : demo.dataset.selected
        .replace("{picked}", String(picked)).replace("{needed}", String(need));
    }

    inputs.forEach((choice) => { choice.disabled = false; });
    form.addEventListener("change", update);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (responses.has(question)) return;
      const selected = inputs.filter((choice) => choice.checked);
      if (selected.length !== need) return;
      const correct = selected.every((choice) => expected.includes(choice.value));
      responses.set(question, {correct, picked: selected.map(labelOf),
        expected: inputs.filter((choice) => expected.includes(choice.value)).map(labelOf)});
      for (const input of inputs) {
        input.disabled = true;
        const label = input.closest("label");
        const mark = label.querySelector("[data-drive-mark]");
        if (expected.includes(input.value)) {
          label.classList.add("drive-correct");
          mark.textContent = demo.dataset.mark;
          mark.hidden = false;
        } else if (input.checked) {
          label.classList.add("drive-incorrect");
          mark.textContent = demo.dataset.picked;
          mark.hidden = false;
        }
      }
      selection.hidden = true;
      button.hidden = true;
      feedback.hidden = false;
      const title = feedback.querySelector("h4");
      title.textContent = correct ? demo.dataset.right : demo.dataset.wrong;
      focus(title);
    });

    next.addEventListener("click", () => {
      if (!responses.has(question)) return;
      if (index + 1 < questions.length) reveal(questions[index + 1]);
      else submitResult();
    });

    resetters.push(() => {
      form.reset();
      for (const input of inputs) {
        input.disabled = false;
        const label = input.closest("label");
        label.classList.remove("drive-correct", "drive-incorrect");
        label.querySelector("[data-drive-mark]").hidden = true;
      }
      selection.hidden = false;
      button.hidden = false;
      feedback.hidden = true;
      update();
    });
    update();
  });

  demo.querySelector("[data-drive-start]").addEventListener("click", (event) => {
    event.preventDefault();
    demo.querySelector("#drive-practice").scrollIntoView({block: "start"});
    const question = questions.find((panel) => !panel.hidden);
    (question ? question.querySelector("h3") : score).focus({preventScroll: true});
  });
  demo.querySelector("[data-drive-reset]").addEventListener("click", () => {
    responses.clear();
    resetters.forEach((reset) => reset());
    reveal(questions[0]);
  });
})();
