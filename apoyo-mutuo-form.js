(function () {
  'use strict';
  var form = document.getElementById('apoyo-form');
  if (!form) return;
  var modality = document.getElementById('modalidad');
  var finca = document.getElementById('datos-finca');
  var status = document.getElementById('apoyo-status');
  var button = form.querySelector('button[type="submit"]');
  var token = form.elements.request_token;
  var timer = null, pending = false, fingerprint = '';
  var endpoint = window.VERDEMENTE_APOYO_ENDPOINT || '';
  function sync() {
    var host = modality.value === 'Anfitrión/a' || modality.value === 'Ambas modalidades';
    finca.hidden = !host;
    finca.disabled = !host;
  }
  modality.addEventListener('change', sync);
  sync();
  function msg(text) { status.textContent = text; }
  function makeToken() {
    var bytes = new Uint8Array(16);
    window.crypto.getRandomValues(bytes);
    return 'am_' + Array.from(bytes, function (x) { return x.toString(16).padStart(2, '0'); }).join('');
  }
  function finish() {
    if (timer !== null) clearTimeout(timer);
    timer = null; pending = false; button.disabled = false;
  }
  try {
    var url = new URL(endpoint);
    if (url.protocol !== 'https:' || url.hostname !== 'script.google.com' || !/^\/macros\/s\/[\w-]+\/exec$/.test(url.pathname)) throw new Error('URL');
    form.action = url.href;
  } catch (e) {
    msg('El envío automático aún no está disponible. Puedes contactar con asocverdemente@gmail.com.');
    return;
  }
  button.disabled = false;
  window.addEventListener('message', function (ev) {
    var originOK = ev.origin === 'https://script.google.com' || /^https:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)*\.googleusercontent\.com$/i.test(ev.origin);
    var d = ev.data;
    if (!originOK || !d || d.type !== 'VERDEMENTE_APOYO_RESULT' || !token.value || d.requestToken !== token.value) return;
    finish();
    if (!d.ok) {
      msg(d.message || 'No se ha podido confirmar el registro. Inténtalo de nuevo o contacta con VerdeMente.');
      return;
    }
    msg(d.duplicate ? 'Tu propuesta ya estaba registrada. ¡Muchas gracias!' : '¡Propuesta recibida! Contactaremos contigo para concretar los encuentros. Gracias por participar.');
    // Do not discard data the visitor may have edited during transmission.
    if (snapshot() === fingerprint) { form.reset(); sync(); }
    token.value = ''; fingerprint = '';
  });
  function snapshot() {
    var data = new FormData(form); data.delete('request_token');
    return JSON.stringify(Array.from(data.entries()));
  }
  form.addEventListener('submit', function (e) {
    if (pending) { e.preventDefault(); return; }
    if (!form.reportValidity()) { e.preventDefault(); return; }
    var current = snapshot();
    if (!token.value || current !== fingerprint) token.value = makeToken();
    fingerprint = current;
    pending = true; button.disabled = true;
    msg('Enviando propuesta…');
    timer = setTimeout(function () {
      finish();
      msg('No hemos recibido confirmación. Puedes volver a pulsar Enviar propuesta sin cambiar los datos; evitaremos duplicados en los reintentos inmediatos.');
    }, 35000);
  });
})();
