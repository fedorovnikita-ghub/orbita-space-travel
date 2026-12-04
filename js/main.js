/* =========================================================
   ORBITA — main.js
   Общий скрипт для всех страниц: шапка, меню, тема, появление
   при прокрутке, анимация текста, модальные окна, уведомления,
   счётчики и объёмные карточки.
   ========================================================= */
(function () {
  'use strict';

  const root = document.documentElement;
  // В статичном режиме (?static, для импорта в Figma) ведём себя как при «уменьшить движение»
  const staticMode = root.classList.contains('is-static');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches || staticMode;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- Безопасная работа с localStorage ---------- */
  const storage = {
    get(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        return raw === null ? fallback : JSON.parse(raw);
      } catch (e) {
        return fallback;
      }
    },
    set(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* хранилище недоступно */ }
    }
  };

  /* ---------- Шапка, индикатор прокрутки, кнопка «Наверх» ---------- */
  const header = document.querySelector('[data-header]');
  const progressBar = document.querySelector('[data-scroll-progress]');
  const toTop = document.querySelector('[data-to-top]');
  let scrollTicking = false;

  function onScroll() {
    const y = window.scrollY;
    const max = root.scrollHeight - window.innerHeight;
    if (header) header.classList.toggle('is-scrolled', y > 20);
    if (progressBar) progressBar.style.setProperty('--p', max > 0 ? (y / max).toFixed(4) : 0);
    if (toTop) toTop.classList.toggle('is-visible', y > window.innerHeight);
    scrollTicking = false;
  }
  window.addEventListener('scroll', () => {
    if (!scrollTicking) {
      scrollTicking = true;
      requestAnimationFrame(onScroll);
    }
  }, { passive: true });
  onScroll();

  if (toTop) {
    toTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
    });
  }

  /* ---------- Мобильное меню ---------- */
  const burger = document.querySelector('[data-burger]');
  const nav = document.querySelector('[data-nav]');

  function setMenu(open) {
    if (!burger || !nav) return;
    nav.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    document.body.classList.toggle('menu-open', open);
  }

  if (burger && nav) {
    burger.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
    nav.addEventListener('click', (e) => {
      if (e.target.closest('a')) setMenu(false);
    });
    window.matchMedia('(min-width: 901px)').addEventListener('change', (e) => {
      if (e.matches) setMenu(false);
    });
  }

  /* ---------- Светлая / тёмная тема ----------
     Если браузер поддерживает View Transitions, новая тема «раскрывается»
     кругом от кнопки переключения. */
  const themeBtn = document.querySelector('[data-theme-toggle]');

  function updateThemeButton() {
    if (!themeBtn) return;
    const isLight = root.dataset.theme === 'light';
    themeBtn.setAttribute('aria-label', isLight ? 'Включить тёмную тему' : 'Включить светлую тему');
    themeBtn.setAttribute('aria-pressed', String(isLight));
  }

  function applyTheme(theme) {
    root.dataset.theme = theme;
    try { localStorage.setItem('orbita-theme', theme); } catch (e) { /* ничего */ }
    updateThemeButton();
    document.dispatchEvent(new CustomEvent('themechange', { detail: { theme } }));
  }

  function toggleTheme(x, y) {
    const next = root.dataset.theme === 'light' ? 'dark' : 'light';
    if (!document.startViewTransition || reducedMotion) {
      applyTheme(next);
      return;
    }
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    const transition = document.startViewTransition(() => applyTheme(next));
    transition.ready.then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 700, easing: 'cubic-bezier(.22, 1, .36, 1)', pseudoElement: '::view-transition-new(root)' }
      );
    }).catch(() => { /* переход прерван — тема уже применена */ });
  }

  if (themeBtn) {
    updateThemeButton();
    themeBtn.addEventListener('click', (e) => {
      const rect = themeBtn.getBoundingClientRect();
      const x = e.clientX || rect.left + rect.width / 2;
      const y = e.clientY || rect.top + rect.height / 2;
      toggleTheme(x, y);
    });
  }

  /* ---------- Анимация заголовков: разбиваем текст на слова ---------- */
  function splitWords(el) {
    let index = 0;
    const walk = (node) => {
      Array.from(node.childNodes).forEach((child) => {
        if (child.nodeType === Node.TEXT_NODE) {
          const frag = document.createDocumentFragment();
          // Делим только по обычным пробелам: неразрывный пробел (&nbsp;) склеивает слова
          child.textContent.split(/([ \t\n\r]+)/).forEach((part) => {
            if (!part) return;
            if (/^[ \t\n\r]+$/.test(part)) {
              frag.appendChild(document.createTextNode(' '));
              return;
            }
            const outer = document.createElement('span');
            const inner = document.createElement('span');
            outer.className = 'word';
            inner.className = 'word-inner';
            inner.style.setProperty('--w', index++);
            inner.textContent = part;
            outer.appendChild(inner);
            frag.appendChild(outer);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === Node.ELEMENT_NODE && child.tagName !== 'BR') {
          walk(child);
        }
      });
    };
    walk(el);
  }
  if (!reducedMotion) document.querySelectorAll('[data-split]').forEach(splitWords);

  /* ---------- Появление элементов при прокрутке ---------- */
  const revealEls = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window && !reducedMotion) {
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach((el) => revealObserver.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  /* ---------- Счётчики чисел ---------- */
  const counters = document.querySelectorAll('[data-count]');
  const formatCount = (el, n) => Math.round(n).toLocaleString('ru-RU') + (el.dataset.suffix || '');

  function countUp(el) {
    const target = parseFloat(el.dataset.count);
    const duration = 1800;
    const start = performance.now();
    const step = (now) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = formatCount(el, target * eased);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  if (counters.length && 'IntersectionObserver' in window && !reducedMotion) {
    const countObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          countUp(entry.target);
          countObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.6 });
    counters.forEach((el) => {
      el.textContent = formatCount(el, 0);
      countObserver.observe(el);
    });
  }

  /* ---------- Объёмные карточки: наклон за курсором ---------- */
  if (finePointer && !reducedMotion) {
    document.querySelectorAll('[data-tilt]').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        card.style.setProperty('--rx', ((0.5 - y) * 10).toFixed(2) + 'deg');
        card.style.setProperty('--ry', ((x - 0.5) * 12).toFixed(2) + 'deg');
        card.style.setProperty('--gx', (x * 100).toFixed(1) + '%');
        card.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
      });
      card.addEventListener('pointerleave', () => {
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
      });
    });
  }

  /* ---------- Модальные окна ---------- */
  let lastFocus = null;
  const focusableSelector = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

  function openModal(id) {
    const modal = typeof id === 'string' ? document.getElementById(id) : id;
    if (!modal) return;
    lastFocus = document.activeElement;
    modal.inert = false;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    modal.dispatchEvent(new CustomEvent('modal:open'));
    const target = modal.querySelector('[data-autofocus]') || modal.querySelector(focusableSelector);
    setTimeout(() => target && target.focus(), 60);
  }

  function closeModal(modal) {
    if (!modal || !modal.classList.contains('is-open')) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    modal.inert = true;
    if (!document.querySelector('.modal.is-open')) document.body.classList.remove('modal-open');
    modal.dispatchEvent(new CustomEvent('modal:close'));
    if (lastFocus) lastFocus.focus();
  }

  document.querySelectorAll('.modal').forEach((m) => { m.inert = true; });

  document.addEventListener('click', (e) => {
    const opener = e.target.closest('[data-modal-open]');
    if (opener) {
      e.preventDefault();
      openModal(opener.dataset.modalOpen);
      return;
    }
    const closer = e.target.closest('[data-modal-close]');
    if (closer) closeModal(closer.closest('.modal'));
  });

  document.addEventListener('keydown', (e) => {
    const openedModal = document.querySelector('.modal.is-open');
    if (e.key === 'Escape') {
      if (openedModal) closeModal(openedModal);
      else setMenu(false);
    }
    // Удерживаем фокус внутри открытого окна
    if (e.key === 'Tab' && openedModal) {
      const items = Array.from(openedModal.querySelectorAll(focusableSelector)).filter((el) => el.offsetParent !== null);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ---------- Всплывающие уведомления ---------- */
  let toastStack = null;

  function toast(html, duration = 4200) {
    if (!toastStack) {
      toastStack = document.createElement('div');
      toastStack.className = 'toast-stack';
      toastStack.setAttribute('role', 'status');
      toastStack.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastStack);
    }
    const item = document.createElement('div');
    item.className = 'toast';
    item.innerHTML = html;
    toastStack.appendChild(item);
    requestAnimationFrame(() => requestAnimationFrame(() => item.classList.add('is-visible')));
    setTimeout(() => {
      item.classList.remove('is-visible');
      setTimeout(() => item.remove(), 600);
    }, duration);
  }

  /* ---------- Аккордеон (открыт может быть только один пункт) ---------- */
  document.querySelectorAll('[data-accordion]').forEach((acc) => {
    const items = Array.from(acc.querySelectorAll('.acc-item'));
    items.forEach((item) => {
      const trigger = item.querySelector('.acc-trigger');
      trigger.addEventListener('click', () => {
        const willOpen = !item.classList.contains('is-open');
        items.forEach((other) => {
          other.classList.remove('is-open');
          other.querySelector('.acc-trigger').setAttribute('aria-expanded', 'false');
        });
        item.classList.toggle('is-open', willOpen);
        trigger.setAttribute('aria-expanded', String(willOpen));
      });
    });
  });

  /* ---------- Мелочи ---------- */
  document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });

  // SVG-анимации (SMIL) останавливаем, если пользователь просил меньше движения
  if (reducedMotion) {
    document.querySelectorAll('svg').forEach((svg) => svg.pauseAnimations && svg.pauseAnimations());
  }

  /* ---------- Общий доступ для других скриптов ---------- */
  window.Orbita = { storage, toast, openModal, closeModal, reducedMotion, finePointer, staticMode };
})();
