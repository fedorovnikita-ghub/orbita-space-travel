/* =========================================================
   ORBITA — form.js
   Проверка форм на стороне браузера: свои сообщения об ошибках,
   проверка при уходе с поля и при отправке, маска телефона,
   счётчик символов. Используется на страницах «Бронирование» и «О нас».
   ========================================================= */
(function () {
  'use strict';

  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const NAME_RE = /^[A-Za-zА-Яа-яЁёӘәҒғҚқҢңӨөҰұҮүҺһІі\s'-]+$/;

  const digits = (value) => value.replace(/\D/g, '');

  /* ---------- Маска телефона: +7 (700) 123-45-67 ---------- */
  function formatPhone(value) {
    const raw = value.trim();
    let d = digits(raw);
    if (!d) return '';
    if (raw.startsWith('+7')) d = d.slice(1);                                  // код страны уже есть
    else if (d.length === 11 && (d[0] === '7' || d[0] === '8')) d = d.slice(1); // вставили номер целиком
    if (d[0] === '8') d = d.slice(1);                                           // привычная «восьмёрка» в начале
    d = d.slice(0, 10);
    // Скобку и дефисы добавляем, только когда за ними есть цифры, — иначе их не удалить Backspace
    let out = '+7';
    if (d.length) out += ' (' + d.slice(0, 3);
    if (d.length > 3) out += ') ' + d.slice(3, 6);
    if (d.length > 6) out += '-' + d.slice(6, 8);
    if (d.length > 8) out += '-' + d.slice(8, 10);
    return out;
  }

  /* ---------- Правила проверки (возвращают текст ошибки или '') ---------- */
  function validateField(field) {
    const value = field.type === 'checkbox' ? field.checked : field.value.trim();
    const required = field.hasAttribute('required');

    if (field.type === 'checkbox') {
      return required && !value ? 'Без согласия мы не сможем обработать заявку' : '';
    }
    if (!value) {
      if (!required) return '';
      return field.tagName === 'SELECT' ? 'Выберите вариант из списка' : 'Заполните это поле';
    }

    switch (field.name) {
      case 'name': {
        if (value.length < 2) return 'Слишком короткое имя';
        if (!NAME_RE.test(value)) return 'Используйте только буквы, пробел и дефис';
        const words = Number(field.dataset.words || 1);
        if (value.split(/\s+/).length < words) return 'Укажите имя и фамилию';
        return '';
      }
      case 'email':
        return EMAIL_RE.test(value) ? '' : 'Проверьте адрес: например, name@example.com';
      case 'phone':
        return digits(value).length === 11 ? '' : 'Введите номер полностью: +7 и ещё 10 цифр';
      case 'birth': {
        const birth = new Date(value);
        if (Number.isNaN(birth.getTime())) return 'Введите дату полностью';
        const now = new Date();
        let age = now.getFullYear() - birth.getFullYear();
        const m = now.getMonth() - birth.getMonth();
        if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) age--;
        if (birth > now) return 'Дата рождения не может быть в будущем';
        if (age < 18) return 'Лететь в космос можно с 18 лет';
        if (age > 100) return 'Проверьте год рождения';
        return '';
      }
      case 'message':
        return value.length < 10 ? 'Напишите хотя бы пару слов — от 10 символов' : '';
      default:
        return '';
    }
  }

  function getErrorEl(field) {
    const id = (field.getAttribute('aria-describedby') || '').split(' ').find((x) => x.endsWith('-err'));
    return id ? document.getElementById(id) : null;
  }

  function showState(field, message) {
    const wrapper = field.closest('.field') || field.closest('.option');
    const errorEl = getErrorEl(field);
    field.setAttribute('aria-invalid', String(Boolean(message)));
    if (wrapper) {
      wrapper.classList.toggle('is-invalid', Boolean(message));
      wrapper.classList.toggle('is-valid', !message && field.type !== 'checkbox' && field.value.trim() !== '');
    }
    if (errorEl) errorEl.textContent = message;
  }

  /* ---------- Подключение проверки к форме ---------- */
  function attach(form, { onSuccess } = {}) {
    const fields = Array.from(form.querySelectorAll('input, select, textarea')).filter((f) => f.name);

    fields.forEach((field) => {
      // Маска телефона
      if (field.name === 'phone') {
        field.addEventListener('input', () => { field.value = formatPhone(field.value); });
        field.addEventListener('focus', () => { if (!field.value) field.value = '+7 '; });
        field.addEventListener('blur', () => { if (digits(field.value).length <= 1) field.value = ''; });
      }

      // Проверяем после первого ухода с поля, дальше — на каждый ввод
      field.addEventListener('blur', () => {
        field.dataset.touched = 'true';
        showState(field, validateField(field));
      });
      field.addEventListener(field.type === 'checkbox' || field.tagName === 'SELECT' ? 'change' : 'input', () => {
        if (field.dataset.touched || field.type === 'checkbox' || field.tagName === 'SELECT') {
          field.dataset.touched = 'true';
          showState(field, validateField(field));
        }
      });
    });

    // Счётчик символов
    form.querySelectorAll('[data-count-for]').forEach((counter) => {
      const area = document.getElementById(counter.dataset.countFor);
      const max = area.getAttribute('maxlength');
      const update = () => {
        counter.textContent = `${area.value.length} / ${max}`;
        counter.classList.toggle('is-near', area.value.length > max * 0.9);
      };
      area.addEventListener('input', update);
      update();
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      let firstInvalid = null;
      fields.forEach((field) => {
        field.dataset.touched = 'true';
        const message = validateField(field);
        showState(field, message);
        if (message && !firstInvalid) firstInvalid = field;
      });

      if (firstInvalid) {
        firstInvalid.focus();
        form.classList.remove('is-shaking');
        void form.offsetWidth;
        form.classList.add('is-shaking');
        return;
      }

      const data = Object.fromEntries(new FormData(form).entries());
      const submitBtn = form.querySelector('[type="submit"]');
      submitBtn.classList.add('is-loading');
      submitBtn.disabled = true;

      // Имитация отправки на сервер
      setTimeout(() => {
        submitBtn.classList.remove('is-loading');
        submitBtn.disabled = false;
        if (typeof onSuccess === 'function') onSuccess(data);
        form.reset();
        fields.forEach((field) => {
          delete field.dataset.touched;
          field.removeAttribute('aria-invalid');
          const wrapper = field.closest('.field') || field.closest('.option');
          if (wrapper) wrapper.classList.remove('is-valid', 'is-invalid');
        });
        // Обновляем счётчики символов после очистки
        form.querySelectorAll('textarea').forEach((t) => t.dispatchEvent(new Event('input')));
      }, 900);
    });
  }

  window.OrbitaForms = { attach, validateField, formatPhone };
})();
