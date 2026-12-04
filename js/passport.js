/* =========================================================
   ORBITA — passport.js
   Авторская фишка: «Космический паспорт». За каждый раздел сайта
   и за пройденный тест пользователь получает штамп. Собрал все 6 —
   получил промокод на скидку при бронировании.
   Прогресс хранится в localStorage.
   ========================================================= */
(function () {
  'use strict';

  const O = window.Orbita;
  if (!O) return;

  const KEY = 'orbita-passport';
  const PROMO = 'STARDUST10';

  const ICONS = {
    earth: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/></svg>',
    planet: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="5.5"/><path d="M5.2 15.6C2.6 17.7 1.6 19.5 2.4 20.3c1.3 1.3 6.6-1.7 11.7-6.8s8.1-10.4 6.8-11.7c-.8-.8-2.6.2-4.7 2.8"/></svg>',
    helmet: '<svg viewBox="0 0 24 24"><circle cx="12" cy="11" r="8"/><rect x="7" y="8" width="10" height="6.5" rx="3.2"/><path d="M8.5 19v2.5h7V19"/></svg>',
    star: '<svg viewBox="0 0 24 24"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>',
    ticket: '<svg viewBox="0 0 24 24"><path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v8a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2z"/><path d="M9 6v12" stroke-dasharray="2 2"/></svg>',
    rocket: '<svg viewBox="0 0 24 24"><path d="M12 2.5c3 2.8 4.2 6.6 4 10.8l-2 3.2h-4l-2-3.2C7.8 9.1 9 5.3 12 2.5z"/><circle cx="12" cy="9.5" r="1.6"/><path d="m8.2 13.4-3 3 3.2.8M15.8 13.4l3 3-3.2.8M10.5 19.5 12 22l1.5-2.5"/></svg>'
  };

  const STAMPS = [
    { id: 'home',         title: 'Главная',      hint: 'Загляните на главную',           icon: 'earth' },
    { id: 'destinations', title: 'Направления',  hint: 'Изучите направления',            icon: 'planet' },
    { id: 'training',     title: 'Подготовка',   hint: 'Откройте раздел подготовки',     icon: 'helmet' },
    { id: 'quiz',         title: 'Тест пройден', hint: 'Пройдите тест на готовность',    icon: 'star' },
    { id: 'booking',      title: 'Бронирование', hint: 'Загляните в бронирование',       icon: 'ticket' },
    { id: 'about',        title: 'О нас',        hint: 'Познакомьтесь с командой',       icon: 'rocket' }
  ];

  let state = O.storage.get(KEY, {});
  if (typeof state !== 'object' || state === null) state = {};

  const earnedCount = () => STAMPS.filter((s) => state[s.id]).length;
  const isComplete = () => earnedCount() === STAMPS.length;

  /* ---------- Разметка модального окна (одна на все страницы) ---------- */
  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.id = 'passport-modal';
  modal.setAttribute('aria-hidden', 'true');
  modal.innerHTML = `
    <div class="modal-backdrop" data-modal-close></div>
    <div class="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="passport-title">
      <button class="icon-btn modal-close" type="button" data-modal-close aria-label="Закрыть">
        <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>
      </button>
      <p class="eyebrow">Космический паспорт</p>
      <h2 id="passport-title">Ваши штампы</h2>
      <p class="text-muted">Исследуйте сайт: за каждый раздел и пройденный тест ставим штамп. Соберите все шесть — и получите промокод на скидку 10&nbsp;% при бронировании.</p>
      <div class="passport-progress" aria-hidden="true"><span data-passport-bar></span></div>
      <ul class="stamps" data-stamps></ul>
      <div class="passport-reward" data-passport-reward hidden>
        <b>Паспорт заполнен!</b> Ваш промокод: <code>${PROMO}</code><br>
        <span class="text-muted">Введите его на странице бронирования.</span>
      </div>
      <div class="passport-footer">
        <span data-passport-summary></span>
        <button class="text-btn" type="button" data-passport-reset>Сбросить прогресс</button>
      </div>
    </div>`;
  modal.inert = true;
  document.body.appendChild(modal);

  const listEl = modal.querySelector('[data-stamps]');
  const barEl = modal.querySelector('[data-passport-bar]');
  const rewardEl = modal.querySelector('[data-passport-reward]');
  const summaryEl = modal.querySelector('[data-passport-summary]');

  function formatDate(ts) {
    return new Date(ts).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
  }

  function renderList() {
    let i = 0;
    listEl.innerHTML = STAMPS.map((s) => {
      const earned = Boolean(state[s.id]);
      return `
        <li class="stamp${earned ? ' is-earned' : ''}" style="--i:${earned ? i++ : 0}">
          <span class="stamp-seal">${ICONS[s.icon]}</span>
          <b>${s.title}</b>
          <small>${earned ? 'получен ' + formatDate(state[s.id]) : s.hint}</small>
        </li>`;
    }).join('');
  }

  function renderCounters() {
    const n = earnedCount();
    document.querySelectorAll('[data-passport-count]').forEach((el) => { el.textContent = `${n}/${STAMPS.length}`; });
    barEl.style.setProperty('--progress', (n / STAMPS.length) * 100 + '%');
    summaryEl.textContent = `Собрано ${n} из ${STAMPS.length}`;
    rewardEl.hidden = !isComplete();
  }

  function render() {
    renderList();
    renderCounters();
  }

  function bumpButtons() {
    document.querySelectorAll('[data-modal-open="passport-modal"]').forEach((btn) => {
      btn.classList.remove('is-bump');
      void btn.offsetWidth; // перезапуск анимации
      btn.classList.add('is-bump');
    });
  }

  /* ---------- Публичные функции ---------- */
  function earn(id) {
    const stamp = STAMPS.find((s) => s.id === id);
    if (!stamp || state[id]) return false;
    state[id] = Date.now();
    O.storage.set(KEY, state);
    render();
    bumpButtons();
    O.toast(`
      <span class="toast-icon">${ICONS[stamp.icon]}</span>
      <div><b>Новый штамп: ${stamp.title}</b><span>Космический паспорт · ${earnedCount()}/${STAMPS.length}</span></div>`);
    if (isComplete()) {
      setTimeout(() => {
        O.toast(`
          <span class="toast-icon">${ICONS.star}</span>
          <div><b>Паспорт заполнен!</b><span>Промокод ${PROMO} — скидка 10&nbsp;%</span></div>`, 6000);
      }, 900);
    }
    return true;
  }

  modal.querySelector('[data-passport-reset]').addEventListener('click', () => {
    state = {};
    O.storage.set(KEY, state);
    render();
  });

  // Перерисовываем список при открытии — штампы «ставятся» с анимацией
  modal.addEventListener('modal:open', renderList);

  render();

  // Штамп за посещение текущей страницы (с небольшой задержкой, чтобы его заметили)
  const page = document.body.dataset.page;
  if (page && !O.staticMode) setTimeout(() => earn(page), 1400);

  O.passport = { earn, isComplete, has: (id) => Boolean(state[id]), PROMO };
})();
