function createDecRouteMap(canvas, tooltip, locations, colors, handlers) {
  const ctx = canvas.getContext('2d');
  const fleet = ['truck', 'bike', 'van', 'bike', 'truck'];
  const truck = new Path2D('M-11 -7H2V4H-11Z M3 -4H7L11 0V4H3Z');
  const van = new Path2D('M-10 -6H4L10 -2V4H-10Z');
  const bicycle = new Path2D('M-7 4L-3 -4L1 4H-7 M1 4L5 -4L8 4 M-5 -4H-1 M4 -6H7');
  const coordinates = [...locations.couriers, ...locations.hubs, ...locations.requests];
  const xs = coordinates.map(([x]) => x);
  const ys = coordinates.map(([, y]) => y);
  const spanX = Math.max(...xs) - Math.min(...xs);
  const spanY = Math.max(...ys) - Math.min(...ys);
  const middleX = (Math.min(...xs) + Math.max(...xs)) / 2;
  const middleY = (Math.min(...ys) + Math.max(...ys)) / 2;
  const [tooltipTitle, tooltipDetail] = tooltip.children;
  let width = 0;
  let height = 0;
  let scale = 1;
  let state;
  let highlights = [];
  let animation;
  let sweep;
  let delivery;

  const project = ([x, y]) => [width / 2 + (x - middleX) * scale, height / 2 - (y - middleY) * scale];
  const interpolate = ([x1, y1], [x2, y2], t) => [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t];

  function disk(x, y, radius, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  function segment(from, to, color, opacity, thickness, dashed = false) {
    ctx.globalAlpha = opacity;
    ctx.strokeStyle = color;
    ctx.lineWidth = thickness;
    ctx.setLineDash(dashed ? [5, 5] : []);
    ctx.beginPath();
    ctx.moveTo(...from);
    ctx.lineTo(...to);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  }

  function label(text, x, y, color = '#e2efff') {
    ctx.fillStyle = color;
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
  }

  function vehicle([x, y], courier, style, alpha = 1) {
    const type = style === 'fleet' ? fleet[courier] : style;
    const color = colors[courier];
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = alpha;
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = color;
    ctx.fillStyle = '#132840';
    ctx.beginPath();
    ctx.roundRect(-15, -14, 30, 28, 7);
    ctx.fill();
    ctx.stroke();
    if (type === 'bike') {
      ctx.beginPath();
      ctx.arc(-7, 4, 3.4, 0, Math.PI * 2);
      ctx.moveTo(11.4, 4);
      ctx.arc(8, 4, 3.4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.stroke(bicycle);
    } else {
      ctx.fillStyle = color;
      ctx.fill(type === 'truck' ? truck : van);
      ctx.fillStyle = '#132840';
      ctx.fillRect(type === 'truck' ? 5 : 2, -2, 4, 2);
      disk(-6, 4, 3, '#132840');
      disk(6, 4, 3, '#132840');
      disk(-6, 4, 1.3, color);
      disk(6, 4, 1.3, color);
    }
    ctx.restore();
  }

  function drawGrid() {
    ctx.fillStyle = '#102033';
    ctx.fillRect(0, 0, width, height);
    const [originX, originY] = project([0, 0]);
    const spacing = scale * 5;
    const gridStart = origin => (origin % spacing + spacing) % spacing;
    for (let x = gridStart(originX); x < width; x += spacing) {
      segment([x, 0], [x, height], '#324960', .48, 1);
    }
    for (let y = gridStart(originY); y < height; y += spacing) {
      segment([0, y], [width, y], '#324960', .48, 1);
    }
    const y = height - 16;
    segment([16, y], [16 + spacing, y], '#9eb5cc', 1, 1);
    for (const x of [16, 16 + spacing]) segment([x, y - 3], [x, y + 3], '#9eb5cc', 1, 1);
    label('5 km', 16 + spacing / 2, y - 10, '#c5d7ea');
    label('↑ N', width - 25, 17, '#c5d7ea');
  }

  function draw() {
    if (!state || width < 80 || height < 80) return;
    const {frame, view} = state;
    const focus = view.request === null ? view.courier : frame.assignments[view.request];
    const hubs = locations.hubs.map(project);
    const couriers = locations.couriers.map(project);
    const requests = locations.requests.map(project);
    const loads = couriers.map(() => 0);
    const hubLoads = hubs.map(() => 0);
    const inbound = [];
    const outbound = [];
    highlights = [];
    drawGrid();

    frame.assignments.forEach((courier, request) => {
      const hub = frame.hubs[courier];
      if (hub < 0 || hub === undefined) return;
      loads[courier]++;
      hubLoads[hub]++;
      const selected = view.request === request;
      const emphasized = view.request === null ? focus === null || focus === courier : selected;
      outbound.push({request, courier, hub, emphasized});
    });
    frame.hubs.forEach((hub, courier) => {
      if (hub >= 0 && loads[courier] > 0) inbound.push({courier, hub});
    });

    for (const emphasized of [false, true]) {
      for (const leg of outbound) {
        if (leg.emphasized !== emphasized) continue;
        const selected = view.request === leg.request;
        segment(hubs[leg.hub], requests[leg.request], colors[leg.courier],
          emphasized ? (focus === null ? .47 : .9) : .13, selected ? 3 : 1.35);
      }
    }
    for (const {courier, hub} of inbound) {
      const active = focus === null || focus === courier;
      segment(couriers[courier], hubs[hub], colors[courier], active ? .88 : .23, active ? 2 : 1, true);
      if (sweep !== undefined && active) {
        const [x, y] = interpolate(couriers[courier], hubs[hub], sweep);
        disk(x, y, 3.4, colors[courier]);
      }
    }

    requests.forEach(([x, y], request) => {
      const courier = frame.assignments[request];
      const hub = frame.hubs[courier];
      const selected = view.request === request;
      const active = selected || (view.request === null && (focus === null || focus === courier));
      const color = hub >= 0 ? colors[courier] : '#a9b8cb';
      disk(x, y, selected ? 7 : 4, '#102033');
      ctx.globalAlpha = active ? 1 : .38;
      disk(x, y, selected ? 5 : 3, color);
      ctx.globalAlpha = 1;
      if (selected) label(`R${request + 1}`, x, y - 15, color);
      highlights.push({
        x, y, radius: 11, type: 'request', id: request, title: `Request ${request + 1}`,
        detail: hub >= 0 ? `Courier ${courier + 1} via Hub ${hub + 1}` : 'Unassigned in this state'
      });
    });
    hubs.forEach(([x, y], hub) => {
      ctx.fillStyle = '#172c44';
      ctx.strokeStyle = '#f8e1a5';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(x, y - 11);
      ctx.lineTo(x + 11, y - 3);
      ctx.lineTo(x + 11, y + 8);
      ctx.lineTo(x - 11, y + 8);
      ctx.lineTo(x - 11, y - 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f8e1a5';
      ctx.fillRect(x - 3, y + 1, 6, 6);
      label(`H${hub + 1}`, x - 23, y + 2, '#f8e1a5');
      highlights.push({
        x, y, radius: 14, type: 'hub', id: hub, title: `Hub ${hub + 1}`,
        detail: `${hubLoads[hub]} assigned requests`
      });
    });
    couriers.forEach(([x, y], courier) => {
      vehicle([x, y], courier, view.vehicle, focus === null || focus === courier ? 1 : .53);
      const labelX = x + 26 < width - 10 ? x + 26 : x - 26;
      label(`C${courier + 1}`, labelX, y - 4, colors[courier]);
      const hub = frame.hubs[courier];
      highlights.push({
        x, y, radius: 17, type: 'courier', id: courier, title: `Courier ${courier + 1}`,
        detail: hub >= 0 ? `Hub ${hub + 1} · ${loads[courier]} requests` : 'Idle in this state'
      });
    });

    if (delivery) {
      const {courier, hub, request, progress, pivot} = delivery;
      const point = progress < pivot
        ? interpolate(couriers[courier], hubs[hub], progress / pivot)
        : interpolate(hubs[hub], requests[request], (progress - pivot) / (1 - pivot));
      disk(...point, 19, '#0b1727');
      vehicle(point, courier, view.vehicle);
    }
  }

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    scale = Math.max(1, Math.min((width - 60) / spanX, (height - 64) / spanY));
    draw();
  }

  function motion(duration, update) {
    const started = performance.now();
    function tick(now) {
      const progress = Math.max(0, Math.min(1, (now - started) / duration));
      update(progress);
      draw();
      if (progress < 1) animation = requestAnimationFrame(tick);
    }
    animation = requestAnimationFrame(tick);
  }

  function show(frame, view, animate) {
    cancelAnimationFrame(animation);
    state = {frame, view};
    delivery = undefined;
    sweep = undefined;
    tooltip.hidden = true;
    draw();
    if (animate) motion(425, progress => { sweep = progress < 1 ? progress : undefined; });
  }

  function trace(request, animate) {
    const courier = state.frame.assignments[request];
    const hub = state.frame.hubs[courier];
    if (!(hub >= 0)) return;
    cancelAnimationFrame(animation);
    sweep = undefined;
    const first = locations.courierToHubKm[courier][hub];
    const second = locations.hubToRequestKm[hub][request];
    const pivot = Math.max(.06, Math.min(.94, first / (first + second)));
    delivery = {courier, hub, request, pivot, progress: animate ? 0 : 1};
    draw();
    if (animate) motion(2400, progress => { delivery.progress = progress; });
  }

  function hit(event) {
    const area = canvas.getBoundingClientRect();
    let closest;
    let bestDistance = Infinity;
    for (const point of highlights) {
      const distance = Math.hypot(point.x - (event.clientX - area.left), point.y - (event.clientY - area.top));
      if (distance <= point.radius && distance < bestDistance) {
        closest = point;
        bestDistance = distance;
      }
    }
    return closest;
  }

  function describe(point) {
    tooltip.hidden = !point;
    canvas.style.cursor = point && point.type !== 'hub' ? 'pointer' : 'default';
    if (!point) return;
    tooltipTitle.textContent = point.title;
    tooltipDetail.textContent = point.detail;
    tooltip.style.left = `${Math.max(6, Math.min(point.x + 14, width - tooltip.offsetWidth - 6))}px`;
    tooltip.style.top = `${Math.max(6, Math.min(point.y - 18, height - tooltip.offsetHeight - 6))}px`;
  }

  canvas.addEventListener('pointermove', event => describe(hit(event)));
  canvas.addEventListener('pointerleave', () => describe());
  canvas.addEventListener('click', event => {
    const point = hit(event);
    if (point?.type === 'courier') handlers.courier(point.id);
    if (point?.type === 'request') handlers.request(point.id);
    if (point?.type === 'hub') describe(point);
  });
  new ResizeObserver(resize).observe(canvas);
  resize();
  return {show, trace};
}
