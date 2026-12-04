/* =========================================================
   ORBITA — training.js
   Вкладки программы (с управлением стрелками) и тест
   «Готовы ли вы к полёту?» с подбором тура.
   ========================================================= */
(function () {
  'use strict';

  const O = window.Orbita;
  const reduced = O ? O.reducedMotion : false;

  /* =========================================================
     Вкладки
     ========================================================= */
  const tabsRoot = document.querySelector('[data-tabs]');
  if (tabsRoot) {
    const tabs = Array.from(tabsRoot.querySelectorAll('[role="tab"]'));
    const list = tabsRoot.querySelector('[role="tablist"]');

    function select(index, focus = false) {
      tabs.forEach((tab, i) => {
        const active = i === index;
        const panel = document.getElementById(tab.getAttribute('aria-controls'));
        tab.setAttribute('aria-selected', String(active));
        tab.tabIndex = active ? 0 : -1;
        panel.hidden = !active;
        if (active && !reduced) {
          panel.classList.remove('is-entering');
          void panel.offsetWidth;
          panel.classList.add('is-entering');
        }
      });
      list.style.setProperty('--tab-index', index);
      if (focus) tabs[index].focus();
    }

    tabs.forEach((tab, i) => tab.addEventListener('click', () => select(i)));

    // Стрелки ←/→, Home/End — как в стандартных вкладках
    list.addEventListener('keydown', (e) => {
      const current = tabs.indexOf(document.activeElement);
      if (current < 0) return;
      let next = null;
      if (e.key === 'ArrowRight') next = (current + 1) % tabs.length;
      if (e.key === 'ArrowLeft') next = (current - 1 + tabs.length) % tabs.length;
      if (e.key === 'Home') next = 0;
      if (e.key === 'End') next = tabs.length - 1;
      if (next !== null) {
        e.preventDefault();
        select(next, true);
      }
    });
  }

  /* =========================================================
     Тест на готовность
     Каждый ответ даёт баллы по двум шкалам:
     ready — готовность к нагрузкам, far — насколько далеко хочется лететь.
     ========================================================= */
  const QUESTIONS = [
    {
      text: 'Как вы относитесь к американским горкам?',
      options: [
        { text: 'Обожаю — чем круче, тем лучше', ready: 3 },
        { text: 'Нормально, если недолго', ready: 2 },
        { text: 'Стараюсь обходить стороной', ready: 1 }
      ]
    },
    {
      text: 'Сколько времени вы готовы провести вдали от дома?',
      options: [
        { text: 'Пару дней — не больше', far: 1 },
        { text: 'Неделю-другую', far: 2 },
        { text: 'Хоть год, если там интересно', far: 3 }
      ]
    },
    {
      text: 'Как у вас со спортом?',
      options: [
        { text: 'Тренируюсь три раза в неделю и чаще', ready: 3 },
        { text: 'Бывает, когда есть время', ready: 2 },
        { text: 'Мой спорт — прогулки', ready: 1 }
      ]
    },
    {
      text: 'Маленькая каюта на несколько недель — это…',
      options: [
        { text: 'Уютно, как в палатке', ready: 3 },
        { text: 'Терпимо, привыкну', ready: 2 },
        { text: 'Тяжело, мне нужен простор', ready: 1 }
      ]
    },
    {
      text: 'Что вы больше всего хотите увидеть своими глазами?',
      options: [
        { text: 'Землю из иллюминатора', far: 1 },
        { text: 'Луну вблизи', far: 2 },
        { text: 'Другую планету', far: 3 }
      ]
    },
    {
      text: 'Сколько времени готовы потратить на подготовку?',
      options: [
        { text: 'Сколько нужно — хоть год', ready: 3 },
        { text: 'Месяц-полтора', ready: 2 },
        { text: 'Хочется побыстрее', ready: 1 }
      ]
    }
  ];

  const TOURS = {
    karman: { name: 'Прыжок Кармана', meta: '1 день · от $120 000' },
    orbit3: { name: 'Орбита‑3', meta: '3 дня · от $250 000' },
    flyby:  { name: 'Облёт Луны', meta: '8 дней · от $1,2 млн' },
    selena: { name: 'База «Селена»', meta: '21 день · от $2,8 млн' },
    phobos: { name: 'Фобос и Деймос', meta: '11 месяцев · от $3,6 млн' },
    ares:   { name: 'Экспедиция «Арес‑1»', meta: '14 месяцев · от $4,9 млн' }
  };

  const LEVELS = [
    { min: 0,  label: 'Стажёр',          title: 'Начнём с короткого прыжка',  text: 'Космос — это ваше, но торопиться не стоит. Короткий полёт даст почувствовать невесомость без долгой подготовки.' },
    { min: 50, label: 'Кандидат',        title: 'Вы почти готовы',            text: 'Нагрузки вас не пугают, а шесть недель подготовки закроют остальное. Можно смело выбирать полноценный полёт.' },
    { min: 80, label: 'Будущий астронавт', title: 'Хоть сейчас на старт',     text: 'Выносливость, терпение и любопытство — всё, что нужно для дальнего полёта. Инструкторы будут рады такому слушателю.' }
  ];

  const quiz = document.querySelector('[data-quiz]');
  if (!quiz) return;

  const el = (sel) => quiz.querySelector(sel);
  const questionScreen = el('[data-quiz-question]');
  const resultScreen = el('[data-quiz-result]');
  const body = el('.quiz-body');
  const stepEl = el('[data-quiz-step]');
  const barEl = el('[data-quiz-bar]');
  const textEl = el('[data-quiz-text]');
  const optionsEl = el('[data-quiz-options]');
  const backBtn = el('[data-quiz-back]');
  const lastEl = document.querySelector('[data-quiz-last]');

  const KEY = 'orbita-quiz';
  let current = 0;
  let answers = [];
  let busy = false;

  function renderQuestion(direction = 1) {
    const q = QUESTIONS[current];
    stepEl.textContent = `Вопрос ${current + 1} из ${QUESTIONS.length}`;
    barEl.style.setProperty('--progress', (current / QUESTIONS.length) * 100 + '%');
    textEl.textContent = q.text;
    optionsEl.innerHTML = q.options.map((opt, i) => `
      <button class="quiz-option${answers[current] === i ? ' is-selected' : ''}" type="button" data-option="${i}" aria-pressed="${answers[current] === i}">
        <span class="quiz-option-key">${String.fromCharCode(65 + i)}</span>${opt.text}
      </button>`).join('');
    backBtn.hidden = current === 0;

    if (!reduced) {
      body.classList.remove('is-leaving', 'is-entering', 'is-back');
      void body.offsetWidth;
      body.classList.add('is-entering');
      if (direction < 0) body.classList.add('is-back');
    }
  }

  function goTo(index, direction) {
    if (reduced) {
      current = index;
      renderQuestion(direction);
      return;
    }
    busy = true;
    body.classList.remove('is-entering', 'is-back');
    body.classList.add('is-leaving');
    setTimeout(() => {
      current = index;
      renderQuestion(direction);
      busy = false;
    }, 260);
  }

  function computeResult() {
    let ready = 0;
    let far = 0;
    answers.forEach((optIndex, qIndex) => {
      const opt = QUESTIONS[qIndex].options[optIndex];
      ready += opt.ready || 0;
      far += opt.far || 0;
    });
    // ready: 4…12, far: 2…6 → проценты готовности
    const percent = Math.round(((ready - 4) / 8) * 80 + 20);

    let tour;
    if (ready <= 6) tour = 'karman';
    else if (far <= 3) tour = 'orbit3';
    else if (far === 4) tour = 'flyby';
    else if (far === 5) tour = ready >= 10 ? 'selena' : 'flyby';
    else tour = ready >= 11 ? 'ares' : 'phobos';

    const level = LEVELS.filter((l) => percent >= l.min).pop();
    return { percent, tour, level };
  }

  function showResult(result, animate = true) {
    questionScreen.hidden = true;
    resultScreen.hidden = false;
    barEl.style.setProperty('--progress', '100%');

    const tour = TOURS[result.tour];
    el('[data-result-level]').textContent = result.level.label;
    el('[data-result-title]').textContent = result.level.title;
    el('[data-result-text]').textContent = result.level.text;
    el('[data-result-tour]').textContent = tour.name;
    el('[data-result-tour-meta]').textContent = tour.meta;
    el('[data-result-book]').href = 'booking.html?tour=' + result.tour;
    el('[data-result-more]').href = 'destinations.html#tour-' + result.tour;

    // Кольцо и число готовности заполняются анимацией
    const ring = el('[data-ring]');
    const percentEl = el('[data-result-percent]');
    const circumference = 326.7;
    ring.style.strokeDashoffset = circumference;
    if (!animate || reduced) {
      ring.style.strokeDashoffset = circumference * (1 - result.percent / 100);
      percentEl.textContent = result.percent + '%';
      return;
    }
    requestAnimationFrame(() => requestAnimationFrame(() => {
      ring.style.strokeDashoffset = circumference * (1 - result.percent / 100);
    }));
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min((now - start) / 1400, 1);
      percentEl.textContent = Math.round(result.percent * (1 - Math.pow(1 - p, 3))) + '%';
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  function showLast() {
    const last = O.storage.get(KEY, null);
    if (!last || !TOURS[last.tour]) return;
    lastEl.hidden = false;
    lastEl.textContent = `Ваш прошлый результат: ${last.percent}% — ${TOURS[last.tour].name}`;
  }

  optionsEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-option]');
    if (!btn || busy) return;
    answers[current] = Number(btn.dataset.option);
    optionsEl.querySelectorAll('.quiz-option').forEach((b) => {
      const on = b === btn;
      b.classList.toggle('is-selected', on);
      b.setAttribute('aria-pressed', String(on));
    });

    busy = true;
    setTimeout(() => {
      busy = false;
      if (current < QUESTIONS.length - 1) {
        goTo(current + 1, 1);
      } else {
        const result = computeResult();
        O.storage.set(KEY, { percent: result.percent, tour: result.tour });
        showResult(result);
        if (O.passport) O.passport.earn('quiz');
        resultScreen.setAttribute('tabindex', '-1');
        resultScreen.focus({ preventScroll: true });
      }
    }, reduced ? 0 : 350);
  });

  backBtn.addEventListener('click', () => {
    if (busy || current === 0) return;
    goTo(current - 1, -1);
  });

  el('[data-quiz-restart]').addEventListener('click', () => {
    answers = [];
    current = 0;
    resultScreen.hidden = true;
    questionScreen.hidden = false;
    renderQuestion();
  });

  renderQuestion();
  showLast();
})();
