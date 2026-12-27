// Hero scene: a Big Bang that settles into a solar system of real projects.
// Click a planet to open its project; click empty space to run the Big Bang again.
(() => {
  'use strict';
  const canvas = document.getElementById('galaxy');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
  const TILT = 0.52;

  const planets = [
    { name: 'RealtyOne', url: 'https://realtyone.tech', color: '#ffc861', ring: 0, at: 0, size: 13, belt: true },
    { name: 'Market Times', url: 'https://www.globalmarkettimes.in', color: '#38e1ff', ring: 1, at: 1.05, size: 11 },
    { name: 'PropOS', url: 'https://prop-os-blush.vercel.app', color: '#8b6cff', ring: 0, at: 2.1, size: 11, belt: true },
    { name: '24K Realty', url: 'https://www.24krealty.in', color: '#ff8a5c', ring: 1, at: 3.14, size: 10 },
    { name: 'Medical AI Agent', url: 'https://github.com/adeshkhole/Medical-Appointment-Scheduling-Agent', color: '#2dd4bf', ring: 0, at: 4.2, size: 10 },
    { name: 'PropSpy', url: 'https://github.com/adeshkhole/PropSpy', color: '#ff6fb5', ring: 1, at: 5.25, size: 10, belt: true },
  ];
  const rings = [{ r: 0.6, speed: 0.13 }, { r: 1.02, speed: 0.075 }];
  const dustColors = ['#fff1d0', '#b69bff', '#7c6bff', '#38e1ff', '#ff6fb5'];

  let width = 0;
  let height = 0;
  let radius = 0;
  let dust = [];
  let bangAt = performance.now();
  let orbitTime = 0;
  let last = bangAt;
  let hovered = null;
  let visible = true;

  const sprites = dustColors.map((color) => {
    const c = document.createElement('canvas');
    c.width = c.height = 32;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.2, color);
    g.addColorStop(0.5, color + '44');
    g.addColorStop(1, color + '00');
    x.fillStyle = g;
    x.fillRect(0, 0, 32, 32);
    return c;
  });

  function size() {
    const rect = canvas.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    radius = Math.min(width * 0.4, height * 0.74);
    dust = Array.from({ length: width < 500 ? 700 : 1400 }, (_, i) => {
      const r = Math.random() ** 0.7;
      return {
        r: r * 1.2,
        angle: ((i % 3) / 3) * Math.PI * 2 + r * 4 + (Math.random() - 0.5) * 0.7,
        lift: (Math.random() - 0.5) * 0.07,
        size: Math.random() ** 2 * 5 + 2,
        tone: r < 0.2 ? 0 : r < 0.45 ? 1 : r < 0.7 ? 2 : Math.random() < 0.15 ? 4 : 3,
        burst: 0.5 + Math.random() * 1.1,
      };
    });
  }

  const ease = (t) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;

  function placePlanet(p, grow) {
    const ring = rings[p.ring];
    const a = p.at + orbitTime * ring.speed;
    return {
      x: width / 2 + Math.cos(a) * ring.r * radius * grow,
      y: height / 2 + Math.sin(a) * ring.r * radius * TILT * grow,
      depth: Math.sin(a),
    };
  }

  function drawSun(now, grow) {
    const cx = width / 2;
    const cy = height / 2;
    const core = Math.max(17, radius * 0.11) * grow;
    if (core < 1) return;
    const pulse = reduceMotion ? 1 : 1 + Math.sin(now / 600) * 0.06;
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, core * 3.6 * pulse);
    glow.addColorStop(0, 'rgba(255,240,210,0.95)');
    glow.addColorStop(0.25, 'rgba(255,190,110,0.5)');
    glow.addColorStop(0.55, 'rgba(150,110,255,0.22)');
    glow.addColorStop(1, 'rgba(90,70,220,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, core * 3.6 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath();
    ctx.arc(cx, cy, core, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2a1600';
    ctx.font = `800 ${Math.round(core * 0.9)}px Unbounded, "Segoe UI", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('AI', cx, cy + 1);
    ctx.textAlign = 'left';
  }

  function drawPlanet(p, pos, grow) {
    const near = 1 + pos.depth * 0.18;
    const s = p.size * near * (width < 500 ? 0.75 : 1) * (hovered === p ? 1.3 : 1) * grow;
    p.hit = { x: pos.x, y: pos.y, r: Math.max(24, s + 8) };
    if (s < 0.5) return;

    ctx.save();
    ctx.shadowColor = p.color;
    ctx.shadowBlur = hovered === p ? 30 : 16;
    const body = ctx.createRadialGradient(pos.x - s * 0.35, pos.y - s * 0.4, 0, pos.x, pos.y, s);
    body.addColorStop(0, '#ffffff');
    body.addColorStop(0.3, p.color);
    body.addColorStop(1, '#0b0c1f');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, s, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (p.belt) {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(pos.x, pos.y, s * 1.75, s * 0.55, -0.3, -0.25, Math.PI + 0.25);
      ctx.stroke();
    }

    const fontSize = width < 500 ? 10.5 : 12.5;
    ctx.font = `700 ${fontSize}px Manrope, "Segoe UI", sans-serif`;
    ctx.textBaseline = 'middle';
    const w = ctx.measureText(p.name).width + 16;
    const h = fontSize + 10;
    const x = Math.max(2, Math.min(width - w - 2, pos.x - w / 2));
    const y = Math.min(height - h - 2, pos.y + s + 6);
    ctx.globalAlpha = grow * (hovered === p ? 1 : 0.78 + pos.depth * 0.2);
    ctx.fillStyle = 'rgba(12,14,34,0.9)';
    ctx.strokeStyle = hovered === p ? p.color : 'rgba(160,180,255,0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, h / 2);
    else ctx.rect(x, y, w, h);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#eef1ff';
    ctx.fillText(p.name, x + 8, y + h / 2 + 0.5);
    ctx.globalAlpha = 1;
    p.label = { x, y, w, h };
  }

  function draw(now) {
    const age = reduceMotion ? 10 : (now - bangAt) / 1000;
    const cx = width / 2;
    const cy = height / 2;
    ctx.clearRect(0, 0, width, height);

    // Dust: flies out of one point, then curls back into a slowly turning disk.
    const out = ease((age - 0.35) / 0.8);
    const settle = ease((age - 1.1) / 1.6);
    ctx.globalCompositeOperation = 'lighter';
    for (const d of dust) {
      const spin = d.angle + (reduceMotion ? 0 : (now / 1000) * 0.05);
      const reach = (d.r * settle + d.burst * (1 - settle)) * out * radius;
      const x = cx + Math.cos(spin) * reach;
      const y = cy + Math.sin(spin) * reach * (TILT + (1 - settle) * 0.45) + d.lift * radius * settle;
      const s = d.size * (1 + (1 - settle) * 0.7);
      ctx.globalAlpha = 0.85 - settle * 0.4;
      ctx.drawImage(sprites[d.tone], x - s / 2, y - s / 2, s, s);
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;

    const grow = ease((age - 1.3) / 1.4);
    if (grow > 0) {
      ctx.strokeStyle = 'rgba(159,180,255,0.2)';
      ctx.lineWidth = 1;
      for (const ring of rings) {
        ctx.beginPath();
        ctx.ellipse(cx, cy, ring.r * radius * grow, ring.r * radius * TILT * grow, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      const placed = planets.map((p) => ({ p, pos: placePlanet(p, grow) })).sort((a, b) => a.pos.depth - b.pos.depth);
      placed.filter((q) => q.pos.depth < 0).forEach((q) => drawPlanet(q.p, q.pos, grow));
      drawSun(now, grow);
      placed.filter((q) => q.pos.depth >= 0).forEach((q) => drawPlanet(q.p, q.pos, grow));
    }

    // The bang itself: a shaking point, a flash and two shock waves.
    if (age < 0.35) {
      const r = 3 + age * 14 + Math.random() * 3;
      ctx.fillStyle = '#fff';
      ctx.shadowColor = '#b69bff';
      ctx.shadowBlur = 30;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    } else if (age < 1.7) {
      const t = (age - 0.35) / 1.35;
      const flash = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius * (0.4 + t));
      flash.addColorStop(0, `rgba(255,255,255,${0.9 * (1 - t) ** 3})`);
      flash.addColorStop(0.4, `rgba(180,150,255,${0.45 * (1 - t) ** 2})`);
      flash.addColorStop(1, 'rgba(56,225,255,0)');
      ctx.fillStyle = flash;
      ctx.fillRect(0, 0, width, height);
      for (const delay of [0, 0.18]) {
        const k = Math.max(0, t - delay);
        ctx.strokeStyle = `rgba(160,220,255,${Math.max(0, 0.7 - k)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, ease(k) * radius * 1.3, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  function planetAt(e) {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    return planets.find((p) => p.hit && (Math.hypot(x - p.hit.x, y - p.hit.y) < p.hit.r
      || (p.label && x >= p.label.x && x <= p.label.x + p.label.w && y >= p.label.y && y <= p.label.y + p.label.h))) || null;
  }

  function nearPlanet(e) {
    const rect = canvas.getBoundingClientRect();
    return planets.some((p) => p.hit && Math.hypot(e.clientX - rect.left - p.hit.x, e.clientY - rect.top - p.hit.y) < p.hit.r + 24);
  }

  const hint = canvas.parentElement.querySelector('.hint');
  if (hint && matchMedia('(pointer: coarse)').matches) hint.textContent = 'Tap a planet to open the project · tap space for a new Big Bang';

  canvas.addEventListener('pointermove', (e) => {
    hovered = planetAt(e);
    canvas.style.cursor = hovered ? 'pointer' : 'crosshair';
    if (reduceMotion) draw(performance.now());
  });
  canvas.addEventListener('pointerleave', () => { hovered = null; });
  canvas.addEventListener('click', (e) => {
    const planet = planetAt(e);
    if (planet) window.open(planet.url, '_blank', 'noopener');
    else if (!reduceMotion && !nearPlanet(e)) bangAt = performance.now(); // a near miss does nothing
    hovered = null;
  });

  function frame(now) {
    // Orbits pause while a planet is under the pointer, so it is easy to click.
    if (!hovered) orbitTime += Math.min(0.05, (now - last) / 1000);
    last = now;
    if (visible) draw(now);
    requestAnimationFrame(frame);
  }

  size();
  draw(performance.now());
  if (!reduceMotion) requestAnimationFrame(frame);

  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }).observe(canvas);
  new ResizeObserver(() => {
    const rect = canvas.getBoundingClientRect();
    if (Math.abs(rect.width - width) < 3 && Math.abs(rect.height - height) < 3) return;
    size();
    if (reduceMotion) draw(performance.now());
  }).observe(canvas);
})();
