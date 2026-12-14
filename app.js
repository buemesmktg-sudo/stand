// Sitio público del stand: formulario, cupón, bases y privacidad. Habla con el Apps Script (config.js).
(function () {
  'use strict';
  var app = document.getElementById('app');
  var CFG = null;
  var GUARDADO = 'buemes-cupon';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function api(datos) {
    return fetch(window.BUEMES_API, {
      method: 'POST',
      // text/plain evita el "preflight" CORS, que Apps Script no responde
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(datos),
      redirect: 'follow'
    }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }

  function cargarConfig() {
    var cache = null;
    try { cache = JSON.parse(localStorage.getItem('buemes-config') || 'null'); } catch (e) { /* nada */ }
    var pedido = api({ accion: 'config' }).then(function (c) {
      if (c && c.ok) {
        try { localStorage.setItem('buemes-config', JSON.stringify(c)); } catch (e) { /* nada */ }
        return c;
      }
      throw new Error('config');
    });
    // Si ya la teníamos guardada, mostramos enseguida y actualizamos en segundo plano.
    if (cache && cache.ok) { pedido.then(function (c) { CFG = c; }).catch(function () {}); return Promise.resolve(cache); }
    return pedido;
  }

  function cuponGuardado() {
    try { return JSON.parse(localStorage.getItem(GUARDADO) || 'null'); } catch (e) { return null; }
  }

  function num(x) {
    return /^\d+$/.test(String(x)) ? String(x).replace(/\B(?=(\d{3})+(?!\d))/g, '.') : String(x);
  }

  function condiciones(c) {
    var min = Number(c.minimo) > 0 ? 'Compra mínima ' + c.moneda + ' ' + num(c.minimo) : 'Sin compra mínima';
    return min + ' · ' + c.producto;
  }

  // ---------------- Vistas ----------------

  function vistaFormulario(valores, errores, aviso) {
    valores = valores || {};
    var c = CFG.cupon;
    var guardado = cuponGuardado();
    document.title = 'Tu cupón · Buemes Viajes';
    app.innerHTML =
      '<h1>Tu cupón de descuento</h1>' +
      '<p class="lead">' + esc(CFG.evento.nombre) + ' · ' + esc(CFG.evento.lugar) + '</p>' +
      (guardado ? '<button class="btn secundario" type="button" id="ver-guardado">Ver mi cupón ' + esc(guardado.codigo) + '</button>' : '') +
      '<div class="promo"><span class="monto-chico">' + esc(c.moneda) + ' ' + esc(c.monto) + ' de descuento</span>' +
      '<p>' + esc(condiciones(c)) + '</p>' +
      '<p><strong>Además participás del sorteo de ' + esc(CFG.premio) + '.</strong></p></div>' +
      (aviso ? '<div class="msg aviso" role="alert">' + esc(aviso) + '</div>' : '') +
      (errores && errores.length ? '<div class="msg error" role="alert">Revisá estos datos:<ul>' +
        errores.map(function (e) { return '<li>' + esc(e) + '</li>'; }).join('') + '</ul></div>' : '') +
      '<form id="form" class="tarjeta" novalidate>' +
      '<div class="dos"><div><label for="nombre">Nombre</label>' +
      '<input id="nombre" name="nombre" type="text" autocomplete="given-name" required maxlength="60" value="' + esc(valores.nombre) + '"></div>' +
      '<div><label for="apellido">Apellido</label>' +
      '<input id="apellido" name="apellido" type="text" autocomplete="family-name" required maxlength="60" value="' + esc(valores.apellido) + '"></div></div>' +
      '<label for="cedula">Cédula de identidad <span class="ayuda">Con el dígito verificador. Ej.: 1.234.567-2</span></label>' +
      '<input id="cedula" name="cedula" type="text" inputmode="numeric" autocomplete="off" required maxlength="12" value="' + esc(valores.cedula) + '">' +
      '<label for="celular">Celular <span class="ayuda">Ej.: 099 123 456</span></label>' +
      '<input id="celular" name="celular" type="tel" inputmode="tel" autocomplete="tel" required maxlength="20" value="' + esc(valores.celular) + '">' +
      '<label for="mail">Mail</label>' +
      '<input id="mail" name="mail" type="email" inputmode="email" autocomplete="email" autocapitalize="none" required maxlength="120" value="' + esc(valores.mail) + '">' +
      '<div class="trampa" aria-hidden="true"><label for="web">No completar</label><input id="web" name="web" type="text" tabindex="-1" autocomplete="off"></div>' +
      '<label class="check"><input type="checkbox" name="acepta" value="1" required ' + (valores.acepta ? 'checked' : '') + '>' +
      '<span>Leí y acepto las <a href="#bases">bases y condiciones</a> y el <a href="#privacidad">aviso de privacidad</a>.</span></label>' +
      '<p class="ayuda">Un cupón por persona. Pedimos la cédula sólo para eso y para verificar a quien gane el sorteo.</p>' +
      '<button class="btn" type="submit" id="enviar">Obtener mi cupón</button>' +
      '</form>';
    var ver = document.getElementById('ver-guardado');
    if (ver) ver.addEventListener('click', function () { vistaCupon(guardado, {}); });
    document.getElementById('form').addEventListener('submit', enviar);
  }

  function leerFormulario(f) {
    return {
      nombre: f.nombre.value.trim(),
      apellido: f.apellido.value.trim(),
      cedula: f.cedula.value.trim(),
      celular: f.celular.value.trim(),
      mail: f.mail.value.trim(),
      acepta: f.acepta.checked,
      web: f.web.value
    };
  }

  function validar(v) {
    var e = [];
    if (v.nombre.length < 2) e.push('Escribí tu nombre.');
    if (v.apellido.length < 2) e.push('Escribí tu apellido.');
    if (!/^\d{6,8}$/.test(v.cedula.replace(/[\s.\-_\/]/g, ''))) e.push('Escribí tu cédula completa, con el dígito verificador.');
    if (v.celular.replace(/\D/g, '').length < 8) e.push('Escribí tu celular. Ej.: 099 123 456.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.mail)) e.push('Revisá el mail.');
    if (!v.acepta) e.push('Para participar tenés que aceptar las bases y el aviso de privacidad.');
    return e;
  }

  var enviando = false;
  function enviar(ev) {
    ev.preventDefault();
    if (enviando) return;
    var f = ev.target;
    var v = leerFormulario(f);
    var errores = validar(v);
    if (errores.length) { vistaFormulario(v, errores); window.scrollTo(0, 0); return; }
    enviando = true;
    var b = document.getElementById('enviar');
    b.disabled = true; b.textContent = 'Generando tu cupón…';
    api(Object.assign({ accion: 'registrar' }, v)).then(function (r) {
      enviando = false;
      if (r.ok && r.cupon) {
        try { localStorage.setItem(GUARDADO, JSON.stringify(r.cupon)); } catch (e) { /* nada */ }
        vistaCupon(r.cupon, { nuevo: r.nuevo, repetido: r.repetido });
      } else if (r.errores) {
        vistaFormulario(v, r.errores);
      } else {
        vistaFormulario(v, null, r.error || 'No se pudo generar el cupón. Probá de nuevo.');
      }
      window.scrollTo(0, 0);
    }).catch(function () {
      enviando = false;
      vistaFormulario(v, null, 'No hay conexión o el sistema no respondió. Revisá tu señal y probá de nuevo: no se generó ningún cupón duplicado.');
      window.scrollTo(0, 0);
    });
  }

  function textoCompartir(k) {
    var c = CFG.cupon;
    return [
      'Mi cupón Buemes Viajes: ' + c.moneda + ' ' + c.monto + ' de descuento',
      'Código: ' + k.codigo,
      'Titular: ' + k.nombre + ' ' + k.apellido + ' (CI ' + k.cedula + ')',
      condiciones(c) + ' · ' + (c.acumulable ? 'acumulable' : 'no acumulable') + ' con otras promociones',
      'Válido desde el ' + c.desdeTexto + ' hasta el ' + c.hastaTexto + ' (hora de Uruguay).',
      'Se canjea ' + c.donde + '. Un solo uso.'
    ].join('\n');
  }

  function qrSvg(texto) {
    if (!window.qrcode) return '';
    var q = window.qrcode(0, 'M');
    q.addData(texto);
    q.make();
    return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
  }

  function vistaCupon(k, op) {
    var c = CFG.cupon;
    var txt = textoCompartir(k);
    var wa = 'https://wa.me/' + encodeURIComponent(k.celularWa || '') + '?text=' + encodeURIComponent(txt);
    var mail = 'mailto:' + encodeURIComponent(k.mail || '').replace('%40', '@') + '?subject=' + encodeURIComponent('Mi cupón Buemes Viajes ' + c.moneda + ' ' + c.monto) +
      '&body=' + encodeURIComponent(txt);
    document.title = 'Cupón ' + k.codigo + ' · Buemes Viajes';
    app.innerHTML =
      (op.nuevo ? '<div class="msg ok" role="status">¡Listo! Este es tu cupón. Guardalo y mostralo al hacer tu compra.</div>' : '') +
      (op.repetido ? '<div class="msg aviso" role="status">Esta cédula ya tenía un cupón. Es este: mostralo al hacer tu compra.</div>' : '') +
      '<div class="tarjeta cupon">' +
      '<div class="cabeza"><p>Cupón de descuento</p><p class="monto">' + esc(c.moneda) + ' ' + esc(c.monto) + '</p>' +
      '<p class="min">' + esc(condiciones(c)) + '</p></div>' +
      '<div class="corte"></div>' +
      '<div class="cuerpo">' +
      '<div class="codigo" aria-label="Código del cupón">' + esc(k.codigo) + '</div>' +
      '<div class="qr" aria-hidden="true">' + qrSvg(k.codigo) + '</div>' +
      '<p class="dato"><strong>' + esc(k.nombre) + ' ' + esc(k.apellido) + '</strong></p>' +
      '<p class="dato">Cédula ' + esc(k.cedula) + '</p>' +
      '<dl>' +
      '<dt>Vigencia</dt><dd>Del ' + esc(c.desdeTexto) + ' al ' + esc(c.hastaTexto) + ' (hora de Uruguay)</dd>' +
      '<dt>Dónde se usa</dt><dd>' + esc(c.donde.charAt(0).toUpperCase() + c.donde.slice(1)) + '</dd>' +
      '<dt>Compra mínima</dt><dd>' + (Number(c.minimo) > 0 ? esc(c.moneda) + ' ' + esc(num(c.minimo)) : 'Sin compra mínima') + '</dd>' +
      '<dt>Válido para</dt><dd>' + esc(c.producto) + '</dd>' +
      '<dt>¿Acumulable con otras promociones?</dt><dd>' + (c.acumulable ? 'Sí' : 'No') + '</dd>' +
      '<dt>Uso</dt><dd>Personal, un solo uso. No canjeable por dinero.</dd>' +
      '</dl>' +
      (k.usado ? '<div class="msg aviso" style="margin-top:1rem">Este cupón ya fue usado.</div>' : '') +
      '<div class="sorteo-tag">🎁 Ya estás participando del sorteo de ' + esc(CFG.premio) + '</div>' +
      '</div></div>' +
      '<div class="tarjeta compartir">' +
      '<p style="margin:0 0 .75rem"><strong>Guardá tu cupón</strong></p>' +
      '<a class="btn" href="' + esc(wa) + '" target="_blank" rel="noopener">Enviármelo por WhatsApp</a>' +
      '<a class="btn secundario" href="' + esc(mail) + '">Enviármelo por mail</a>' +
      '<p class="ayuda" style="margin-bottom:0">WhatsApp abre un chat con tu propio número (' + esc(k.celular) + ') con el cupón escrito: tocá enviar. ' +
      'El mail se abre en tu aplicación de correo, dirigido a ' + esc(k.mail) + ': tocá enviar.</p>' +
      '</div>' +
      '<p class="ayuda" style="text-align:center">También podés sacarle una captura de pantalla. Si lo perdés, volvé a completar el formulario con la misma cédula y el mismo celular.</p>';
  }

  function vistaTexto(clave) {
    var c = CFG.cupon;
    var reemplazos = {
      evento: CFG.evento.nombre, lugar: CFG.evento.lugar, fecha: CFG.evento.fechaTexto, premio: CFG.premio,
      moneda: c.moneda, monto: num(c.monto), minimo: num(c.minimo), producto: c.producto, desde: c.desdeTexto, hasta: c.hastaTexto, donde: c.donde,
      cedulaTexto: CFG.cedula === 'completa'
        ? 'La guardamos completa en la planilla privada, sólo para verificar la identidad de quien gane.'
        : 'Guardamos sólo sus últimos 3 dígitos y una huella cifrada no reversible para detectar registros repetidos.'
    };
    var html = (window.TEXTOS && window.TEXTOS[clave]) || '';
    html = html.replace(/\{(\w+)\}/g, function (m, k) { return reemplazos.hasOwnProperty(k) ? esc(reemplazos[k]) : m; });
    var borrador = html.indexOf('[COMPLETAR') >= 0;
    document.title = (clave === 'bases' ? 'Bases y condiciones' : 'Privacidad') + ' · Buemes Viajes';
    app.innerHTML = (borrador ? '<div class="msg aviso">BORRADOR · texto pendiente de aprobación</div>' : '') +
      '<div class="textos' + (borrador ? ' borrador' : '') + '">' + html + '</div>' +
      '<a class="btn secundario" href="#" style="margin-top:1rem">Volver</a>';
    window.scrollTo(0, 0);
  }

  var valoresPendientes = null;
  function ruta() {
    if (!CFG) return;
    var h = location.hash.replace('#', '');
    if (h === 'bases' || h === 'privacidad') {
      var f = document.getElementById('form');
      if (f) valoresPendientes = leerFormulario(f); // no perder lo que ya escribió
      vistaTexto(h);
    } else {
      vistaFormulario(valoresPendientes);
    }
  }

  window.addEventListener('hashchange', ruta);
  cargarConfig().then(function (c) {
    CFG = c;
    document.getElementById('franja').hidden = !c.pruebas;
    ruta();
  }).catch(function () {
    app.innerHTML = '<h1>Tu cupón de descuento</h1><div class="msg error">No pudimos conectarnos. Revisá tu señal y recargá la página.</div>' +
      '<button class="btn" type="button" onclick="location.reload()">Reintentar</button>';
  });
})();
