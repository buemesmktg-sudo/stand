// Panel del equipo: login, registros con buscador y canje, contadores, sorteo y descargas.
(function () {
  'use strict';
  var main = document.getElementById('panel');
  var TOKEN = sessionStorage.getItem('buemes-token');
  var DATOS = null;
  var flash = null;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function api(datos) {
    if (TOKEN) datos.token = TOKEN;
    return fetch(window.BUEMES_API, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(datos), redirect: 'follow'
    }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (r) {
      if (r && r.sesion === false) { salirLocal(r.error); throw new Error('sesion'); }
      return r;
    });
  }

  function falloRed(e) {
    if (e && e.message === 'sesion') return;
    flash = { tipo: 'error', texto: 'No hay conexión o el sistema no respondió. Probá de nuevo.' };
    pintar();
  }

  // ---------------- Login ----------------
  function vistaLogin(error) {
    document.getElementById('nav').hidden = true;
    main.className = '';
    main.innerHTML = '<h1>Panel del equipo</h1>' +
      (error ? '<div class="msg error" role="alert">' + esc(error) + '</div>' : '') +
      '<form id="login" class="tarjeta">' +
      '<label for="usuario">Usuario</label><input id="usuario" type="text" autocomplete="username" autocapitalize="none" required>' +
      '<label for="clave">Contraseña</label><input id="clave" type="password" autocomplete="current-password" required>' +
      '<button class="btn" type="submit" style="margin-top:1rem">Ingresar</button></form>';
    document.getElementById('login').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var b = ev.target.querySelector('button');
      b.disabled = true; b.textContent = 'Ingresando…';
      TOKEN = null;
      api({ accion: 'login', usuario: document.getElementById('usuario').value, clave: document.getElementById('clave').value })
        .then(function (r) {
          if (!r.ok) return vistaLogin(r.error);
          TOKEN = r.token;
          sessionStorage.setItem('buemes-token', TOKEN);
          cargar('');
        }).catch(function () { vistaLogin('No hay conexión o el sistema no respondió.'); });
    });
  }

  function salirLocal(motivo) {
    TOKEN = null;
    sessionStorage.removeItem('buemes-token');
    vistaLogin(motivo);
  }

  document.getElementById('salir').addEventListener('click', function () {
    api({ accion: 'salir' }).catch(function () {});
    salirLocal();
  });

  // ---------------- Datos ----------------
  function cargar(q) {
    return api({ accion: 'resumen', q: q || '' }).then(function (r) {
      if (!r.ok) { flash = { tipo: 'error', texto: r.error }; return pintar(); }
      DATOS = r;
      pintar();
    }).catch(falloRed);
  }

  function accion(datos, boton) {
    if (boton) { boton.disabled = true; boton.dataset.txt = boton.textContent; boton.textContent = 'Guardando…'; }
    return api(datos).then(function (r) {
      flash = { tipo: r.ok ? 'ok' : 'error', texto: r.ok ? r.mensaje : r.error };
      return cargar(DATOS ? DATOS.q : '');
    }).catch(falloRed);
  }

  // ---------------- Pantalla principal ----------------
  function pintar() {
    if (!TOKEN) return vistaLogin();
    if (!DATOS) { main.innerHTML = '<p class="cargando">Cargando…</p>'; return; }
    var d = DATOS;
    document.getElementById('nav').hidden = false;
    main.className = 'ancho';
    document.getElementById('franja').hidden = !d.pruebas;
    document.getElementById('quien').textContent = d.usuario;
    var foco = document.activeElement && document.activeElement.id;
    main.innerHTML =
      '<h1>Panel del stand</h1>' +
      (flash ? '<div class="msg ' + esc(flash.tipo) + '" role="status">' + esc(flash.texto) + '</div>' : '') +
      '<div class="kpis">' +
      '<div class="kpi"><b>' + d.registrados + '</b>registrados</div>' +
      '<div class="kpi"><b>' + d.canjeados + '</b>cupones canjeados</div>' +
      '<div class="kpi"><b>' + (d.registrados - d.canjeados) + '</b>cupones sin usar</div>' +
      '</div>' +
      seccionRegistros(d) + seccionSorteo(d) + seccionDescargas(d);
    flash = null;
    enlazar();
    if (foco === 'q') { var q = document.getElementById('q'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
  }

  function seccionRegistros(d) {
    var filas = d.registros.map(function (r) {
      return '<tr class="' + (r.usado ? 'canjeado' : '') + '">' +
        '<td class="mono"><strong>' + esc(r.codigo) + '</strong></td>' +
        '<td>' + esc(r.nombre) + ' ' + esc(r.apellido) + '<div class="ayuda">' + esc(r.mail) + '</div></td>' +
        '<td class="mono">' + esc(r.cedula) + '</td>' +
        '<td class="mono">' + esc(r.celular) + '</td>' +
        '<td>' + esc(r.fecha) + '</td>' +
        '<td>' + (r.usado
          ? '<span class="estado usado">Usado</span><div class="ayuda">' + esc(r.fechaCanje) + ' · ' + esc(r.responsable) + '</div>'
          : '<span class="estado sin-usar">Sin usar</span>') + '</td>' +
        '<td><div class="acciones-fila">' + (r.usado
          ? '<button class="btn chico secundario" data-deshacer="' + esc(r.codigo) + '">Deshacer</button>'
          : '<button class="btn chico" data-usar="' + esc(r.codigo) + '" data-nombre="' + esc(r.nombre + ' ' + r.apellido) + '">Marcar como usado</button>') +
        '</div></td></tr>';
    }).join('');
    return '<section id="registros"><h2>Registros y canje de cupones</h2>' +
      '<form id="buscar" class="fila">' +
      '<div><label for="q">Buscar por cédula, código, celular o nombre</label>' +
      '<input id="q" type="search" value="' + esc(d.q) + '" autocomplete="off" autocapitalize="characters" placeholder="Ej.: 1.234.567-2 o BUE-AB3CD"></div>' +
      '<button class="btn chico" type="submit">Buscar</button>' +
      (d.q ? '<button class="btn chico secundario" type="button" id="limpiar">Ver todos</button>' : '') +
      '</form>' +
      '<p class="ayuda">' + (d.q ? d.total + ' resultado(s) para “' + esc(d.q) + '”.' : 'Últimos ' + d.registros.length + ' de ' + d.total + ' registros, del más nuevo al más viejo.') +
      ' La cédula se muestra enmascarada; para buscar por cédula escribila completa.</p>' +
      '<div class="tabla-scroll"><table class="cupones"><thead><tr><th>Código</th><th>Nombre</th><th>Cédula</th><th>Celular</th><th>Registro</th><th>Estado</th><th></th></tr></thead>' +
      '<tbody>' + (filas || '<tr><td colspan="7">' + (d.q ? 'No hay ningún registro con esa búsqueda.' : 'Todavía no hay registros.') + '</td></tr>') + '</tbody></table></div>' +
      '<div id="confirmar-canje"></div></section>';
  }

  function seccionSorteo(d) {
    var vigente = d.sorteos.filter(function (s) { return s.estado === 'Vigente'; })[0];
    var anulados = d.sorteos.filter(function (s) { return s.estado !== 'Vigente'; });
    function tabla(s) {
      return '<div class="tabla-scroll"><table><thead><tr><th>Puesto</th><th>Nombre</th><th>Cédula</th><th>Celular</th><th>Mail</th><th>Cupón</th></tr></thead><tbody>' +
        s.puestos.map(function (p) {
          return '<tr><td><strong>' + (p.puesto === 'Ganador' ? '🏆 Ganador' : esc(p.puesto)) + '</strong></td><td>' + esc(p.nombre) + ' ' + esc(p.apellido) +
            '</td><td>' + esc(p.cedula) + '</td><td>' + esc(p.celular) + '</td><td>' + esc(p.mail) + '</td><td class="mono">' + esc(p.codigo) + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    }
    var html = '<section id="sorteo"><h2>Sorteo de ' + esc(d.premio) + '</h2>';
    if (vigente) {
      html += '<div class="tarjeta sorteo-res"><p style="margin-top:0"><strong>Sorteo ' + esc(vigente.id) + '</strong> · ' + esc(vigente.fecha) +
        ' · hecho por ' + esc(vigente.responsable) + ' entre ' + esc(vigente.participantes) + ' participantes.</p>' + tabla(vigente) +
        '<details style="margin-top:1rem"><summary>Anular este sorteo</summary>' +
        '<form id="anular" class="fila" style="margin-top:.75rem"><input type="hidden" id="anular-id" value="' + esc(vigente.id) + '">' +
        '<div><label for="motivo">Motivo (obligatorio)</label><input id="motivo" type="text" required minlength="3" maxlength="300"></div>' +
        '<button class="btn chico peligro" type="submit">Anular sorteo</button></form>' +
        '<p class="ayuda">El sorteo anulado queda en la planilla con el motivo, y se puede volver a sortear.</p></details></div>';
    } else {
      html += '<div class="tarjeta"><p style="margin-top:0">Elige al azar <strong>1 ganador y ' + d.suplentes + ' suplente(s)</strong> entre los <strong>' + d.registrados +
        ' registrados</strong>, con un generador aleatorio seguro. Cada persona tiene la misma chance. El resultado queda guardado en la pestaña Sorteo con fecha, hora y responsable.</p>' +
        '<form id="sortear"><label class="check"><input type="checkbox" id="confirmo" required>' +
        '<span>Confirmo que quiero hacer el sorteo ahora. Para repetirlo habrá que anularlo con un motivo.</span></label>' +
        '<button class="btn" type="submit"' + (d.registrados ? '' : ' disabled') + '>Sortear ganador y suplentes</button></form></div>';
    }
    if (anulados.length) {
      html += '<details><summary>Sorteos anulados (' + anulados.length + ')</summary>' + anulados.map(function (s) {
        return '<div class="tarjeta sorteo-res anulado"><p style="margin-top:0"><strong>' + esc(s.id) + '</strong> · ' + esc(s.fecha) + ' · ' + esc(s.responsable) +
          '<br>Anulado el ' + esc(s.fechaAnulacion) + ' por ' + esc(s.anuladoPor) + ': ' + esc(s.motivo) + '</p>' + tabla(s) + '</div>';
      }).join('') + '</details>';
    }
    return html + '</section>';
  }

  function seccionDescargas(d) {
    return '<section id="descargas"><h2>Descargar los datos</h2><div class="fila">' +
      '<button class="btn chico" type="button" id="csv-reg">Registros (CSV para Excel)</button>' +
      '<button class="btn chico" type="button" id="csv-sorteo">Sorteo (CSV para Excel)</button>' +
      (d.planilla ? '<a class="btn chico secundario" href="' + esc(d.planilla) + '" target="_blank" rel="noopener">Abrir la planilla de Google</a>' : '') +
      '</div><p class="ayuda">Desde la planilla también se puede bajar en Excel: Archivo › Descargar › Microsoft Excel (.xlsx). Sólo la abre quien tenga acceso a la cuenta de Google.</p></section>';
  }

  // ---------------- Eventos ----------------
  function enlazar() {
    document.getElementById('buscar').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var b = ev.target.querySelector('button[type=submit]');
      b.disabled = true; b.textContent = 'Buscando…';
      cargar(document.getElementById('q').value.trim());
    });
    var limpiar = document.getElementById('limpiar');
    if (limpiar) limpiar.addEventListener('click', function () { cargar(''); });

    main.querySelectorAll('[data-usar]').forEach(function (b) {
      b.addEventListener('click', function () {
        // Confirmación en dos pasos (sin ventanas emergentes)
        if (b.dataset.armado) return accion({ accion: 'marcarUsado', codigo: b.dataset.usar }, b);
        b.dataset.armado = '1';
        b.textContent = '¿Confirmás? Tocá de nuevo';
        b.classList.add('peligro');
        setTimeout(function () { if (document.body.contains(b) && !b.disabled) { delete b.dataset.armado; b.textContent = 'Marcar como usado'; b.classList.remove('peligro'); } }, 5000);
      });
    });
    main.querySelectorAll('[data-deshacer]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (b.dataset.armado) return accion({ accion: 'deshacerUso', codigo: b.dataset.deshacer }, b);
        b.dataset.armado = '1';
        b.textContent = '¿Deshacer el canje? Tocá de nuevo';
        setTimeout(function () { if (document.body.contains(b) && !b.disabled) { delete b.dataset.armado; b.textContent = 'Deshacer'; } }, 5000);
      });
    });

    var sortear = document.getElementById('sortear');
    if (sortear) sortear.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (!document.getElementById('confirmo').checked) { flash = { tipo: 'error', texto: 'Marcá la casilla de confirmación.' }; return pintar(); }
      accion({ accion: 'sortear', confirmo: true }, ev.target.querySelector('button'));
    });
    var anular = document.getElementById('anular');
    if (anular) anular.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var motivo = document.getElementById('motivo').value.trim();
      if (motivo.length < 3) { flash = { tipo: 'error', texto: 'Escribí el motivo de la anulación.' }; return pintar(); }
      accion({ accion: 'anularSorteo', id: document.getElementById('anular-id').value, motivo: motivo }, ev.target.querySelector('button'));
    });

    document.getElementById('csv-reg').addEventListener('click', function (ev) { descargar('registros', ev.target); });
    document.getElementById('csv-sorteo').addEventListener('click', function (ev) { descargar('sorteo', ev.target); });
  }

  function celda(v) {
    var s = String(v == null ? '' : v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return /[";\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  function descargar(cual, boton) {
    var txt = boton.textContent;
    boton.disabled = true; boton.textContent = 'Preparando…';
    api({ accion: 'exportar' }).then(function (r) {
      boton.disabled = false; boton.textContent = txt;
      if (!r.ok) { flash = { tipo: 'error', texto: r.error }; return pintar(); }
      var filas = r[cual];
      var csv = '﻿' + filas.map(function (f) { return f.map(celda).join(';'); }).join('\r\n') + '\r\n';
      var blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      var a = document.createElement('a');
      var hoy = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');
      a.href = URL.createObjectURL(blob);
      a.download = 'buemes-' + cual + '-' + hoy + '.csv';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
    }).catch(function (e) { boton.disabled = false; boton.textContent = txt; falloRed(e); });
  }

  if (TOKEN) { main.innerHTML = '<p class="cargando">Cargando…</p>'; cargar(''); } else { vistaLogin(); }
})();
