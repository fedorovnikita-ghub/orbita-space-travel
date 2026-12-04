/* ORBITA — применяем сохранённую тему ещё до отрисовки страницы,
   чтобы при загрузке не было «вспышки» не той темы. Подключается в <head> без defer. */
(function () {
  var root = document.documentElement;
  // ?static — режим для импорта в Figma: всё сразу видно, без анимаций появления и уведомлений
  var isStatic = /[?&]static\b/.test(location.search);
  root.classList.add(isStatic ? 'is-static' : 'js');
  var theme = 'dark';
  try {
    theme = localStorage.getItem('orbita-theme') || 'dark';
  } catch (e) { /* localStorage может быть недоступен — остаёмся на тёмной теме */ }
  root.setAttribute('data-theme', theme);
})();
