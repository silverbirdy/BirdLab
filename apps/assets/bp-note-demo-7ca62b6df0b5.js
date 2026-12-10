for (const demo of document.querySelectorAll("[data-bp-note]")) {
  const filters = demo.querySelector("[data-bp-note-filters]");
  const buttons = Array.from(filters.querySelectorAll("button"));
  const info = demo.querySelector("[data-bp-note-chart-info]");
  const summary = demo.querySelector("[data-bp-note-summary]");
  const chart = demo.querySelector("[data-bp-note-chart]");
  const canvas = demo.querySelector("[data-bp-note-canvas]");
  const context = canvas.getContext("2d");
  if (!context) continue;

  const table = demo.querySelector("[data-bp-note-table]");
  const records = Array.from(table.querySelectorAll("[data-bp-note-day]"), (row) => {
    const day = Number(row.dataset.bpNoteDay);
    const label = row.dataset.axisLabel;
    const values = Array.from(row.querySelectorAll("td"), (cell) => Number(cell.textContent));
    return {row, day, label, values};
  });
  const lastDay = records.at(-1).day;
  let firstDay;
  let activeRecords;

  function drawChart() {
    const {width, height} = canvas.getBoundingClientRect();
    if (width < 1 || height < 1) return;

    const scale = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.scale(scale, scale);
    context.font = "12px system-ui, sans-serif";

    const colors = ["#225e51", "#80502b"];
    const left = 33;
    const right = width - 13;
    const top = 12;
    const bottom = height - 27;
    const low = 60;
    const high = 140;
    const x = (day) => left + (right - left) * (day - firstDay) / (lastDay - firstDay);
    const y = (value) => bottom - (bottom - top) * (value - low) / (high - low);

    context.textAlign = "right";
    context.textBaseline = "middle";
    for (let value = low; value <= high; value += 20) {
      context.fillStyle = "#506159";
      context.fillText(value, left - 7, y(value));
      context.beginPath();
      context.strokeStyle = "#d9dfd6";
      context.lineWidth = 1;
      context.moveTo(left, y(value));
      context.lineTo(right, y(value));
      context.stroke();
    }

    activeRecords.forEach(({day, label}, index) => {
      const last = index === activeRecords.length - 1;
      const spacing = width < 360 ? 3 : 2;
      if (index !== 0 && !last && (index % spacing !== 0 || activeRecords.length - index < spacing)) return;
      context.fillStyle = "#506159";
      context.textAlign = last ? "right" : index === 0 ? "left" : "center";
      context.fillText(label, x(day), bottom + 16);
    });

    colors.forEach((color, series) => {
      context.beginPath();
      context.strokeStyle = color;
      context.lineWidth = 2.5;
      context.lineJoin = "round";
      context.setLineDash(series ? [5, 4] : []);
      activeRecords.forEach(({day, values}, index) => {
        if (index === 0) context.moveTo(x(day), y(values[series]));
        else context.lineTo(x(day), y(values[series]));
      });
      context.stroke();
      context.setLineDash([]);

      for (const {day, values} of activeRecords) {
        context.beginPath();
        context.arc(x(day), y(values[series]), 4, 0, Math.PI * 2);
        context.fillStyle = series ? "#fffdf6" : color;
        context.fill();
        context.stroke();
      }
    });
  }

  function showPeriod(selected) {
    firstDay = lastDay - Number(selected.dataset.bpNoteDays) + 1;
    activeRecords = records.filter(({day}) => day >= firstDay);
    for (const {row, day} of records) row.hidden = day < firstDay;
    for (const button of buttons) button.setAttribute("aria-pressed", String(button === selected));

    const dates = demo.dataset.dates.replace("{first}", firstDay).replace("{last}", lastDay);
    summary.textContent = demo.dataset.range.replace("{period}", dates).replace("{count}", activeRecords.length);
    drawChart();
  }

  for (const button of buttons) button.addEventListener("click", () => showPeriod(button));
  filters.hidden = false;
  info.hidden = false;
  chart.hidden = false;
  table.open = false;
  showPeriod(buttons[0]);
  new ResizeObserver(drawChart).observe(canvas);
}
