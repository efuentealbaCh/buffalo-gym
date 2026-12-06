// Aplica el tema antes del primer pintado (evita el parpadeo oscuro-claro). Archivo propio y no
// script en línea: la CSP de producción no permite scripts en línea. Misma lógica que
// src/features/theme/theme.ts (un test lo comprueba).
(function () {
  var pref = 'dark';
  try {
    var stored = localStorage.getItem('bg.theme');
    if (stored === 'dark' || stored === 'light' || stored === 'system') pref = stored;
  } catch (e) {}
  var light = pref === 'light' || (pref === 'system' && matchMedia('(prefers-color-scheme: light)').matches);
  var root = document.documentElement;
  root.dataset.theme = light ? 'light' : 'dark';
  root.dataset.themePref = pref;
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', light ? '#F6F1E8' : '#1A1412');
})();
