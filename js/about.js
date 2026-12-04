/* =========================================================
   ORBITA — about.js
   Переворот карточек команды, «прорисовка» линии истории,
   форма обратной связи (проверка — в form.js).
   ========================================================= */
(function () {
  'use strict';

  const O = window.Orbita;

  /* ---------- Карточки команды ---------- */
  document.querySelectorAll('.flip-card').forEach((card) => {
    card.addEventListener('click', () => {
      const flipped = card.getAttribute('aria-pressed') === 'true';
      card.setAttribute('aria-pressed', String(!flipped));
    });
  });

  /* ---------- Линия истории прорисовывается, когда блок появляется на экране ---------- */
  const timeline = document.querySelector('[data-timeline]');
  if (timeline) {
    if ('IntersectionObserver' in window && !(O && O.reducedMotion)) {
      const io = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting) {
          timeline.classList.add('is-drawn');
          io.disconnect();
        }
      }, { threshold: 0.3 });
      io.observe(timeline);
    } else {
      timeline.classList.add('is-drawn');
    }
  }

  /* ---------- Форма обратной связи ---------- */
  const form = document.querySelector('[data-contact-form]');
  const success = document.querySelector('[data-contact-success]');
  if (!form || !window.OrbitaForms) return;

  window.OrbitaForms.attach(form, {
    onSuccess(data) {
      success.querySelector('[data-contact-success-text]').textContent =
        `Спасибо, ${data.name.split(' ')[0]}! Ответим на ${data.email} в течение рабочего дня. Тема: «${data.topic}».`;
      form.hidden = true;
      success.hidden = false;
      success.focus();
      O.toast('<span class="toast-icon"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg></span><div><b>Сообщение отправлено</b><span>Мы скоро ответим</span></div>');
    }
  });

  document.querySelector('[data-contact-again]').addEventListener('click', () => {
    success.hidden = true;
    form.hidden = false;
    form.querySelector('input').focus();
  });
})();
