/* =========================================================
   ORBITA — destinations.js
   Каталог: фильтр по направлению и бюджету, сортировка с плавной
   перестановкой карточек (техника FLIP), окно с подробностями тура,
   галерея с просмотром на весь экран (стрелки, клавиатура, свайп).
   ========================================================= */
(function () {
  'use strict';

  const O = window.Orbita;
  const reduced = O ? O.reducedMotion : false;
  const EASE = 'cubic-bezier(.22, 1, .36, 1)';

  /* ---------- Подробности туров (для модального окна) ---------- */
  const TOURS = {
    karman: {
      lead: 'Короткий полёт для тех, кто хочет впервые увидеть космос своими глазами — без долгой подготовки.',
      facts: [['Длительность', '1 день'], ['Высота', '105 км'], ['Подготовка', '3 дня']],
      program: ['Инструктаж и примерка скафандра на космодроме', 'Старт и выход за линию Кармана', 'Четыре минуты невесомости и вид на изгиб Земли', 'Мягкая посадка на парашютной системе и вручение сертификата'],
      included: ['Подготовка и медосмотр', 'Персональный скафандр', 'Фото- и видеосъёмка', 'Сертификат астронавта']
    },
    orbit3: {
      lead: 'Самый популярный тур: полноценный орбитальный полёт, после которого вы увидите Землю совсем иначе.',
      facts: [['Длительность', '3 дня'], ['Высота', '400 км'], ['Подготовка', '6 недель']],
      program: ['Шесть недель подготовки в центре в Павлодаре и на Байконуре', 'Старт и выход на орбиту за 9 минут', '48 витков: рассветы, полярные сияния и ночные города', 'Сход с орбиты и посадка в казахстанской степи'],
      included: ['Полная подготовка', 'Проживание на космодроме', 'Питание на борту', 'Страховка полёта', 'Фото- и видеосъёмка', 'Сертификат астронавта']
    },
    alpha: {
      lead: 'Десять дней в роли члена экипажа орбитальной станции: настоящая работа и настоящая жизнь в невесомости.',
      facts: [['Длительность', '10 дней'], ['Высота', '410 км'], ['Подготовка', '8 недель']],
      program: ['Расширенная подготовка: тренажёр станции и гидролаборатория', 'Стыковка со станцией «Альфа»', 'Научные эксперименты вместе с экипажем', 'Выход в открытый космос (по желанию, за доплату)'],
      included: ['Полная подготовка', 'Отдельная каюта', 'Питание на борту', 'Страховка полёта', 'Связь с Землёй', 'Сертификат астронавта']
    },
    flyby: {
      lead: 'Путешествие вокруг Луны по траектории свободного возврата — без посадки, но с видом, который видели лишь единицы.',
      facts: [['Длительность', '8 дней'], ['Расстояние', '384 400 км'], ['Подготовка', '10 недель']],
      program: ['Старт с Байконура и разгон к Луне', 'Три дня полёта и наблюдение за удаляющейся Землёй', 'Облёт обратной стороны Луны на высоте 100 км', '«Восход Земли» и возвращение домой'],
      included: ['Полная подготовка', 'Питание на борту', 'Страховка полёта', 'Фотосессия у иллюминатора', 'Сертификат лунного путешественника']
    },
    selena: {
      lead: 'Высадка на Луну и неделя жизни на исследовательской базе у южного полюса.',
      facts: [['Длительность', '21 день'], ['На Луне', '7 дней'], ['Подготовка', '4 месяца']],
      program: ['Перелёт к Луне и выход на окололунную орбиту', 'Посадка у кратера Шеклтон', 'Выходы на поверхность в скафандре, поездки на луноходе', 'Взлёт с Луны и возвращение на Землю'],
      included: ['Полная подготовка', 'Проживание на базе', 'Лунный скафандр', 'Страховка полёта', 'Образец лунного грунта (копия)', 'Сертификат']
    },
    phobos: {
      lead: 'Долгая экспедиция к спутникам Марса — для тех, кому мало Луны, но рано на поверхность Красной планеты.',
      facts: [['Длительность', '11 месяцев'], ['Расстояние', '≈ 225 млн км'], ['Подготовка', '1 год']],
      program: ['Полёт к Марсу в составе экипажа из шести человек', 'Облёт Фобоса и Деймоса на минимальной высоте', 'Наблюдение за Марсом с орбиты', 'Возвращение к Земле'],
      included: ['Полная подготовка', 'Каюта на корабле', 'Питание и медицинское сопровождение', 'Страховка полёта', 'Связь с Землёй', 'Сертификат']
    },
    ares: {
      lead: 'Главное путешествие в нашем каталоге: полгода на поверхности Марса в составе экспедиции.',
      facts: [['Длительность', '14 месяцев'], ['На Марсе', '6 месяцев'], ['Подготовка', '1,5 года']],
      program: ['Перелёт к Марсу — около семи месяцев', 'Посадка у базы «Арес‑1» в кратере Гейла', 'Работа на базе, вылазки на марсоходе в каньоны', 'Возвращение на Землю с образцами для науки'],
      included: ['Полная подготовка', 'Проживание на базе', 'Марсианский скафандр', 'Медицинское сопровождение', 'Страховка полёта', 'Сертификат']
    }
  };

  /* =========================================================
     Каталог: фильтр, бюджет, сортировка
     ========================================================= */
  const grid = document.querySelector('[data-tour-grid]');

  if (grid) {
    const cards = Array.from(grid.querySelectorAll('.tour-card'));
    const chips = Array.from(document.querySelectorAll('[data-filter]'));
    const budget = document.querySelector('[data-budget]');
    const budgetOut = document.querySelector('[data-budget-output]');
    const sortSelect = document.querySelector('[data-sort]');
    const foundEl = document.querySelector('[data-found]');
    const emptyEl = document.querySelector('[data-empty]');

    const state = { category: 'all', budget: Number(budget.max), sort: 'popular' };

    const formatMoney = (value) => (value >= 1e6
      ? '$' + (value / 1e6).toLocaleString('ru-RU', { maximumFractionDigits: 1 }) + ' млн'
      : '$' + value.toLocaleString('ru-RU'));

    function updateBudgetUI() {
      const min = Number(budget.min);
      const max = Number(budget.max);
      const fill = ((state.budget - min) / (max - min)) * 100;
      budget.style.setProperty('--fill', fill + '%');
      budgetOut.textContent = state.budget >= max ? 'любой' : 'до ' + formatMoney(state.budget);
    }

    const sorters = {
      popular: (a, b) => a.dataset.popularity - b.dataset.popularity,
      'price-asc': (a, b) => a.dataset.price - b.dataset.price,
      'price-desc': (a, b) => b.dataset.price - a.dataset.price,
      'duration-asc': (a, b) => a.dataset.duration - b.dataset.duration
    };

    function render(animate = true) {
      // FLIP, шаг 1 (First): запоминаем, где карточки были
      const before = new Map();
      cards.forEach((card) => { if (!card.hidden) before.set(card, card.getBoundingClientRect()); });

      const visible = cards
        .filter((card) => (state.category === 'all' || card.dataset.category === state.category)
          && Number(card.dataset.price) <= state.budget)
        .sort(sorters[state.sort]);

      // Меняем порядок в DOM и видимость
      visible.forEach((card) => grid.appendChild(card));
      cards.forEach((card) => {
        const show = visible.includes(card);
        card.hidden = !show;
        if (show) card.classList.add('is-visible');
      });

      foundEl.textContent = visible.length;
      emptyEl.hidden = visible.length > 0;

      if (!animate || reduced) return;

      // FLIP, шаги 2–4 (Last, Invert, Play): плавно переносим карточки на новые места
      visible.forEach((card, i) => {
        const after = card.getBoundingClientRect();
        const prev = before.get(card);
        if (prev) {
          const dx = prev.left - after.left;
          const dy = prev.top - after.top;
          if (dx || dy) {
            card.animate(
              [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }],
              { duration: 600, easing: EASE }
            );
          }
        } else {
          card.animate(
            [{ opacity: 0, transform: 'scale(.92) translateY(20px)' }, { opacity: 1, transform: 'none' }],
            { duration: 500, delay: i * 40, easing: EASE, fill: 'backwards' }
          );
        }
      });
    }

    function setCategory(category, animate = true) {
      state.category = category;
      chips.forEach((chip) => chip.setAttribute('aria-pressed', String(chip.dataset.filter === category)));
      render(animate);
    }

    chips.forEach((chip) => {
      chip.addEventListener('click', () => {
        setCategory(chip.dataset.filter);
        // Запоминаем фильтр в адресе, чтобы ссылкой можно было поделиться
        const url = chip.dataset.filter === 'all' ? location.pathname + location.search : '#' + chip.dataset.filter;
        history.replaceState(null, '', url);
      });
    });

    budget.addEventListener('input', () => {
      state.budget = Number(budget.value);
      updateBudgetUI();
      render();
    });

    sortSelect.addEventListener('change', () => {
      state.sort = sortSelect.value;
      render();
    });

    document.querySelector('[data-reset-filters]').addEventListener('click', () => {
      state.budget = Number(budget.max);
      budget.value = budget.max;
      updateBudgetUI();
      setCategory('all');
    });

    // Переход с главной по ссылке вида destinations.html#moon сразу включает фильтр
    const fromHash = location.hash.replace('#', '');
    if (['orbit', 'moon', 'mars'].includes(fromHash)) {
      setCategory(fromHash, false);
      requestAnimationFrame(() => document.getElementById('catalog').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }));
    }
    updateBudgetUI();

    /* ---------- Окно с подробностями тура ---------- */
    const modal = document.getElementById('tour-modal');
    const $ = (sel) => modal.querySelector(sel);

    grid.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-tour-open]');
      if (!btn) return;
      const id = btn.dataset.tourOpen;
      const card = btn.closest('.tour-card');
      const info = TOURS[id];
      if (!card || !info) return;

      // Картинку, название, категорию и цену берём из самой карточки
      const media = card.querySelector('picture').cloneNode(true);
      const img = media.querySelector('img');
      img.removeAttribute('loading');
      media.querySelector('source').setAttribute('sizes', '(max-width: 760px) 100vw, 760px');

      $('[data-tm-media]').replaceChildren(media);
      const cat = card.querySelector('.tour-cat');
      $('[data-tm-cat]').className = cat.className;
      $('[data-tm-cat]').textContent = cat.textContent;
      $('[data-tm-title]').textContent = card.querySelector('h3').textContent;
      $('[data-tm-lead]').textContent = info.lead;
      $('[data-tm-price]').textContent = card.querySelector('.price').textContent;
      $('[data-tm-facts]').innerHTML = info.facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
      $('[data-tm-program]').innerHTML = info.program.map((s) => `<li>${s}</li>`).join('');
      $('[data-tm-included]').innerHTML = info.included.map((s) => `<li>${s}</li>`).join('');
      $('[data-tm-book]').href = 'booking.html?tour=' + encodeURIComponent(id);

      modal.querySelector('.modal-dialog').scrollTop = 0;
      O.openModal(modal);
    });
  }

  /* =========================================================
     Галерея и просмотр на весь экран
     ========================================================= */
  const gallery = document.querySelector('[data-gallery]');
  const lightbox = document.getElementById('lightbox');

  if (gallery && lightbox) {
    const items = Array.from(gallery.querySelectorAll('[data-gallery-index]')).map((btn) => ({
      src: btn.dataset.full,
      fallback: btn.querySelector('img').getAttribute('src'),
      title: btn.dataset.title,
      credit: btn.dataset.credit,
      alt: btn.querySelector('img').alt
    }));
    const img = lightbox.querySelector('[data-lb-img]');
    const titleEl = lightbox.querySelector('[data-lb-title]');
    const creditEl = lightbox.querySelector('[data-lb-credit]');
    const counterEl = lightbox.querySelector('[data-lb-counter]');
    let current = 0;

    function setImage(index) {
      const item = items[index];
      img.onerror = () => { img.onerror = null; img.src = item.fallback; };
      img.src = item.src;
      img.alt = item.alt;
      titleEl.textContent = item.title;
      creditEl.textContent = 'Фото: ' + item.credit;
      counterEl.textContent = `${index + 1} / ${items.length}`;
    }

    function show(index, direction = 0) {
      current = (index + items.length) % items.length;
      if (reduced || direction === 0) {
        setImage(current);
        return;
      }
      // Старое фото уезжает в сторону, новое появляется
      img.style.setProperty('--dir', direction * -40 + 'px');
      img.classList.add('is-switching');
      setTimeout(() => {
        setImage(current);
        img.style.setProperty('--dir', direction * 40 + 'px');
        const reveal = () => requestAnimationFrame(() => img.classList.remove('is-switching'));
        if (img.complete) reveal();
        else img.addEventListener('load', reveal, { once: true });
      }, 220);
    }

    gallery.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-gallery-index]');
      if (!btn) return;
      show(Number(btn.dataset.galleryIndex));
      O.openModal(lightbox);
    });

    lightbox.querySelector('[data-lb-prev]').addEventListener('click', () => show(current - 1, -1));
    lightbox.querySelector('[data-lb-next]').addEventListener('click', () => show(current + 1, 1));

    document.addEventListener('keydown', (e) => {
      if (!lightbox.classList.contains('is-open')) return;
      if (e.key === 'ArrowLeft') show(current - 1, -1);
      if (e.key === 'ArrowRight') show(current + 1, 1);
    });

    // Свайп на телефоне
    const figure = lightbox.querySelector('[data-lb-figure]');
    let startX = null;
    figure.addEventListener('pointerdown', (e) => { startX = e.clientX; });
    figure.addEventListener('pointerup', (e) => {
      if (startX === null) return;
      const dx = e.clientX - startX;
      startX = null;
      if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    });
  }
})();
