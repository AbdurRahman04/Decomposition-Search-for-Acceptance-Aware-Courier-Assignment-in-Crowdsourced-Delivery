function createDecObjectiveChart(canvas, tooltip, frames, selectState) {
  const ctx = canvas.getContext('2d');
  const objective = frames.map(frame => frame.objective);
  const last = frames.length - 1;
  const left = 38;
  const right = 17;
  const top = 14;
  const bottom = 42;
  const cyan = '#80c9ff';
  const gold = '#ffca83';
  let best = null;
  const feasibleBest = frames.map(frame => {
    if (frame.feasible && (best === null || frame.objective > best)) best = frame.objective;
    return best;
  });

  const minimum = Math.min(...objective);
  const maximum = Math.max(...objective);
  const tickStep = Math.max(1, Math.ceil((maximum - minimum) / 5));
  const lower = tickStep * Math.floor((minimum - .25) / tickStep);
  const upper = tickStep * Math.ceil((maximum + .25) / tickStep);
  const [tooltipState, tooltipValue, tooltipPhase] = tooltip.children;
  let width = 0;
  let height = 0;
  let selected = 0;
  let visible = 0;
  let hovered = null;
  let animation;

  const x = index => left + index * (width - left - right) / Math.max(1, last);
  const y = value => top + (upper - value) * (height - top - bottom) / (upper - lower);
  const bounded = index => Math.max(0, Math.min(last, index));

  function series(values, color, stepped) {
    ctx.strokeStyle = color;
    ctx.lineWidth = stepped ? 2 : 2.5;
    ctx.lineJoin = 'round';
    ctx.setLineDash(stepped ? [6, 4] : []);
    ctx.beginPath();
    let previous = null;
    values.forEach((value, index) => {
      if (value === null) return;
      if (previous === null) ctx.moveTo(x(index), y(value));
      else {
        if (stepped) ctx.lineTo(x(index), y(previous));
        ctx.lineTo(x(index), y(value));
      }
      previous = value;
    });
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function marker(index, value, radius) {
    const screenX = x(index);
    const screenY = y(value);
    ctx.strokeStyle = '#86a8ce99';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(screenX, top);
    ctx.lineTo(screenX, height - bottom);
    ctx.stroke();
    ctx.fillStyle = cyan;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(screenX, screenY, radius, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();
  }

  function draw() {
    if (width <= left + right || height <= top + bottom) return;
    ctx.clearRect(0, 0, width, height);
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = '#c4d5e8';
    ctx.strokeStyle = '#30455d';
    ctx.lineWidth = 1;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'right';
    for (let value = lower; value <= upper; value += tickStep) {
      const gridY = y(value);
      ctx.fillText(value, left - 9, gridY);
      ctx.beginPath();
      ctx.moveTo(left, gridY);
      ctx.lineTo(width - right, gridY);
      ctx.stroke();
    }
    ctx.textAlign = 'center';
    const tickCount = width >= 520 ? 5 : 3;
    for (let tick = 0; tick <= tickCount; tick++) {
      const index = Math.round(tick * last / tickCount);
      ctx.fillText(index + 1, x(index), height - bottom + 13);
    }
    ctx.fillText('Recorded state', (left + width - right) / 2, height - 9);

    // Keep the full trajectory visible as context and brighten the portion played.
    series(objective, '#80c9ff45', false);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, x(visible) + 1, height);
    ctx.clip();
    series(objective, cyan, false);
    series(feasibleBest, gold, true);
    ctx.restore();

    const start = Math.floor(visible);
    const end = Math.ceil(visible);
    const value = objective[start] + (objective[end] - objective[start]) * (visible - start);
    marker(visible, value, 5);
    if (hovered !== null && hovered !== selected) marker(hovered, objective[hovered], 3.5);
  }

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    draw();
  }

  function show(index, animate) {
    selected = index;
    cancelAnimationFrame(animation);
    if (!animate) {
      visible = index;
      draw();
      return;
    }
    const start = visible;
    const began = performance.now();
    function move(now) {
      const progress = Math.max(0, Math.min(1, (now - began) / 230));
      visible = start + (index - start) * (1 - (1 - progress) ** 2);
      draw();
      if (progress < 1) animation = requestAnimationFrame(move);
    }
    animation = requestAnimationFrame(move);
  }

  function pointerIndex(event) {
    const offset = event.clientX - canvas.getBoundingClientRect().left;
    const fraction = (offset - left) / Math.max(1, width - left - right);
    return bounded(Math.round(fraction * last));
  }

  canvas.addEventListener('pointermove', event => {
    hovered = pointerIndex(event);
    const frame = frames[hovered];
    tooltipState.textContent = `State ${hovered + 1}`;
    tooltipValue.textContent = `Objective ${frame.objective.toFixed(3)}`;
    tooltipPhase.textContent = frame.phase;
    tooltip.hidden = false;
    const leftEdge = Math.max(8, Math.min(x(hovered) + 12, width - tooltip.offsetWidth - 8));
    const topEdge = Math.max(4, Math.min(y(frame.objective) - 12, height - tooltip.offsetHeight - 8));
    tooltip.style.left = `${leftEdge}px`;
    tooltip.style.top = `${topEdge}px`;
    draw();
  });
  canvas.addEventListener('pointerleave', () => {
    hovered = null;
    tooltip.hidden = true;
    draw();
  });
  canvas.addEventListener('click', event => selectState(pointerIndex(event)));
  canvas.addEventListener('keydown', event => {
    const destinations = {ArrowLeft: selected - 1, ArrowRight: selected + 1, Home: 0, End: last};
    if (!Object.hasOwn(destinations, event.key)) return;
    event.preventDefault();
    selectState(bounded(destinations[event.key]));
  });
  new ResizeObserver(resize).observe(canvas);
  resize();
  return {show, bestAt: index => feasibleBest[index]};
}
