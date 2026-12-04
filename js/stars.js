/* =========================================================
   ORBITA — stars.js
   Анимированный звёздный фон на canvas: мерцание, параллакс
   при прокрутке (дальние звёзды движутся медленнее ближних)
   и редкие падающие звёзды. Цвет берётся из CSS-переменной --star.
   ========================================================= */
(function () {
  'use strict';

  const canvas = document.querySelector('[data-stars]');
  if (!canvas || !canvas.getContext) return;

  const ctx = canvas.getContext('2d');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;

  let width = 0;
  let height = 0;
  let stars = [];
  let color = '255,255,255';
  let alphaScale = 1;
  let meteor = null;
  let nextMeteorAt = 2500;
  let rafId = 0;

  function readTheme() {
    color = getComputedStyle(root).getPropertyValue('--star').trim() || '255,255,255';
    alphaScale = root.dataset.theme === 'light' ? 0.45 : 1;
  }

  function createStars() {
    const count = Math.min(Math.round((width * height) / 3600), 420);
    stars = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      depth: Math.random() * 0.85 + 0.15,     // 0.15 — далеко, 1 — близко
      radius: Math.random() * 1.2 + 0.3,
      phase: Math.random() * Math.PI * 2,
      speed: Math.random() * 1.4 + 0.4
    }));
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    createStars();
    if (reduced) draw(0);
  }

  function drawMeteor(time) {
    if (!meteor && time > nextMeteorAt) {
      meteor = {
        x: width * (0.35 + Math.random() * 0.6),
        y: height * Math.random() * 0.35,
        start: time,
        length: 110 + Math.random() * 90
      };
    }
    if (!meteor) return;

    const duration = 950;
    const p = (time - meteor.start) / duration;
    if (p >= 1) {
      meteor = null;
      nextMeteorAt = time + 5000 + Math.random() * 7000;
      return;
    }
    const dirX = -0.87;
    const dirY = 0.49;
    const headX = meteor.x + dirX * 420 * p;
    const headY = meteor.y + dirY * 420 * p;
    const tailX = headX - dirX * meteor.length;
    const tailY = headY - dirY * meteor.length;
    const fade = Math.sin(p * Math.PI) * alphaScale;

    const gradient = ctx.createLinearGradient(headX, headY, tailX, tailY);
    gradient.addColorStop(0, `rgba(${color},${fade})`);
    gradient.addColorStop(1, `rgba(${color},0)`);
    ctx.strokeStyle = gradient;
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(headX, headY);
    ctx.lineTo(tailX, tailY);
    ctx.stroke();
  }

  function draw(time) {
    ctx.clearRect(0, 0, width, height);
    const scroll = window.scrollY;

    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      // Параллакс: чем ближе звезда, тем быстрее «уплывает» при прокрутке
      const y = (((s.y - scroll * s.depth * 0.12) % height) + height) % height;
      const twinkle = reduced ? 0.8 : 0.5 + 0.5 * Math.sin(time * 0.001 * s.speed + s.phase);
      const alpha = (0.3 + 0.7 * twinkle) * s.depth * alphaScale;
      ctx.fillStyle = `rgba(${color},${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x, y, s.radius * (0.6 + s.depth * 0.7), 0, Math.PI * 2);
      ctx.fill();
    }

    if (!reduced) drawMeteor(time);
  }

  function loop(time) {
    draw(time);
    rafId = requestAnimationFrame(loop);
  }

  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 150);
  });

  document.addEventListener('themechange', () => {
    readTheme();
    if (reduced) draw(0);
  });

  if (reduced) {
    // Без анимации: статичное небо, перерисовываем только при прокрутке
    window.addEventListener('scroll', () => draw(0), { passive: true });
  }

  readTheme();
  resize();
  if (!reduced) rafId = requestAnimationFrame(loop);
})();
