(() => {
  const quiz = document.querySelector("[data-han]");
  if (!quiz) return;

  const panels = Array.from(quiz.querySelectorAll("[data-han-question]"));
  const summary = quiz.querySelector("[data-han-summary]");
  const review = quiz.querySelector("[data-han-review]");
  const score = quiz.querySelector("[data-han-score]");
  const responses = new Map();

  function focusInView(node) {
    node.focus({preventScroll: true});
    node.scrollIntoView({block: "nearest"});
  }

  function showQuestion(number, focus = true) {
    panels.forEach((panel, index) => { panel.hidden = number !== index; });
    summary.hidden = true;
    if (focus) focusInView(panels[number].querySelector("h3"));
  }

  function showSummary() {
    let total = 0;
    const items = panels.map((panel) => {
      const choice = responses.get(panel);
      const correct = panel.querySelector(`[data-han-choice="${panel.dataset.hanAnswer}"] strong`).textContent;
      const entry = document.createElement("li");
      const stem = document.createElement("strong");
      stem.textContent = panel.querySelector("h3").textContent;
      const answer = document.createElement("p");
      answer.textContent = `${quiz.dataset.answerMark} · ${correct}`;
      if (choice.text === correct) {
        total += 1;
      } else {
        const selected = document.createElement("p");
        selected.textContent = `${quiz.dataset.yourAnswer} · ${choice.text}`;
        entry.append(stem, selected, answer);
        return entry;
      }
      entry.append(stem, answer);
      return entry;
    });
    review.replaceChildren(...items);
    score.textContent = quiz.dataset.score.replace("{score}", String(total));
    panels.forEach((panel) => { panel.hidden = true; });
    summary.hidden = false;
    focusInView(score);
  }

  panels.forEach((panel, index) => {
    const buttons = Array.from(panel.querySelectorAll("[data-han-choice]"));
    const feedback = panel.querySelector("[data-han-feedback]");
    const title = panel.querySelector("[data-han-feedback-title]");
    buttons.forEach((button) => {
      button.disabled = false;
      button.addEventListener("click", () => {
        if (responses.has(panel)) return;
        responses.set(panel, {text: button.querySelector("strong").textContent});
        const isRight = button.dataset.hanChoice === panel.dataset.hanAnswer;
        buttons.forEach((option) => {
          const mark = option.querySelector("[data-han-mark]");
          option.setAttribute("aria-disabled", "true");
          if (option.dataset.hanChoice === panel.dataset.hanAnswer) {
            option.classList.add("han-answer");
            mark.textContent = quiz.dataset.answerMark;
            mark.hidden = false;
          } else if (option === button) {
            option.classList.add("han-picked");
            mark.textContent = quiz.dataset.yourAnswer;
            mark.hidden = false;
          }
        });
        title.textContent = isRight ? quiz.dataset.correct : quiz.dataset.incorrect;
        feedback.hidden = false;
        focusInView(title);
      });
    });
    panel.querySelector("[data-han-next]").addEventListener("click", () => {
      if (!responses.has(panel)) return;
      if (index + 1 < panels.length) showQuestion(index + 1);
      else showSummary();
    });
  });

  quiz.querySelector("[data-han-start]").addEventListener("click", (event) => {
    event.preventDefault();
    const section = quiz.querySelector("#han-quiz");
    section.scrollIntoView({block: "start"});
    const showing = panels.find((panel) => !panel.hidden);
    if (showing) showing.querySelector("h3").focus({preventScroll: true});
    else score.focus({preventScroll: true});
  });
  quiz.querySelector("[data-han-reset]").addEventListener("click", () => {
    responses.clear();
    for (const panel of panels) {
      panel.querySelector("[data-han-feedback]").hidden = true;
      for (const option of panel.querySelectorAll("[data-han-choice]")) {
        option.classList.remove("han-answer", "han-picked");
        option.removeAttribute("aria-disabled");
        option.querySelector("[data-han-mark]").hidden = true;
      }
    }
    showQuestion(0);
  });

  showQuestion(0, false);
})();
