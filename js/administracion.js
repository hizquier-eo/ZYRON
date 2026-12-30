/* Acceso privado a la Administración de ZYRON desde la página principal.
   El botón solo aparece en el navegador que Henry marcó una vez con ?administracion=1
   (?administracion=0 lo quita). Ocultarlo no es la seguridad: la clave la pide la Administración. */
(function () {
  'use strict';
  var CLAVE = 'zyron-administracion', ver = false;
  try {
    var p = new URLSearchParams(location.search).get('administracion');
    if (p === '1') localStorage.setItem(CLAVE, '1');
    if (p === '0') localStorage.removeItem(CLAVE);
    ver = localStorage.getItem(CLAVE) === '1';
    if (p !== null) history.replaceState(null, '', location.pathname + location.hash);
  } catch (e) { ver = false; }
  if (!ver) return;
  document.querySelectorAll('[data-administracion]').forEach(function (a) {
    a.href = 'http://127.0.0.1:5150/administracion';
    a.referrerPolicy = 'no-referrer';
    a.hidden = false;
  });
  var anterior = document.querySelector('#zyron-map-licencias a');
  if (anterior) {
    anterior.href = 'http://127.0.0.1:5150/administracion';
    anterior.referrerPolicy = 'no-referrer';
    anterior.textContent = 'Administración';
  }
})();
