(() => {
  'use strict';

  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

  addEventListener('pointermove', (e) => {
    pointer.tx = (e.clientX / innerWidth) * 2 - 1;
    pointer.ty = (e.clientY / innerHeight) * 2 - 1;
  }, { passive: true });

  /* ---------- Star field with a short warp-in ---------- */
  const sky = document.getElementById('sky');
  const skyCtx = sky.getContext('2d');
  const started = performance.now();
  let width = 0;
  let height = 0;
  let stars = [];
  let meteor = null;
  let nextMeteor = started + 2600;

  function sizeSky() {
    width = innerWidth;
    height = innerHeight;
    sky.width = width * dpr;
    sky.height = height * dpr;
    skyCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.min(520, Math.round((width * height) / 3000));
    stars = Array.from({ length: count }, () => {
      const hue = Math.random();
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        z: Math.random() * 0.9 + 0.1,
        phase: Math.random() * Math.PI * 2,
        color: hue < 0.12 ? '#9fd8ff' : hue < 0.2 ? '#ffd9a0' : '#ffffff',
      };
    });
  }

  function drawSky(now) {
    const warp = reduceMotion ? 0 : Math.max(0, 1 - (now - started) / 1600) ** 2;
    skyCtx.clearRect(0, 0, width, height);

    for (const s of stars) {
      const x = s.x + pointer.x * s.z * 12;
      let y = (s.y - scrollY * s.z * 0.09) % height;
      if (y < 0) y += height;
      const twinkle = reduceMotion ? 0.8 : 0.6 + 0.4 * Math.sin(now / 850 + s.phase);
      skyCtx.globalAlpha = twinkle * (0.2 + s.z * 0.7);

      if (warp > 0.005) {
        const k = warp * s.z * 0.55;
        skyCtx.strokeStyle = s.color;
        skyCtx.lineWidth = s.z * 1.7;
        skyCtx.beginPath();
        skyCtx.moveTo(x, y);
        skyCtx.lineTo(x + (x - width / 2) * k, y + (y - height / 2) * k);
        skyCtx.stroke();
      } else {
        skyCtx.fillStyle = s.color;
        skyCtx.fillRect(x, y, s.z * 1.9, s.z * 1.9);
      }
    }

    if (!reduceMotion && now > nextMeteor) {
      meteor = { x: Math.random() * width * 0.75, y: Math.random() * height * 0.35, vx: 10 + Math.random() * 5, vy: 3.5 + Math.random() * 3, life: 1 };
      nextMeteor = now + 3800 + Math.random() * 4800;
    }
    if (meteor) {
      const tailX = meteor.x - meteor.vx * 13;
      const tailY = meteor.y - meteor.vy * 13;
      const trail = skyCtx.createLinearGradient(meteor.x, meteor.y, tailX, tailY);
      trail.addColorStop(0, 'rgba(255,255,255,0.95)');
      trail.addColorStop(1, 'rgba(120,200,255,0)');
      skyCtx.globalAlpha = Math.max(0, meteor.life);
      skyCtx.strokeStyle = trail;
      skyCtx.lineWidth = 2;
      skyCtx.beginPath();
      skyCtx.moveTo(meteor.x, meteor.y);
      skyCtx.lineTo(tailX, tailY);
      skyCtx.stroke();
      meteor.x += meteor.vx;
      meteor.y += meteor.vy;
      meteor.life -= 0.018;
      if (meteor.life <= 0) meteor = null;
    }
    skyCtx.globalAlpha = 1;
  }

  /* ---------- 3D spiral galaxy with orbiting tech ---------- */
  const galaxy = document.getElementById('galaxy');
  const gtx = galaxy.getContext('2d');
  const satellites = ['TypeScript', 'React', 'Java', 'Python', 'PostgreSQL', 'Docker'];
  const palette = ['#fff1d0', '#b69bff', '#7c6bff', '#38e1ff', '#ff6fb5'];
  let particles = [];
  let gw = 0;
  let gh = 0;

  // Pre-rendered glow dots are far cheaper than a gradient per particle.
  const sprites = palette.map((color) => {
    const c = document.createElement('canvas');
    c.width = c.height = 32;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.18, color);
    g.addColorStop(0.45, color + '55');
    g.addColorStop(1, color + '00');
    x.fillStyle = g;
    x.fillRect(0, 0, 32, 32);
    return c;
  });

  function buildGalaxy(count) {
    const arms = 4;
    const scatter = (r) => (Math.random() < 0.5 ? -1 : 1) * Math.random() ** 3 * 0.3 * (0.35 + r);
    particles = Array.from({ length: count }, (_, i) => {
      const r = Math.random() ** 0.8;
      const angle = ((i % arms) / arms) * Math.PI * 2 + r * 4.3;
      let tone = r < 0.18 ? 0 : r < 0.42 ? 1 : r < 0.68 ? 2 : 3;
      if (Math.random() < 0.09) tone = 4;
      return {
        x: Math.cos(angle) * r + scatter(r),
        y: scatter(r) * 0.32,
        z: Math.sin(angle) * r + scatter(r),
        size: Math.random() ** 2 * 7 + 2.2,
        tone,
      };
    });
  }

  function sizeGalaxy() {
    const rect = galaxy.getBoundingClientRect();
    gw = rect.width;
    gh = rect.height;
    galaxy.width = gw * dpr;
    galaxy.height = gh * dpr;
    gtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildGalaxy(gw < 500 ? 1100 : 2200);
  }

  function project(x, y, z, spin, tilt, radius) {
    const cosS = Math.cos(spin);
    const sinS = Math.sin(spin);
    const rx = x * cosS - z * sinS;
    const rz = x * sinS + z * cosS;
    const ry = y * Math.cos(tilt) - rz * Math.sin(tilt);
    const depth = y * Math.sin(tilt) + rz * Math.cos(tilt);
    const scale = 3.2 / (3.2 - depth);
    return { x: gw / 2 + rx * radius * scale, y: gh / 2 + ry * radius * scale, scale, depth };
  }

  function drawGalaxy(now) {
    const t = reduceMotion ? 0 : now / 1000;
    const radius = Math.min(gw * 0.355, gh * 0.5);
    const tilt = -0.62 + pointer.y * 0.14;
    const spin = t * 0.09 + pointer.x * 0.35;
    const intro = reduceMotion ? 1 : Math.min(1, (now - started) / 1800);
    const grow = 1 - (1 - intro) ** 3;

    gtx.clearRect(0, 0, gw, gh);
    gtx.globalCompositeOperation = 'lighter';

    const core = gtx.createRadialGradient(gw / 2, gh / 2, 0, gw / 2, gh / 2, radius * 0.6);
    core.addColorStop(0, 'rgba(255,236,200,0.55)');
    core.addColorStop(0.25, 'rgba(150,120,255,0.24)');
    core.addColorStop(1, 'rgba(90,70,220,0)');
    gtx.fillStyle = core;
    gtx.fillRect(0, 0, gw, gh);

    for (const p of particles) {
      const q = project(p.x * grow, p.y * grow, p.z * grow, spin, tilt, radius);
      const s = p.size * q.scale;
      gtx.globalAlpha = Math.max(0.15, Math.min(1, 0.62 + q.depth * 0.4));
      gtx.drawImage(sprites[p.tone], q.x - s / 2, q.y - s / 2, s, s);
    }

    gtx.globalCompositeOperation = 'source-over';
    gtx.globalAlpha = 0.16;
    gtx.strokeStyle = '#9fb4ff';
    gtx.lineWidth = 1;
    gtx.beginPath();
    for (let i = 0; i <= 90; i++) {
      const a = (i / 90) * Math.PI * 2;
      const q = project(Math.cos(a) * 1.08, 0, Math.sin(a) * 1.08, 0, tilt, radius);
      if (i === 0) gtx.moveTo(q.x, q.y);
      else gtx.lineTo(q.x, q.y);
    }
    gtx.stroke();

    const fontSize = gw < 500 ? 10.5 : 12;
    gtx.font = `700 ${fontSize}px Manrope, "Segoe UI", sans-serif`;
    gtx.textBaseline = 'middle';
    const moons = satellites.map((name, i) => {
      const a = (i / satellites.length) * Math.PI * 2 + t * 0.2;
      return { name, ...project(Math.cos(a) * 1.08, 0, Math.sin(a) * 1.08, 0, tilt, radius) };
    }).sort((a, b) => a.depth - b.depth);

    for (const m of moons) {
      const textWidth = gtx.measureText(m.name).width;
      const w = textWidth + 30;
      const h = fontSize + 14;
      const x = Math.max(2, Math.min(gw - w - 2, m.x - w / 2));
      const y = m.y - h / 2;
      gtx.globalAlpha = Math.max(0.3, Math.min(1, 0.72 + m.depth * 0.45)) * grow;
      gtx.fillStyle = 'rgba(14,17,40,0.92)';
      gtx.strokeStyle = 'rgba(160,180,255,0.45)';
      gtx.beginPath();
      if (gtx.roundRect) gtx.roundRect(x, y, w, h, h / 2);
      else gtx.rect(x, y, w, h);
      gtx.fill();
      gtx.stroke();
      gtx.fillStyle = '#38e1ff';
      gtx.beginPath();
      gtx.arc(x + 12, y + h / 2, 3.2, 0, Math.PI * 2);
      gtx.fill();
      gtx.fillStyle = '#eef1ff';
      gtx.fillText(m.name, x + 20, y + h / 2 + 0.5);
    }
    gtx.globalAlpha = 1;
  }

  /* ---------- Animation loop ---------- */
  let heroVisible = true;
  new IntersectionObserver(([entry]) => { heroVisible = entry.isIntersecting; }).observe(galaxy);

  function frame(now) {
    pointer.x += (pointer.tx - pointer.x) * 0.05;
    pointer.y += (pointer.ty - pointer.y) * 0.05;
    drawSky(now);
    if (heroVisible) drawGalaxy(now);
    requestAnimationFrame(frame);
  }

  function resize() {
    sizeSky();
    sizeGalaxy();
    if (reduceMotion) {
      drawSky(performance.now());
      drawGalaxy(performance.now());
    }
  }

  // Mobile browsers fire resize when the address bar slides, so only react to real width changes.
  let lastWidth = innerWidth;
  let lastHeight = innerHeight;
  addEventListener('resize', () => {
    if (innerWidth === lastWidth && Math.abs(innerHeight - lastHeight) < 140) return;
    lastWidth = innerWidth;
    lastHeight = innerHeight;
    resize();
  });

  resize();
  if (!reduceMotion) requestAnimationFrame(frame);

  // Web fonts and layout shifts can change the hero size after first paint.
  new ResizeObserver(() => {
    const rect = galaxy.getBoundingClientRect();
    if (Math.abs(rect.width - gw) < 3 && Math.abs(rect.height - gh) < 3) return;
    sizeGalaxy();
    if (reduceMotion) drawGalaxy(performance.now());
  }).observe(galaxy);

  /* ---------- Typewriter headline ---------- */
  const rotator = document.getElementById('rotator');
  const phrases = ['AI agents', 'business automation', 'ERP & CRM platforms', 'SaaS products', 'fast websites'];
  if (!reduceMotion) {
    let index = 0;
    let length = phrases[0].length;
    let deleting = true;
    const tick = () => {
      length += deleting ? -1 : 1;
      rotator.textContent = phrases[index].slice(0, length);
      let delay = deleting ? 32 : 62;
      if (!deleting && length === phrases[index].length) {
        deleting = true;
        delay = 1900;
      } else if (deleting && length === 0) {
        deleting = false;
        index = (index + 1) % phrases.length;
        delay = 260;
      }
      setTimeout(tick, delay);
    };
    setTimeout(tick, 2400);
  }

  /* ---------- Reveal on scroll ---------- */
  const revealer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('in');
      revealer.unobserve(entry.target);
    }
  }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
  document.querySelectorAll('.reveal').forEach((el) => revealer.observe(el));

  /* ---------- Card tilt and spotlight ---------- */
  if (!reduceMotion && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.querySelectorAll('.card').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        card.style.setProperty('--mx', `${px * 100}%`);
        card.style.setProperty('--my', `${py * 100}%`);
        card.style.setProperty('--ry', `${(px - 0.5) * 7}deg`);
        card.style.setProperty('--rx', `${(0.5 - py) * 7}deg`);
      });
      card.addEventListener('pointerleave', () => {
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
      });
    });
  }

  /* ---------- Project filters ---------- */
  const filters = document.querySelectorAll('.filters button');
  const cards = document.querySelectorAll('.card');
  document.getElementById('project-count').textContent = cards.length + 1; // grid cards + flagship
  filters.forEach((button) => {
    button.addEventListener('click', () => {
      const wanted = button.dataset.filter;
      filters.forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
      cards.forEach((card) => {
        card.hidden = wanted !== 'all' && !card.dataset.cat.split(' ').includes(wanted);
        if (!card.hidden) card.classList.add('in');
      });
    });
  });

  /* ---------- Menu, progress, copy, year ---------- */
  const menuButton = document.querySelector('.menu-btn');
  const menu = document.getElementById('menu');
  const setMenu = (open) => {
    menu.classList.toggle('open', open);
    menuButton.setAttribute('aria-expanded', String(open));
  };
  menuButton.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

  const progress = document.getElementById('progress');
  const updateProgress = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    progress.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
  };
  addEventListener('scroll', updateProgress, { passive: true });
  updateProgress();

  const copyButton = document.querySelector('.copy');
  copyButton.addEventListener('click', async () => {
    const original = `Copy ${copyButton.dataset.copy}`;
    try {
      await navigator.clipboard.writeText(copyButton.dataset.copy);
      copyButton.textContent = 'Email copied';
    } catch {
      copyButton.textContent = copyButton.dataset.copy;
    }
    setTimeout(() => { copyButton.textContent = original; }, 2200);
  });

  document.getElementById('year').textContent = new Date().getFullYear();
})();
