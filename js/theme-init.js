/* ORBITA — применяем сохранённую тему ещё до отрисовки страницы,
   чтобы при загрузке не было «вспышки» не той темы. Подключается в <head> без defer. */
(function () {
  var root = document.documentElement;
  root.classList.add('js');
  var theme = 'dark';
  try {
    theme = localStorage.getItem('orbita-theme') || 'dark';
  } catch (e) { /* localStorage может быть недоступен — остаёмся на тёмной теме */ }
  root.setAttribute('data-theme', theme);
})();
