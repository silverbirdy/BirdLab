const practice = document.querySelector("[data-estate-campaign]");

if (practice) {
  const questions = Array.from(practice.querySelectorAll("[data-estate-question]"));
  const review = practice.querySelector("[data-estate-review]");
  const reviewItems = Array.from(review.querySelectorAll("[data-estate-review-item]"));
  const retry = review.querySelector("[data-estate-retry]");
  const firstAnswers = new Map();
  const missed = new Set();
  let queue = questions.slice();
  let position = 0;
  let retrying = false;

  function questionInputs(question) {
    return Array.from(question.querySelectorAll("input"));
  }

  function showQuestion(moveFocus) {
    const active = queue[position];
    for (const question of questions) {
      question.hidden = question !== active;
    }
    review.hidden = true;
    active.querySelector("form").reset();
    active.querySelector("[data-estate-check]").disabled = false;
    active.querySelector("[data-estate-validation]").textContent = "";
    active.querySelector("[data-estate-feedback]").hidden = true;
    for (const input of questionInputs(active)) {
      input.disabled = false;
      delete input.closest("label").dataset.mark;
    }
    const next = active.querySelector("[data-estate-next-label]");
    next.textContent = position === queue.length - 1 ? practice.dataset.seeReview : practice.dataset.next;
    if (moveFocus) active.querySelector("legend").focus();
  }

  function showReview() {
    for (const question of questions) question.hidden = true;
    let firstCorrect = 0;
    for (const [index, question] of questions.entries()) {
      const answer = firstAnswers.get(question);
      const originallyCorrect = answer === Number(question.dataset.answer);
      if (originallyCorrect) firstCorrect += 1;
      const item = reviewItems[index];
      const status = item.querySelector("[data-estate-review-status]");
      status.textContent = originallyCorrect ? practice.dataset.firstCorrect
        : missed.has(question) ? practice.dataset.missed : practice.dataset.resolved;
      status.dataset.missed = String(missed.has(question));
      const option = questionInputs(question)[answer].closest("label").querySelector("[data-estate-option]");
      item.querySelector("[data-estate-your-answer]").textContent = `${practice.dataset.yourAnswer} · ${option.textContent}`;
    }
    review.querySelector("[data-estate-score]").textContent = `${firstCorrect} / ${questions.length}`;
    review.querySelector("[data-estate-remaining]").textContent = missed.size;
    retry.hidden = missed.size === 0;
    review.hidden = false;
    review.querySelector("h3").focus();
  }

  for (const question of questions) {
    const form = question.querySelector("form");
    const inputs = questionInputs(question);
    const submit = question.querySelector("[data-estate-check]");
    const validation = question.querySelector("[data-estate-validation]");
    const feedback = question.querySelector("[data-estate-feedback]");
    form.addEventListener("change", () => {
      validation.textContent = "";
    });
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (submit.disabled) return;
      const choice = inputs.find((input) => input.checked);
      if (!choice) {
        validation.textContent = practice.dataset.pick;
        inputs[0].focus();
        return;
      }
      const answer = Number(choice.value);
      const expected = Number(question.dataset.answer);
      const correct = answer === expected;
      if (!retrying) firstAnswers.set(question, answer);
      if (correct) missed.delete(question);
      else missed.add(question);
      for (const input of inputs) input.disabled = true;
      choice.closest("label").dataset.mark = correct ? "correct" : "incorrect";
      inputs[expected].closest("label").dataset.mark = "correct";
      submit.disabled = true;
      const title = feedback.querySelector("h3");
      title.textContent = correct ? practice.dataset.correct : practice.dataset.wrong;
      feedback.hidden = false;
      title.focus();
    });
    question.querySelector("[data-estate-next]").addEventListener("click", () => {
      position += 1;
      if (position < queue.length) showQuestion(true);
      else showReview();
    });
  }

  retry.addEventListener("click", () => {
    queue = questions.filter((question) => missed.has(question));
    position = 0;
    retrying = true;
    showQuestion(true);
  });

  review.querySelector("[data-estate-reset]").addEventListener("click", () => {
    firstAnswers.clear();
    missed.clear();
    queue = questions.slice();
    position = 0;
    retrying = false;
    showQuestion(true);
  });

  practice.querySelector("[data-estate-start]").addEventListener("click", (event) => {
    event.preventDefault();
    if (!review.hidden) {
      review.querySelector("h3").focus();
      return;
    }
    const active = queue[position];
    const feedback = active.querySelector("[data-estate-feedback]");
    (feedback.hidden ? active.querySelector("legend") : feedback.querySelector("h3")).focus();
  });

  showQuestion(false);
}
