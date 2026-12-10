(() => {
  const lesson = document.querySelector("[data-hanja]");
  if (!lesson) return;
  const get = (name) => lesson.querySelector(`[data-hanja-${name}]`);
  const board = get("board");
  const ctx = board.getContext("2d");
  const status = get("status");
  const hint = get("hint");
  const guide = get("guide");
  const result = get("result");
  const steps = Array.from(get("steps").children);
  const dimension = board.width;
  const originY = 900;
  const failHintAt = {3: 1, 4: 2};
  const ink = "#30271f";
  const accent = "#9d372f";
  let outline;
  let medians;
  let complete = [];
  let drawn = 0;
  let attempts = 0;
  let hintStage = 0;
  let pointer = null;
  let pending = [];
  let animation = null;
  let animatedPath = null;

  if (!ctx || typeof Path2D !== "function") return;

  const current = () => medians?.[complete.length];
  const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

  function length(line) {
    return line.slice(1).reduce((sum, point, index) => sum + distance(line[index], point), 0);
  }

  function closest(point, line) {
    let minDistance = Infinity;
    let position = 0;
    let previous = 0;
    for (let index = 1; index < line.length; index += 1) {
      const [x, y] = line[index - 1];
      const dx = line[index][0] - x;
      const dy = line[index][1] - y;
      const side = Math.hypot(dx, dy);
      if (!side) continue;
      const fraction = Math.max(0, Math.min(1, ((point[0] - x) * dx + (point[1] - y) * dy) / side ** 2));
      const gap = distance(point, [x + dx * fraction, y + dy * fraction]);
      if (gap < minDistance) {
        minDistance = gap;
        position = previous + side * fraction;
      }
      previous += side;
    }
    return {gap: minDistance, position};
  }

  function matches(points, line) {
    const total = length(line);
    if (points.length < 2 || distance(points[0], line[0]) > 145 ||
        distance(points.at(-1), line.at(-1)) > 145 ||
        length(points) < total * 0.67 || length(points) > total * 1.8) return false;

    let pointDistance = 0;
    let furthest = 0;
    for (const point of points) {
      const match = closest(point, line);
      if (match.position + total * 0.16 < furthest) return false;
      furthest = Math.max(furthest, match.position);
      pointDistance += match.gap;
    }
    return pointDistance / points.length < 93;
  }

  function polyline(points, color, thick) {
    if (points.length < 2) return;
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    ctx.strokeStyle = color;
    ctx.lineWidth = thick;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();
  }

  function draw() {
    ctx.clearRect(0, 0, dimension, dimension);
    ctx.save();
    ctx.translate(0, originY);
    ctx.scale(1, -1);
    outline.forEach((path, index) => {
      const done = index < complete.length;
      ctx.fillStyle = done ? (complete[index] === "drawn" ? ink : "#624a35")
        : index === complete.length && hintStage >= 2 ? "#e2a391" : "#ddd6c4";
      ctx.fill(path);
    });
    if (current() && hintStage > 0) {
      ctx.beginPath();
      ctx.arc(...current()[0], 20, 0, Math.PI * 2);
      ctx.fillStyle = accent;
      ctx.fill();
    }
    if (animatedPath) polyline(animatedPath, accent, 22);
    polyline(pending, "#5d4231", 31);
    ctx.restore();
  }

  function update(note) {
    get("progress").textContent = lesson.dataset.progress.replace("{count}", String(complete.length));
    steps.forEach((step, index) => {
      step.classList.toggle("hanja-step-current", index === complete.length);
      step.classList.toggle("hanja-step-done", index < complete.length);
    });
    const done = complete.length === medians.length;
    result.hidden = !done;
    hint.disabled = done || animation !== null;
    guide.disabled = hint.disabled;
    status.textContent = done ? "" : note;
    if (done) {
      get("count").textContent = lesson.dataset.count
        .replace("{drawn}", String(drawn))
        .replace("{guided}", String(complete.length - drawn));
    }
    draw();
  }

  function accept(method, moveFocus) {
    animatedPath = null;
    complete.push(method);
    if (method === "drawn") drawn += 1;
    attempts = 0;
    hintStage = 0;
    const note = method === "drawn" ? lesson.dataset.accepted
      : method === "guided" ? lesson.dataset.guided : lesson.dataset.auto;
    update(note);
    if (complete.length === medians.length && moveFocus) {
      get("finish").focus({preventScroll: true});
      get("finish").scrollIntoView({block: "nearest"});
    } else if (moveFocus && method !== "drawn") {
      guide.focus({preventScroll: true});
    }
  }

  function screenPoint(event) {
    const area = board.getBoundingClientRect();
    return [(event.clientX - area.left) * dimension / area.width,
      originY - (event.clientY - area.top) * dimension / area.height];
  }

  board.addEventListener("pointerdown", (event) => {
    if (!current() || animation !== null || pointer !== null || event.button !== 0) return;
    board.setPointerCapture(event.pointerId);
    pointer = event.pointerId;
    pending = [screenPoint(event)];
    animatedPath = null;
    draw();
  });
  board.addEventListener("pointermove", (event) => {
    if (pointer !== event.pointerId || pending.length >= 300) return;
    const next = screenPoint(event);
    if (distance(pending.at(-1), next) > 3) {
      pending.push(next);
      draw();
    }
  });
  board.addEventListener("pointercancel", (event) => {
    if (pointer !== event.pointerId) return;
    pointer = null;
    pending = [];
    draw();
  });
  board.addEventListener("pointerup", (event) => {
    if (pointer !== event.pointerId) return;
    const finish = screenPoint(event);
    if (distance(pending.at(-1), finish) > 3) pending.push(finish);
    const inkLine = pending;
    pending = [];
    pointer = null;
    if (matches(inkLine, current())) {
      accept("drawn", true);
      return;
    }
    const reversed = matches(inkLine.slice().reverse(), current());
    attempts += 1;
    if (attempts === 5) {
      accept("auto", true);
      return;
    }
    hintStage = Math.max(hintStage, failHintAt[attempts] || 0);
    const note = attempts === 3 ? lesson.dataset.hintStart : attempts === 4 ? lesson.dataset.hintOutline
      : reversed ? lesson.dataset.backwards : lesson.dataset.wrong;
    update(note);
  });

  function stopAnimation() {
    if (!animation) return;
    cancelAnimationFrame(animation.frame);
    clearTimeout(animation.timer);
    animation = null;
  }

  function animate(advance) {
    if (!current() || pointer !== null || animation !== null) return;
    hintStage = 3;
    const line = current();
    const traveled = [0];
    for (let i = 1; i < line.length; i += 1) traveled.push(traveled.at(-1) + distance(line[i - 1], line[i]));
    const total = traveled.at(-1);
    const speed = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 620;
    const started = performance.now();
    const run = { frame: null, timer: null };
    animation = run;

    function finish() {
      if (animation !== run) return;
      stopAnimation();
      animatedPath = line;
      if (advance) {
        accept("guided", true);
      } else {
        update(lesson.dataset.hintMotion);
        hint.focus({preventScroll: true});
      }
    }

    function tick(now) {
      if (animation !== run) return;
      const ratio = speed ? Math.max(0, Math.min(1, (now - started) / speed)) : 1;
      const pathLength = total * ratio;
      const edge = traveled.findIndex((section) => section > pathLength);
      if (edge < 0) {
        finish();
        return;
      }
      const from = line[edge - 1];
      const to = line[edge];
      const percentage = (pathLength - traveled[edge - 1]) / (traveled[edge] - traveled[edge - 1]);
      animatedPath = [...line.slice(0, edge), [from[0] + (to[0] - from[0]) * percentage, from[1] + (to[1] - from[1]) * percentage]];
      draw();
      run.frame = requestAnimationFrame(tick);
    }

    run.frame = requestAnimationFrame(tick);
    run.timer = setTimeout(finish, speed + 80);
    update(lesson.dataset.hintMotion);
  }

  hint.addEventListener("click", () => {
    if (!current() || pointer !== null) return;
    if (hintStage >= 2) {
      animate(false);
      return;
    }
    hintStage += 1;
    update(hintStage === 1 ? lesson.dataset.hintStart : lesson.dataset.hintOutline);
  });

  guide.addEventListener("click", () => animate(true));
  get("reset").addEventListener("click", () => {
    stopAnimation();
    if (pointer !== null && board.hasPointerCapture(pointer)) board.releasePointerCapture(pointer);
    pointer = null;
    drawn = 0;
    complete = [];
    attempts = 0;
    hintStage = 0;
    pending = [];
    animatedPath = null;
    update(lesson.dataset.ready);
    board.focus({preventScroll: true});
  });

  get("start").addEventListener("click", (event) => {
    if (!outline) return;
    event.preventDefault();
    board.focus({preventScroll: true});
    lesson.querySelector("#hanja-practice").scrollIntoView({block: "start"});
  });

  fetch(lesson.dataset.hanjaSource)
    .then((response) => {
      if (!response.ok) throw new Error("stroke data unavailable");
      return response.json();
    })
    .then((data) => {
      medians = data.medians;
      outline = data.outlines.map((description) => new Path2D(description));
      for (const [index, step] of steps.entries()) {
        const mini = step.querySelector("canvas");
        const brush = mini.getContext("2d");
        brush.scale(mini.width / dimension, mini.height / dimension);
        brush.translate(0, originY);
        brush.scale(1, -1);
        outline.forEach((path, stroke) => {
          brush.fillStyle = stroke === index ? accent : stroke < index ? ink : "#ddd6c4";
          brush.fill(path);
        });
      }
      get("steps").hidden = false;
      board.hidden = false;
      get("fallback").hidden = true;
      get("controls").hidden = false;
      update(lesson.dataset.ready);
    })
    .catch(() => { status.textContent = lesson.dataset.error; });
})();
