document.querySelectorAll('.and-exercise:not([data-flag-step])').forEach(exercise => {
  const submit = exercise.querySelector('button[type="submit"]');
  const status = exercise.querySelector('.and-exercise-status');
  const explanation = exercise.querySelector('.and-exercise-explanation');
  const answerArt = exercise.querySelector('[data-answer-art]');
  const comicFinish = exercise.querySelector('.and-comic-finish');
  const resetExercise = exercise.querySelector('.and-reset-exercise');
  const bibleStep = exercise.closest('[data-bible-step]');
  const bibleNext = bibleStep?.querySelector('[data-bible-next]');
  submit.disabled = false;

  exercise.addEventListener('submit', event => {
    event.preventDefault();
    if (bibleStep?.dataset.scored !== undefined) return;
    const choice = new FormData(exercise).get('choice');
    const correct = choice === exercise.dataset.answer;
    if (bibleStep) {
      bibleStep.dataset.scored = correct ? '1' : '0';
      status.textContent = correct ? exercise.dataset.correct : exercise.dataset.incorrect;
      explanation.hidden = false;
      exercise.classList.add('and-exercise-solved');
      bibleNext.hidden = false;
      bibleNext.focus({preventScroll:true});
      return;
    }
    status.textContent = correct ? exercise.dataset.correct : exercise.dataset.retry;
    explanation.hidden = !correct;
    if (answerArt) answerArt.hidden = !correct;
    if (comicFinish) {
      comicFinish.hidden = !correct;
      exercise.classList.toggle('and-exercise-solved', correct);
      if (correct) explanation.focus({preventScroll:true});
    }
  });

  function clearFeedback() {
    status.textContent = '';
    explanation.hidden = true;
    if (bibleStep) {
      delete bibleStep.dataset.scored;
      exercise.classList.remove('and-exercise-solved');
      bibleNext.hidden = true;
    }
    if (answerArt) answerArt.hidden = true;
    if (comicFinish) {
      comicFinish.hidden = true;
      exercise.classList.remove('and-exercise-solved');
    }
  }

  exercise.addEventListener('change', () => {
    if (bibleStep?.dataset.scored === undefined) clearFeedback();
  });
  exercise.addEventListener('reset', clearFeedback);
  const restart = () => {
    exercise.reset();
    clearFeedback();
    exercise.querySelector('input').focus();
  };
  resetExercise?.addEventListener('click', restart);
});

const flagAtlas = document.querySelector('[data-flag-atlas]');
if (flagAtlas) {
  const steps = [...flagAtlas.querySelectorAll('[data-flag-step]')];
  const result = flagAtlas.querySelector('.and-flag-finish');
  const outcomes = [...result.querySelectorAll('[data-flag-outcome]')];
  const score = result.querySelector('[data-flag-score]');

  steps.forEach((step, index) => {
    const hint = step.querySelector('.and-flag-hint');
    step.querySelector('button[type="submit"]').disabled = false;
    step.addEventListener('submit', event => {
      event.preventDefault();
      if (step.hidden) return;
      const selected = step.querySelector('input:checked');
      if (!selected) return;
      if (selected.value !== step.dataset.answer) {
        selected.setAttribute('aria-invalid', 'true');
        hint.hidden = false;
        hint.focus();
        return;
      }

      const firstTry = hint.hidden;
      outcomes[index].textContent = firstTry ? flagAtlas.dataset.firstTry : flagAtlas.dataset.corrected;
      outcomes[index].classList.toggle('and-flag-corrected', !firstTry);
      step.hidden = true;
      const next = steps[index + 1];
      if (next) {
        next.hidden = false;
        next.querySelector('legend').focus();
        return;
      }
      const successCount = outcomes.filter(outcome => !outcome.classList.contains('and-flag-corrected')).length;
      score.textContent = `${successCount} / ${steps.length}`;
      result.hidden = false;
      result.querySelector('h2').focus();
    });
  });

  result.querySelector('[data-flag-reset]').addEventListener('click', () => {
    result.hidden = true;
    steps.forEach(step => {
      step.reset();
      step.querySelectorAll('[aria-invalid]').forEach(input => input.removeAttribute('aria-invalid'));
      step.querySelector('.and-flag-hint').hidden = true;
    });
    steps[0].hidden = false;
    steps[0].querySelector('legend').focus();
  });
}

const series = document.querySelector('.and-bible-series');
if (series) {
  const steps = [...series.querySelectorAll('[data-bible-step]')];
  const progress = series.querySelector('[data-bible-progress]');
  const finish = series.querySelector('[data-bible-finish]');
  const resetButton = finish.querySelector('[data-bible-reset]');
  const launch = finish.querySelector('.and-exercise-launch');
  const missed = finish.querySelector('.and-bible-missed');
  const missedList = missed.querySelector('ol');
  steps.forEach((step,index) => {
    step.querySelector('[data-bible-next]').addEventListener('click', () => {
      if (step.dataset.scored === undefined) return;
      const next = steps[index + 1];
      step.hidden = true;
      if (next) {
        next.hidden = false;
        progress.textContent = `${index + 2} / ${steps.length}`;
        next.querySelector('input').focus({preventScroll:true});
      } else {
        const score = steps.filter(item => item.dataset.scored === '1').length;
        finish.querySelector('[data-bible-score]').textContent = `${score} / ${steps.length}`;
        const corrections = steps.filter(item => item.dataset.scored === '0').map(item => {
          const entry = document.createElement('li');
          const question = document.createElement('strong');
          question.textContent = item.querySelector('legend').textContent;
          entry.append(question, item.querySelector('.and-exercise-explanation').cloneNode(true));
          return entry;
        });
        missedList.replaceChildren(...corrections);
        missed.hidden = !corrections.length;
        missed.open = false;
        finish.hidden = false;
        launch.focus({preventScroll:true});
      }
    });
  });
  resetButton.addEventListener('click', () => {
    finish.hidden = true;
    steps.forEach((step,index) => {
      step.querySelector('form').reset();
      step.hidden = index !== 0;
    });
    progress.textContent = `1 / ${steps.length}`;
    steps[0].querySelector('input').focus({preventScroll:true});
  });
}
