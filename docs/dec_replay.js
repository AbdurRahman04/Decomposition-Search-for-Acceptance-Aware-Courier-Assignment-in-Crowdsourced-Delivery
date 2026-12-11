(() => {
  if (typeof decTrace === 'undefined' || typeof createDecObjectiveChart !== 'function') return;
  const get = id => document.getElementById(id);
  const frames = decTrace.frames;
  const colors = ['#9dd9ff', '#ffc481', '#a7e9ab', '#e4b5fb', '#f5e38f'];
  const timeline = get('timeline');
  const run = get('run');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let timer;
  let position = 0;
  timeline.max = frames.length - 1;
  let chart;

  function card(label, value, color) {
    const item = document.createElement('div');
    item.className = 'card';
    const title = document.createElement('strong');
    title.textContent = label;
    if (color) title.style.color = color;
    const details = document.createElement('span');
    details.textContent = value;
    item.append(title, details);
    return item;
  }

  const tiles = frames[0].assignments.map((_, index) => {
    const tile = document.createElement('span');
    tile.className = 'request';
    tile.textContent = index + 1;
    get('requests').append(tile);
    return tile;
  });

  function show(index, animate = false) {
    const previous = frames[position];
    position = index;
    const frame = frames[index];
    timeline.value = index;
    timeline.setAttribute('aria-valuetext', `State ${index + 1} of ${frames.length}, objective ${frame.objective.toFixed(3)}`);
    get('progress').textContent = `State ${index + 1} of ${frames.length}`;
    get('step').disabled = index === frames.length - 1;
    get('metrics').replaceChildren(
      card('Search stage', frame.phase),
      card('Objective', frame.objective.toFixed(3)),
      card('Best feasible shown', chart.bestAt(index)?.toFixed(3) ?? 'None yet'),
      card('Feasibility', frame.feasible ? 'Feasible' : 'Violates constraints'),
      card('Evaluations', frame.evaluations)
    );
    const loads = Array(colors.length).fill(0);
    for (const courier of frame.assignments) if (courier >= 0) loads[courier]++;
    get('couriers').replaceChildren(...frame.hubs.map((hub, courier) =>
      card(`Courier ${courier + 1}`, `${hub < 0 ? 'Idle' : `Hub ${hub + 1}`} · ${loads[courier]} requests`, colors[courier])
    ));
    tiles.forEach((tile, request) => {
      const courier = frame.assignments[request];
      const hub = frame.hubs[courier];
      tile.style.backgroundColor = colors[courier] || '#95a1b0';
      tile.classList.toggle('changed', previous.assignments[request] !== courier ||
        previous.hubs[courier] !== hub);
      tile.title = `Request ${request + 1} · ${courier < 0 ? 'Unassigned' : `Courier ${courier + 1}`} · ${hub >= 0 ? `Hub ${hub + 1}` : 'No active hub'}`;
      tile.setAttribute('aria-label', tile.title);
    });
    chart.show(index, animate && !reducedMotion);
  }

  function pause() {
    clearInterval(timer);
    timer = undefined;
    run.textContent = 'Play';
  }

  function advance() {
    if (position < frames.length - 1) show(position + 1, true);
    if (position === frames.length - 1) pause();
  }

  function selectState(index) {
    pause();
    show(index);
  }

  function play() {
    if (position === frames.length - 1) show(0);
    run.textContent = 'Pause';
    timer = setInterval(advance, 550);
  }

  get('step').addEventListener('click', () => { pause(); advance(); });
  get('reset').addEventListener('click', () => selectState(0));
  run.addEventListener('click', () => timer === undefined ? play() : pause());
  timeline.addEventListener('input', () => selectState(Number(timeline.value)));
  const canvas = get('objective-chart');
  canvas.hidden = false;
  try {
    chart = createDecObjectiveChart(canvas, get('chart-tooltip'), frames, selectState);
    show(0);
  } catch (error) {
    canvas.hidden = true;
    throw error;
  }

  get('dec-preview').hidden = true;
  for (const id of ['dec-controls', 'dec-legend', 'chart-hint', 'dec-details']) {
    get(id).hidden = false;
  }
  if (!reducedMotion) play();
})();
