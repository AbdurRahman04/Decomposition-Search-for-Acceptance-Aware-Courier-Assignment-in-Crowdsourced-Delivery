(() => {
  if (typeof decTrace === 'undefined' || typeof decLocations === 'undefined' ||
      typeof createDecRouteMap !== 'function') return;
  const get = id => document.getElementById(id);
  const frames = decTrace.frames;
  const colors = ['#9dd9ff', '#ffc481', '#a7e9ab', '#e4b5fb', '#f5e38f'];
  const timeline = get('timeline');
  const run = get('run');
  const courierFilter = get('route-courier');
  const requestFilter = get('route-request');
  const vehicleFilter = get('route-vehicle');
  const traceButton = get('trace-delivery');
  const [routeTitle, routeDetail] = get('route-summary').children;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let timer;
  let position = 0;
  let map;
  let best = null;
  const feasibleBest = frames.map(frame => {
    if (frame.feasible && (best === null || frame.objective > best)) best = frame.objective;
    return best;
  });
  timeline.max = frames.length - 1;
  decLocations.couriers.forEach((_, courier) => courierFilter.add(new Option(`Courier ${courier + 1}`, courier)));
  const selected = control => control.value === '' ? null : Number(control.value);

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

  function syncRequestOptions(request = selected(requestFilter)) {
    const courier = selected(courierFilter);
    const {assignments} = frames[position];
    const choices = [new Option('All requests', '')];
    assignments.forEach((assigned, index) => {
      if (courier === null || assigned === courier) choices.push(new Option(`Request ${index + 1}`, index));
    });
    requestFilter.replaceChildren(...choices);
    if (request !== null && (courier === null || assignments[request] === courier)) {
      requestFilter.value = String(request);
    }
  }

  function showRoutes(animate = false) {
    const frame = frames[position];
    const courier = selected(courierFilter);
    const request = selected(requestFilter);
    map.show(frame, {courier, request, vehicle: vehicleFilter.value}, animate && !reducedMotion);
    traceButton.disabled = true;

    if (request !== null) {
      const assigned = frame.assignments[request];
      const hub = frame.hubs[assigned];
      if (!(hub >= 0)) {
        routeTitle.textContent = `Request ${request + 1}`;
        routeDetail.textContent = 'No active hub in this state.';
        return;
      }
      const inbound = decLocations.courierToHubKm[assigned][hub];
      const outbound = decLocations.hubToRequestKm[hub][request];
      routeTitle.textContent = `Courier ${assigned + 1} → Hub ${hub + 1} → Request ${request + 1}`;
      routeDetail.textContent = `${inbound.toFixed(2)} km to the hub · ${outbound.toFixed(2)} km to the request`;
      traceButton.disabled = false;
      return;
    }

    let hubTrips = 0;
    let deliveryLegs = 0;
    let distance = 0;
    frame.hubs.forEach((hub, index) => {
      if (hub < 0 || (courier !== null && index !== courier)) return;
      const legs = frame.assignments.flatMap((assigned, requestIndex) =>
        assigned === index ? [decLocations.hubToRequestKm[hub][requestIndex]] : []
      );
      if (!legs.length) return;
      hubTrips++;
      deliveryLegs += legs.length;
      distance += decLocations.courierToHubKm[index][hub] + legs.reduce((sum, leg) => sum + leg, 0);
    });
    routeTitle.textContent = courier === null ? 'All couriers' : `Courier ${courier + 1}`;
    routeDetail.textContent = `${hubTrips} hub ${hubTrips === 1 ? 'trip' : 'trips'} · ${deliveryLegs} delivery legs · ${distance.toFixed(2)} km modeled travel`;
  }

  function chooseCourier(courier) {
    pause();
    courierFilter.value = courier === null ? '' : String(courier);
    syncRequestOptions(null);
    showRoutes();
  }

  function chooseRequest(request) {
    pause();
    const courier = selected(courierFilter);
    if (courier !== null && request !== null && frames[position].assignments[request] !== courier) {
      courierFilter.value = '';
    }
    syncRequestOptions(request);
    showRoutes();
  }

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
      card('Best feasible shown', feasibleBest[index]?.toFixed(3) ?? 'None yet'),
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
    syncRequestOptions();
    showRoutes(animate);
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
  for (const filter of [courierFilter, requestFilter, vehicleFilter]) filter.addEventListener('focus', pause);
  courierFilter.addEventListener('change', () => chooseCourier(selected(courierFilter)));
  requestFilter.addEventListener('change', () => chooseRequest(selected(requestFilter)));
  vehicleFilter.addEventListener('change', () => { pause(); showRoutes(); });
  traceButton.addEventListener('click', () => {
    pause();
    map.trace(selected(requestFilter), !reducedMotion);
  });
  const canvas = get('route-map');
  canvas.hidden = false;
  try {
    map = createDecRouteMap(canvas, get('route-tooltip'), decLocations, colors, {
      courier: chooseCourier, request: chooseRequest
    });
    show(0);
  } catch (error) {
    canvas.hidden = true;
    throw error;
  }

  get('dec-preview').hidden = true;
  for (const id of ['dec-controls', 'route-filters', 'dec-legend', 'route-summary', 'route-hint', 'dec-details']) {
    get(id).hidden = false;
  }
  if (!reducedMotion) play();
})();
