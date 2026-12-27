// Draws the hero name as a living neural network: nodes fly in, link up and pass signals.
// The real <h1> text stays in the page for screen readers and as the fallback.
(() => {
  'use strict';
  const title = document.querySelector('.hero h1');
  if (!title) return;

  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const PAD = 30;
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d');
  const mouse = { x: -999, y: -999 };

  let width = 0;
  let height = 0;
  let nodes = [];
  let links = [];
  let signals = [];
  let outline = null;
  let visible = true;
  let started = 0;

  const colorAt = (t) => {
    const stops = [[238, 241, 255], [180, 160, 255], [56, 225, 255], [255, 111, 181]];
    const p = Math.min(0.999, Math.max(0, t)) * (stops.length - 1);
    const i = Math.floor(p);
    const mix = stops[i].map((v, k) => Math.round(v + (stops[i + 1][k] - v) * (p - i)));
    return `rgb(${mix.join(',')})`;
  };

  function drawText(target, mode) {
    const style = getComputedStyle(title);
    const base = title.getBoundingClientRect();
    target.font = `800 ${style.fontSize} ${style.fontFamily}`;
    if ('letterSpacing' in target) target.letterSpacing = style.letterSpacing;
    target.textBaseline = 'middle';
    for (const span of title.querySelectorAll('span')) {
      const r = span.getBoundingClientRect();
      const word = span.textContent.trim().toUpperCase();
      target[mode](word, r.left - base.left + PAD, r.top - base.top + r.height / 2 + PAD);
    }
  }

  function build() {
    const rect = title.getBoundingClientRect();
    width = Math.ceil(rect.width) + PAD * 2;
    height = Math.ceil(rect.height) + PAD * 2;
    for (const c of [canvas]) {
      c.width = width * dpr;
      c.height = height * dpr;
      c.style.width = `${width}px`;
      c.style.height = `${height}px`;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Sample the letter shapes from an off-screen copy of the name.
    const mask = document.createElement('canvas');
    mask.width = width;
    mask.height = height;
    const m = mask.getContext('2d', { willReadFrequently: true });
    m.fillStyle = '#fff';
    drawText(m, 'fillText');
    const pixels = m.getImageData(0, 0, width, height).data;
    const inside = (x, y) => pixels[(Math.round(y) * width + Math.round(x)) * 4 + 3] > 140;

    const step = Math.max(3, Math.round(parseFloat(getComputedStyle(title).fontSize) / 22));
    nodes = [];
    for (let y = step; y < height - step; y += step) {
      for (let x = step; x < width - step; x += step) {
        const jx = x + (Math.random() - 0.5) * step * 0.5;
        const jy = y + (Math.random() - 0.5) * step * 0.5;
        if (!inside(jx, jy)) continue;
        const hub = Math.random() < 0.07;
        nodes.push({
          tx: jx,
          ty: jy,
          x: reduceMotion ? jx : Math.random() * width,
          y: reduceMotion ? jy : Math.random() * height,
          vx: 0,
          vy: 0,
          r: hub ? step * 0.52 : step * (0.24 + Math.random() * 0.14),
          hub,
          phase: Math.random() * Math.PI * 2,
          color: colorAt((jx / width) * 0.75 + (jy / height) * 0.35),
        });
      }
    }

    // Link some neighbouring nodes so each letter reads like a network.
    links = [];
    for (let i = 0; i < nodes.length; i++) {
      let made = 0;
      for (let j = i + 1; j < nodes.length && made < 2; j++) {
        const dx = nodes[j].tx - nodes[i].tx;
        const dy = nodes[j].ty - nodes[i].ty;
        if (dy > step * 2) break;
        if (Math.hypot(dx, dy) < step * 1.7 && Math.random() < 0.7) {
          links.push([nodes[i], nodes[j]]);
          made++;
        }
      }
    }

    // A faint edge keeps the name readable while the nodes move.
    outline = document.createElement('canvas');
    outline.width = width * dpr;
    outline.height = height * dpr;
    const o = outline.getContext('2d');
    o.setTransform(dpr, 0, 0, dpr, 0, 0);
    o.lineWidth = 1;
    o.strokeStyle = 'rgba(200, 208, 255, 0.72)';
    drawText(o, 'strokeText');
    o.fillStyle = 'rgba(139, 108, 255, 0.24)';
    drawText(o, 'fillText');

    signals = [];
    started = performance.now();
  }

  function draw(now) {
    ctx.clearRect(0, 0, width, height);
    const settled = reduceMotion ? 1 : Math.min(1, (now - started) / 1600);
    ctx.globalAlpha = settled;
    ctx.drawImage(outline, 0, 0, width, height);

    for (const n of nodes) {
      if (reduceMotion) break;
      const dx = n.x - mouse.x;
      const dy = n.y - mouse.y;
      const d = Math.hypot(dx, dy);
      if (d < 60 && d > 0.1) {
        const push = ((60 - d) / 60) * 2.6;
        n.vx += (dx / d) * push;
        n.vy += (dy / d) * push;
      }
      const wobble = Math.sin(now / 700 + n.phase) * 0.6;
      n.vx += (n.tx + wobble - n.x) * 0.045;
      n.vy += (n.ty - n.y) * 0.045;
      n.vx *= 0.8;
      n.vy *= 0.8;
      n.x += n.vx;
      n.y += n.vy;
    }

    ctx.globalAlpha = 0.34 * settled;
    ctx.strokeStyle = '#9db4ff';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    for (const [a, b] of links) {
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
    }
    ctx.stroke();

    for (const n of nodes) {
      ctx.globalAlpha = 0.72 + 0.28 * Math.sin(now / 900 + n.phase);
      ctx.fillStyle = n.color;
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fill();
      if (n.hub) {
        ctx.globalAlpha *= 0.22;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r * 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Signals travelling along the links.
    if (!reduceMotion && links.length && signals.length < 16 && Math.random() < 0.3) {
      signals.push({ link: links[Math.floor(Math.random() * links.length)], t: 0 });
    }
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = '#38e1ff';
    ctx.shadowBlur = 10;
    signals = signals.filter((s) => {
      s.t += 0.045;
      const [a, b] = s.link;
      ctx.globalAlpha = Math.sin(Math.min(1, s.t) * Math.PI);
      ctx.beginPath();
      ctx.arc(a.x + (b.x - a.x) * s.t, a.y + (b.y - a.y) * s.t, 2.2, 0, Math.PI * 2);
      ctx.fill();
      return s.t < 1;
    });
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }

  function frame(now) {
    if (visible) draw(now);
    requestAnimationFrame(frame);
  }

  addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left;
    mouse.y = e.clientY - r.top;
  }, { passive: true });
  addEventListener('pointerup', (e) => {
    if (e.pointerType !== 'mouse') mouse.x = mouse.y = -999;
  });

  // Wait for the display font, otherwise the letters are sampled from the fallback face.
  document.fonts.load('800 100px Unbounded').catch(() => {}).then(() => {
    title.appendChild(canvas);
    build();
    title.classList.add('art');
    draw(performance.now());
    if (!reduceMotion) requestAnimationFrame(frame);

    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }).observe(title);
    new ResizeObserver(() => {
      const r = title.getBoundingClientRect();
      if (Math.abs(Math.ceil(r.width) + PAD * 2 - width) < 3 && Math.abs(Math.ceil(r.height) + PAD * 2 - height) < 3) return;
      build();
      if (reduceMotion) draw(performance.now());
    }).observe(title);
  });
})();
