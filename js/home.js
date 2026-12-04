/* =========================================================
   ORBITA — home.js
   Главная: обратный отсчёт до старта, «полёт» ракеты по маршруту
   при прокрутке с приборной панелью высоты, параллакс планеты.
   ========================================================= */
(function () {
  'use strict';

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pad = (n) => String(n).padStart(2, '0');

  /* ---------- Обратный отсчёт ----------
     Старт миссии — 12 апреля (День космонавтики) в 09:00 по Астане (UTC+5).
     Если дата в этом году уже прошла, берём следующий год. */
  const countdown = document.querySelector('[data-countdown]');
  if (countdown) {
    const now = new Date();
    let target = new Date(Date.UTC(now.getUTCFullYear(), 3, 12, 4, 0, 0));
    if (target <= now) target = new Date(Date.UTC(now.getUTCFullYear() + 1, 3, 12, 4, 0, 0));

    const dateEl = countdown.querySelector('[data-cd-date]');
    if (dateEl) {
      dateEl.textContent = target.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Almaty' });
    }

    const cells = {
      d: countdown.querySelector('[data-cd="d"]'),
      h: countdown.querySelector('[data-cd="h"]'),
      m: countdown.querySelector('[data-cd="m"]'),
      s: countdown.querySelector('[data-cd="s"]')
    };

    const setCell = (el, value) => {
      if (!el || el.textContent === value) return;
      el.textContent = value;
      if (!reduced) {
        el.classList.remove('is-tick');
        void el.offsetWidth;
        el.classList.add('is-tick');
      }
    };

    const tick = () => {
      let diff = Math.max(0, target - Date.now());
      const days = Math.floor(diff / 86400000); diff %= 86400000;
      const hours = Math.floor(diff / 3600000); diff %= 3600000;
      const minutes = Math.floor(diff / 60000); diff %= 60000;
      const seconds = Math.floor(diff / 1000);
      setCell(cells.d, String(days));
      setCell(cells.h, pad(hours));
      setCell(cells.m, pad(minutes));
      setCell(cells.s, pad(seconds));
    };
    tick();
    setInterval(tick, 1000);
  }

  /* ---------- Маршрут полёта: ракета движется при прокрутке ---------- */
  const track = document.querySelector('[data-route]');
  const hud = document.querySelector('[data-altimeter]');

  if (track) {
    const steps = Array.from(track.querySelectorAll('[data-alt]'));
    const hudValue = hud && hud.querySelector('[data-alt-value]');
    const hudStage = hud && hud.querySelector('[data-alt-stage]');
    let points = [];
    let trackTop = 0;
    let trackHeight = 0;
    let ticking = false;

    // Высоты отличаются в миллионы раз, поэтому интерполируем по логарифму
    const logLerp = (a, b, t) => {
      const la = Math.log10(a + 1);
      const lb = Math.log10(b + 1);
      return Math.pow(10, la + (lb - la) * t) - 1;
    };

    const formatAlt = (km) => {
      if (km >= 1e6) return (km / 1e6).toLocaleString('ru-RU', { maximumFractionDigits: 1 }) + ' млн км';
      return Math.round(km).toLocaleString('ru-RU') + ' км';
    };

    function measure() {
      const rect = track.getBoundingClientRect();
      trackTop = rect.top + window.scrollY;
      trackHeight = track.offsetHeight;
      points = steps.map((step) => {
        const r = step.getBoundingClientRect();
        return {
          y: r.top + window.scrollY - trackTop + r.height / 2,
          alt: Number(step.dataset.alt),
          stage: step.dataset.stage
        };
      });
    }

    function update() {
      ticking = false;
      if (!points.length) return;

      // «Точка взгляда» — чуть ниже середины экрана
      const anchor = window.scrollY + window.innerHeight * 0.55 - trackTop;
      const y = Math.max(0, Math.min(trackHeight, anchor));
      track.style.setProperty('--route-y', y.toFixed(1) + 'px');
      track.style.setProperty('--route-p', (y / trackHeight).toFixed(4));

      const first = points[0];
      const last = points[points.length - 1];
      let alt = first.alt;
      let stage = first.stage;

      if (y >= last.y) {
        alt = last.alt;
        stage = last.stage;
      } else if (y > first.y) {
        for (let i = 0; i < points.length - 1; i++) {
          const a = points[i];
          const b = points[i + 1];
          if (y >= a.y && y < b.y) {
            const t = (y - a.y) / (b.y - a.y);
            alt = logLerp(a.alt, b.alt, t);
            stage = t > 0.6 ? `${a.stage} → ${b.stage}` : a.stage;
            break;
          }
        }
      }

      steps.forEach((step, i) => step.classList.toggle('is-passed', y >= points[i].y - 2));

      if (hud) {
        hudValue.textContent = formatAlt(alt);
        hudStage.textContent = stage;
        const r = track.getBoundingClientRect();
        hud.classList.toggle('is-visible', r.top < window.innerHeight * 0.5 && r.bottom > window.innerHeight * 0.6);
      }
    }

    const requestUpdate = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };

    const remeasure = () => { measure(); update(); };

    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', remeasure);
    window.addEventListener('load', remeasure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(remeasure);
    remeasure();
  }

  /* ---------- Параллакс планеты за курсором ---------- */
  const parallax = document.querySelector('[data-parallax]');
  if (parallax && !reduced && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    window.addEventListener('pointermove', (e) => {
      parallax.style.setProperty('--mx', (e.clientX / window.innerWidth - 0.5).toFixed(3));
      parallax.style.setProperty('--my', (e.clientY / window.innerHeight - 0.5).toFixed(3));
    }, { passive: true });
  }
})();
