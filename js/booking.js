/* =========================================================
   ORBITA — booking.js
   Калькулятор стоимости: тур, дата, пассажиры, опции, промокод.
   Итог пересчитывается сразу и «докручивается» анимацией.
   Форма заявки проверяется через form.js.
   ========================================================= */
(function () {
  'use strict';

  const O = window.Orbita;
  const reduced = O ? O.reducedMotion : false;
  const calc = document.querySelector('[data-calc]');
  if (!calc) return;

  const PROMO_CODES = { STARDUST10: 10 };   // код из «Космического паспорта»
  const GROUP_DISCOUNT = 5;                  // % от трёх пассажиров
  const MAX_PAX = 4;

  const tourInputs = Array.from(calc.querySelectorAll('input[name="tour"]'));
  const optionInputs = Array.from(calc.querySelectorAll('input[name="option"]'));
  const dateSelect = calc.querySelector('[data-date]');
  const seatsEl = calc.querySelector('[data-seats]');
  const paxValue = calc.querySelector('[data-pax-value]');
  const paxBtns = Array.from(calc.querySelectorAll('[data-pax]'));
  const evaInput = calc.querySelector('input[value="eva"]');
  const evaNote = calc.querySelector('[data-eva-note]');
  const evaNoteText = evaNote.textContent;

  const sumTour = document.querySelector('[data-sum-tour]');
  const sumDate = document.querySelector('[data-sum-date]');
  const sumLines = document.querySelector('[data-sum-lines]');
  const sumTotal = document.querySelector('[data-sum-total]');
  const promoForm = document.querySelector('[data-promo]');
  const promoInput = document.querySelector('[data-promo-input]');
  const promoMsg = document.querySelector('[data-promo-msg]');

  const state = { pax: 1, promo: null };
  let shownTotal = 0;
  let totalAnim = 0;

  const money = (v) => '$' + Math.round(v).toLocaleString('ru-RU');

  /* ---------- Даты старта: ближайшее 12 апреля и ещё три старта через 10 недель ---------- */
  (function fillDates() {
    const now = new Date();
    let first = new Date(now.getFullYear(), 3, 12);
    if (first <= now) first = new Date(now.getFullYear() + 1, 3, 12);
    const seats = [4, 6, 2, 5];
    for (let i = 0; i < 4; i++) {
      const d = new Date(first);
      d.setDate(d.getDate() + i * 70);
      const option = document.createElement('option');
      option.value = d.toISOString().slice(0, 10);
      option.dataset.seats = seats[i];
      option.textContent = d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
      dateSelect.appendChild(option);
    }
  })();

  /* ---------- Тур из адреса: booking.html?tour=flyby ---------- */
  const fromUrl = new URLSearchParams(location.search).get('tour');
  const preset = tourInputs.find((input) => input.value === fromUrl);
  if (preset) preset.checked = true;

  /* ---------- Расчёт ---------- */
  function compute() {
    const tour = tourInputs.find((i) => i.checked);
    const tourName = tour.closest('.tour-option').querySelector('b').textContent;
    const base = Number(tour.dataset.price);
    const lines = [];

    lines.push([`${tourName} × ${state.pax}`, base * state.pax]);
    let subtotal = base * state.pax;

    optionInputs.forEach((input) => {
      if (!input.checked || input.disabled) return;
      const perPax = input.dataset.per === 'pax';
      const unit = input.dataset.percent ? base * Number(input.dataset.percent) / 100 : Number(input.dataset.price);
      const amount = unit * (perPax ? state.pax : 1);
      lines.push([input.dataset.label + (perPax && state.pax > 1 ? ` × ${state.pax}` : ''), amount]);
      subtotal += amount;
    });

    let total = subtotal;
    if (state.pax >= 3) {
      const discount = subtotal * GROUP_DISCOUNT / 100;
      lines.push([`Скидка группе −${GROUP_DISCOUNT}%`, -discount, true]);
      total -= discount;
    }
    if (state.promo) {
      const discount = total * PROMO_CODES[state.promo] / 100;
      lines.push([`Промокод ${state.promo} −${PROMO_CODES[state.promo]}%`, -discount, true]);
      total -= discount;
    }
    return { tour, tourName, lines, total };
  }

  function animateTotal(target) {
    cancelAnimationFrame(totalAnim);
    if (reduced) {
      shownTotal = target;
      sumTotal.textContent = money(target);
      return;
    }
    const from = shownTotal;
    const start = performance.now();
    const step = (now) => {
      const p = Math.min((now - start) / 600, 1);
      shownTotal = from + (target - from) * (1 - Math.pow(1 - p, 3));
      sumTotal.textContent = money(shownTotal);
      if (p < 1) totalAnim = requestAnimationFrame(step);
    };
    totalAnim = requestAnimationFrame(step);
  }

  function render() {
    const { tour, tourName, lines, total } = compute();

    // Выход в открытый космос невозможен в суборбитальном полёте
    const noEva = tour.value === 'karman';
    evaInput.disabled = noEva;
    if (noEva) evaInput.checked = false;
    evaNote.textContent = noEva ? 'Недоступно для суборбитального полёта' : evaNoteText;

    // Пассажиры не могут превышать число свободных мест
    const seats = Number(dateSelect.selectedOptions[0].dataset.seats);
    const maxPax = Math.min(MAX_PAX, seats);
    if (state.pax > maxPax) state.pax = maxPax;
    paxValue.textContent = state.pax;
    paxBtns[0].disabled = state.pax <= 1;
    paxBtns[1].disabled = state.pax >= maxPax;
    seatsEl.textContent = `Свободно мест: ${seats}`;

    sumTour.textContent = tourName;
    sumDate.textContent = `Старт ${dateSelect.selectedOptions[0].textContent} · Байконур`;
    sumLines.innerHTML = lines.map(([label, amount, isDiscount]) => `
      <li${isDiscount ? ' class="is-discount"' : ''}><span>${label}</span><span>${amount < 0 ? '−' : ''}${money(Math.abs(amount))}</span></li>`).join('');
    animateTotal(total);
  }

  /* ---------- События ---------- */
  calc.addEventListener('change', render);

  paxBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.pax += Number(btn.dataset.pax);
      paxValue.classList.remove('is-bump');
      void paxValue.offsetWidth;
      paxValue.classList.add('is-bump');
      render();
    });
  });

  function applyPromo(code) {
    const clean = code.trim().toUpperCase();
    promoMsg.className = 'promo-msg';
    if (!clean) {
      state.promo = null;
      promoMsg.textContent = '';
    } else if (PROMO_CODES[clean]) {
      state.promo = clean;
      promoInput.value = clean;
      promoMsg.classList.add('is-ok');
      promoMsg.textContent = `Промокод применён: скидка ${PROMO_CODES[clean]}%`;
    } else {
      state.promo = null;
      promoMsg.classList.add('is-error');
      promoMsg.textContent = 'Такого промокода нет. Соберите все штампы в космическом паспорте — и получите свой.';
    }
    render();
  }

  promoForm.addEventListener('submit', (e) => {
    e.preventDefault();
    applyPromo(promoInput.value);
  });

  // Если паспорт заполнен — подсказываем промокод
  if (O && O.passport && O.passport.isComplete()) {
    promoMsg.innerHTML = 'У вас есть промокод из паспорта. <button type="button" data-use-promo>Применить</button>';
    promoMsg.querySelector('[data-use-promo]').addEventListener('click', () => applyPromo(O.passport.PROMO));
  }

  render();

  /* ---------- Форма заявки ---------- */
  const form = document.querySelector('[data-booking-form]');
  const nameInput = form.querySelector('[name="name"]');
  nameInput.dataset.words = '2';

  window.OrbitaForms.attach(form, {
    onSuccess(data) {
      const { tourName, total } = compute();
      const number = 'ORB-' + String(Date.now()).slice(-6);
      document.querySelector('[data-success-number]').textContent = number;
      document.querySelector('[data-success-text]').textContent =
        `${data.name.split(' ')[0]}, мы получили заявку на тур «${tourName}» (${dateSelect.selectedOptions[0].textContent}, ${money(total)}). ` +
        `Менеджер свяжется с вами по номеру ${data.phone} в течение суток.`;
      O.openModal('success-modal');
    }
  });
})();
