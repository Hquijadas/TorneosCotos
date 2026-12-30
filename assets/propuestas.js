/* ==========================================================================
   Módulo de propuestas ciudadanas (Envío de resultados + Cambio de horario)
   Sin contraseñas para vecinos; todo entra como "pendiente" para aprobación
   en 1 clic desde organizador/index.html.
   ========================================================================== */
(function (global) {
    'use strict';

    const Common = global.TorneosCommon;

    let ctx = null;
    let propuestasResultado = [];
    let solicitudesCambio = [];
    let modalEl = null;
    let huecoSeleccionado = null;
    let partidoActivo = null;

    function generarId(prefijo) {
        return prefijo + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
    }

    function asegurarModal() {
        if (modalEl) return modalEl;

        const overlay = document.createElement('div');
        overlay.id = 'modalPropuestasOverlay';
        overlay.className = 'bevel-modal-overlay';
        overlay.setAttribute('aria-hidden', 'true');
        overlay.innerHTML =
            '<div class="bevel-modal" role="dialog" aria-modal="true" aria-labelledby="bevelModalTitle">' +
                '<div class="bevel-modal-header">' +
                    '<div>' +
                        '<span class="bevel-modal-eyebrow" id="bevelModalEyebrow"></span>' +
                        '<h3 class="bevel-modal-title" id="bevelModalTitle"></h3>' +
                    '</div>' +
                    '<button type="button" class="bevel-modal-close" id="bevelModalClose" aria-label="Cerrar ventana">✕</button>' +
                '</div>' +
                '<div class="bevel-modal-body" id="bevelModalBody"></div>' +
            '</div>';

        document.body.appendChild(overlay);
        modalEl = overlay;

        overlay.addEventListener('click', function (e) {
            if (e.target === overlay) cerrarModal();
        });
        document.getElementById('bevelModalClose').addEventListener('click', cerrarModal);
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && modalEl.classList.contains('open')) {
                cerrarModal();
            }
        });

        return overlay;
    }

    function abrirModal(eyebrow, titulo, bodyHtml) {
        const overlay = asegurarModal();
        document.getElementById('bevelModalEyebrow').textContent = eyebrow;
        document.getElementById('bevelModalTitle').textContent = titulo;
        document.getElementById('bevelModalBody').innerHTML = bodyHtml;
        overlay.classList.add('open');
        overlay.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
    }

    function cerrarModal() {
        if (!modalEl) return;
        modalEl.classList.remove('open');
        modalEl.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
        huecoSeleccionado = null;
        partidoActivo = null;
    }

    function init(options) {
        ctx = options;
        const cfg = Common.CONFIG_DEPORTES[ctx.deporte];
        if (!cfg) return;

        // Consulta de un solo campo (sin necesidad de índice compuesto en Firestore)
        ctx.db.collection('resultados_propuestos')
            .where('estado', '==', 'pendiente')
            .onSnapshot(function (qs) {
                propuestasResultado = [];
                qs.forEach(function (doc) {
                    const data = doc.data() || {};
                    if (data.deporte === ctx.deporte) {
                        propuestasResultado.push(Object.assign({ id: doc.id }, data));
                    }
                });
                if (typeof ctx.onChange === 'function') ctx.onChange();
            }, function (err) {
                console.warn('No se pudieron cargar propuestas de resultado:', err.message);
            });

        if (cfg.permiteCambios) {
            ctx.db.collection('solicitudes_cambio')
                .where('estado', '==', 'pendiente')
                .onSnapshot(function (qs) {
                    solicitudesCambio = [];
                    qs.forEach(function (doc) {
                        const data = doc.data() || {};
                        if (data.deporte === ctx.deporte) {
                            solicitudesCambio.push(Object.assign({ id: doc.id }, data));
                        }
                    });
                    if (typeof ctx.onChange === 'function') ctx.onChange();
                }, function (err) {
                    console.warn('No se pudieron cargar solicitudes de cambio:', err.message);
                });
        }

        document.addEventListener('click', function (e) {
            const btn = e.target.closest('.card-action-pill[data-prop-action]');
            if (!btn) return;
            const accion = btn.getAttribute('data-prop-action');
            const matchId = btn.getAttribute('data-match-id');
            const lista = (typeof ctx.getPartidos === 'function') ? ctx.getPartidos() : [];
            const partido = lista.find(function (m) { return m && m.id === matchId; });
            if (!partido) return;

            if (accion === 'resultado') {
                abrirModalResultado(partido);
            } else if (accion === 'cambio' && cfg.permiteCambios) {
                abrirModalCambio(partido);
            }
        });
    }

    function obtenerEtiquetaPartido(partido) {
        return partido.ronda === 'Grupos' ? (partido.grupo || 'Grupos') : (partido.cruce || partido.ronda || 'Eliminatoria');
    }

    function renderAccionesPartido(partido) {
        if (!ctx || !partido || partido.jugado) return '';
        const n1 = partido.nombre1 || '';
        const n2 = partido.nombre2 || '';
        if (!n1 || !n2 || n1 === 'Por definir' || n2 === 'Por definir') return '';
        if (Common.esEquipoDescansa(n1) || Common.esEquipoDescansa(n2)) return '';

        const cfg = Common.CONFIG_DEPORTES[ctx.deporte];
        const propRes = propuestasResultado.find(function (p) { return p.partidoId === partido.id; });
        const propCambio = solicitudesCambio.find(function (s) { return s.partidoId === partido.id; });

        let statusHtml = '';
        if (propRes) {
            statusHtml +=
                '<div class="pending-chip pending-score">' +
                    '⏳ Resultado enviado: <b>' + Common.escapeHtml(propRes.resultadoTexto) + '</b> (pendiente de aprobar)' +
                '</div>';
        }
        if (propCambio) {
            statusHtml +=
                '<div class="pending-chip pending-move">' +
                    '🔄 Cambio pedido: <b>' + Common.escapeHtml(propCambio.diaPropuesto) + ' · ' + Common.escapeHtml(propCambio.horaPropuesta) + ' · ' + Common.escapeHtml(propCambio.pistaPropuesta) + '</b> (pendiente)' +
                '</div>';
        }

        const btnResultado =
            '<button type="button" class="card-action-pill" data-prop-action="resultado" data-match-id="' + Common.escapeHtml(partido.id) + '">' +
                (propRes ? '📝 Reenviar resultado' : '📝 Enviar resultado') +
            '</button>';

        const btnCambio = cfg && cfg.permiteCambios
            ? '<button type="button" class="card-action-pill" data-prop-action="cambio" data-match-id="' + Common.escapeHtml(partido.id) + '">' +
                  (propCambio ? '🔄 Otro cambio' : '🔄 Pedir cambio') +
              '</button>'
            : '';

        return statusHtml + '<div class="card-actions-row">' + btnResultado + btnCambio + '</div>';
    }

    /* ======================================================================
       MODAL 1: ENVIAR RESULTADO (Todos los deportes)
       ====================================================================== */
    function abrirModalResultado(partido) {
        partidoActivo = partido;
        const cfg = Common.CONFIG_DEPORTES[ctx.deporte];
        const esFinal = partido.ronda !== 'Grupos';
        const etiqueta = obtenerEtiquetaPartido(partido);
        const eyebrow = cfg.icono + ' ' + cfg.nombre + (partido.categoria ? ' · ' + partido.categoria : '') + ' · ' + etiqueta;

        let camposResultado = '';
        if (ctx.deporte === 'futbol' && !esFinal) {
            camposResultado =
                '<div class="modal-score-grid">' +
                    '<div class="modal-score-col">' +
                        '<label for="propG1">' + Common.escapeHtml(partido.nombre1) + '</label>' +
                        '<input type="number" id="propG1" class="modal-num-input" min="0" max="99" inputmode="numeric" placeholder="0" required>' +
                    '</div>' +
                    '<span class="modal-score-sep">-</span>' +
                    '<div class="modal-score-col">' +
                        '<label for="propG2">' + Common.escapeHtml(partido.nombre2) + '</label>' +
                        '<input type="number" id="propG2" class="modal-num-input" min="0" max="99" inputmode="numeric" placeholder="0" required>' +
                    '</div>' +
                '</div>';
        } else if (ctx.deporte === 'mus' || (ctx.deporte === 'padel' && !esFinal)) {
            const maxVal = ctx.deporte === 'mus' ? 5 : 25;
            camposResultado =
                '<div class="modal-score-grid">' +
                    '<div class="modal-score-col">' +
                        '<label for="propJ1">' + Common.escapeHtml(partido.nombre1) + '</label>' +
                        '<input type="number" id="propJ1" class="modal-num-input" min="0" max="' + maxVal + '" inputmode="numeric" placeholder="0" required>' +
                    '</div>' +
                    '<span class="modal-score-sep">-</span>' +
                    '<div class="modal-score-col">' +
                        '<label for="propJ2">' + Common.escapeHtml(partido.nombre2) + '</label>' +
                        '<input type="number" id="propJ2" class="modal-num-input" min="0" max="' + maxVal + '" inputmode="numeric" placeholder="0" required>' +
                    '</div>' +
                '</div>' +
                (ctx.deporte === 'mus' ? '<p class="modal-hint">En Mus no hay empates (al mejor de 2 juegos de 40 tantos).</p>' : '<p class="modal-hint">Introduce los juegos conseguidos por cada pareja (ej. 9 - 5).</p>');
        } else if (ctx.deporte === 'tenis' && !esFinal) {
            camposResultado =
                '<div class="modal-field">' +
                    '<label for="propTenisSets">Marcador por sets</label>' +
                    '<input type="text" id="propTenisSets" class="modal-input" placeholder="Ej: 6-4, 4-6, 10-8" maxlength="80" required>' +
                    '<p class="modal-hint" id="tenisPreviewHint">En Super Tie-Break (3.er set ≥10 pts) suma 1 set y 1-0 en juegos.</p>' +
                '</div>';
        } else {
            // Eliminatoria de Fútbol, Pádel o Tenis
            const placeholder = ctx.deporte === 'futbol' ? 'Ej: 2-2 (Pen 4-3)' : 'Ej: 6-4, 4-6, 10-8';
            camposResultado =
                '<div class="modal-field">' +
                    '<label for="propFinalTexto">Marcador final</label>' +
                    '<input type="text" id="propFinalTexto" class="modal-input" placeholder="' + placeholder + '" maxlength="80" required>' +
                '</div>' +
                '<div class="modal-field">' +
                    '<label for="propFinalGanador">¿Quién ha ganado?</label>' +
                    '<select id="propFinalGanador" class="modal-input" required>' +
                        '<option value="">Selecciona ganador...</option>' +
                        '<option value="1">' + Common.escapeHtml(partido.nombre1) + '</option>' +
                        '<option value="2">' + Common.escapeHtml(partido.nombre2) + '</option>' +
                    '</select>' +
                '</div>';
        }

        const html =
            '<div class="modal-match-summary">' +
                '<b>' + Common.escapeHtml(partido.nombre1) + '</b>' +
                '<span class="modal-vs">VS</span>' +
                '<b>' + Common.escapeHtml(partido.nombre2) + '</b>' +
            '</div>' +
            '<form id="formPropuestaResultado" novalidate>' +
                camposResultado +
                '<div class="modal-field">' +
                    '<label for="propNombreEnvio">Tu nombre</label>' +
                    '<input type="text" id="propNombreEnvio" class="modal-input" placeholder="Ej: Carlos (solo nombre, sin teléfono)" maxlength="80" required>' +
                '</div>' +
                '<div class="modal-field">' +
                    '<label for="propComentario">Observación (opcional)</label>' +
                    '<input type="text" id="propComentario" class="modal-input" placeholder="Ej: Retirada por lesión, super tie-break..." maxlength="200">' +
                '</div>' +
                '<div id="modalFormError" class="modal-error" role="alert"></div>' +
                '<div class="modal-footer-btns">' +
                    '<button type="submit" id="btnEnviarPropuesta" class="modal-btn-primary">Enviar para aprobación</button>' +
                '</div>' +
            '</form>';

        abrirModal(eyebrow, 'Enviar resultado', html);

        const tenisInput = document.getElementById('propTenisSets');
        if (tenisInput) {
            tenisInput.addEventListener('input', function () {
                const hint = document.getElementById('tenisPreviewHint');
                const val = tenisInput.value.trim();
                if (!val) {
                    hint.textContent = 'En Super Tie-Break (3.er set ≥10 pts) suma 1 set y 1-0 en juegos.';
                    return;
                }
                const parsed = Common.parsearMarcadorTenis(val);
                if (parsed.error) {
                    hint.textContent = '⚠️ ' + parsed.error;
                } else {
                    const ganador = parsed.sets1 > parsed.sets2 ? partido.nombre1 : partido.nombre2;
                    hint.textContent = '✓ ' + parsed.sets1 + '-' + parsed.sets2 + ' sets · ' + parsed.juegos1 + '-' + parsed.juegos2 + ' juegos · Gana ' + ganador;
                }
            });
        }

        document.getElementById('formPropuestaResultado').addEventListener('submit', function (e) {
            e.preventDefault();
            enviarPropuestaResultado(partido);
        });
    }

    function mostrarErrorModal(msg) {
        const el = document.getElementById('modalFormError');
        if (!el) return;
        el.textContent = msg;
        el.classList.add('visible');
    }

    function enviarPropuestaResultado(partido) {
        const errEl = document.getElementById('modalFormError');
        if (errEl) { errEl.textContent = ''; errEl.classList.remove('visible'); }

        const cfg = Common.CONFIG_DEPORTES[ctx.deporte];
        const esFinal = partido.ronda !== 'Grupos';
        const enviadoPor = (document.getElementById('propNombreEnvio').value || '').trim();
        const comentario = (document.getElementById('propComentario').value || '').trim();

        if (!enviadoPor) {
            mostrarErrorModal('Escribe tu nombre para que el organizador sepa quién envía el marcador.');
            return;
        }

        const newId = generarId('RES');
        const payload = {
            id: newId,
            deporte: ctx.deporte,
            coleccion: cfg.coleccionPartidos,
            partidoId: partido.id,
            categoria: partido.categoria || '',
            ronda: partido.ronda || 'Grupos',
            etiqueta: obtenerEtiquetaPartido(partido),
            nombre1: partido.nombre1,
            nombre2: partido.nombre2,
            goles1: null,
            goles2: null,
            juegos1: null,
            juegos2: null,
            sets1: null,
            sets2: null,
            resultadoTexto: '',
            ganadorPos: '',
            ganadorId: '',
            ganadorNombre: '',
            enviadoPor: enviadoPor.slice(0, 80),
            comentario: comentario.slice(0, 200),
            estado: 'pendiente',
            creadoEn: Date.now()
        };

        if (ctx.deporte === 'futbol' && !esFinal) {
            const v1 = document.getElementById('propG1').value.trim();
            const v2 = document.getElementById('propG2').value.trim();
            if (v1 === '' || v2 === '') return mostrarErrorModal('Introduce los goles de ambos equipos.');
            const g1 = parseInt(v1, 10);
            const g2 = parseInt(v2, 10);
            if (Number.isNaN(g1) || Number.isNaN(g2) || g1 < 0 || g2 < 0 || g1 > 200 || g2 > 200) {
                return mostrarErrorModal('Introduce goles válidos (entre 0 y 200).');
            }
            payload.goles1 = g1;
            payload.goles2 = g2;
            payload.resultadoTexto = g1 + ' - ' + g2;
        } else if (ctx.deporte === 'mus' || (ctx.deporte === 'padel' && !esFinal)) {
            const v1 = document.getElementById('propJ1').value.trim();
            const v2 = document.getElementById('propJ2').value.trim();
            if (v1 === '' || v2 === '') return mostrarErrorModal('Introduce los juegos de ambas parejas.');
            const j1 = parseInt(v1, 10);
            const j2 = parseInt(v2, 10);
            if (Number.isNaN(j1) || Number.isNaN(j2) || j1 < 0 || j2 < 0 || j1 > 200 || j2 > 200) {
                return mostrarErrorModal('Introduce números enteros válidos.');
            }
            if (ctx.deporte === 'mus' && j1 === j2) {
                return mostrarErrorModal('En el Mus no hay empate. Revisa el resultado.');
            }
            payload.juegos1 = j1;
            payload.juegos2 = j2;
            payload.resultadoTexto = j1 + ' - ' + j2;
            if (esFinal) {
                payload.ganadorPos = j1 > j2 ? '1' : '2';
                payload.ganadorId = j1 > j2 ? (partido.id1 || '') : (partido.id2 || '');
                payload.ganadorNombre = j1 > j2 ? partido.nombre1 : partido.nombre2;
            }
        } else if (ctx.deporte === 'tenis' && !esFinal) {
            const texto = document.getElementById('propTenisSets').value.trim();
            if (!texto) return mostrarErrorModal('Escribe el marcador por sets, ej: 6-4, 6-2.');
            const parsed = Common.parsearMarcadorTenis(texto);
            if (parsed.error) return mostrarErrorModal(parsed.error);
            payload.sets1 = parsed.sets1;
            payload.sets2 = parsed.sets2;
            payload.juegos1 = parsed.juegos1;
            payload.juegos2 = parsed.juegos2;
            payload.resultadoTexto = texto.slice(0, 100);
            payload.ganadorPos = parsed.sets1 > parsed.sets2 ? '1' : '2';
            payload.ganadorId = parsed.sets1 > parsed.sets2 ? (partido.id1 || '') : (partido.id2 || '');
            payload.ganadorNombre = parsed.sets1 > parsed.sets2 ? partido.nombre1 : partido.nombre2;
        } else {
            const texto = document.getElementById('propFinalTexto').value.trim();
            const ganPos = document.getElementById('propFinalGanador').value;
            if (!texto || (ganPos !== '1' && ganPos !== '2')) {
                return mostrarErrorModal('Escribe el marcador final y selecciona el ganador.');
            }
            payload.resultadoTexto = texto.slice(0, 100);
            payload.ganadorPos = ganPos;
            payload.ganadorId = ganPos === '1' ? (partido.id1 || '') : (partido.id2 || '');
            payload.ganadorNombre = ganPos === '1' ? partido.nombre1 : partido.nombre2;
        }

        const btn = document.getElementById('btnEnviarPropuesta');
        btn.disabled = true;
        btn.textContent = 'Enviando...';

        ctx.db.collection('resultados_propuestos').doc(newId).set(payload)
            .then(function () {
                document.getElementById('bevelModalBody').innerHTML =
                    '<div class="modal-success-box">' +
                        '<div class="modal-success-icon">✓</div>' +
                        '<h4>¡Resultado enviado!</h4>' +
                        '<p>Hemos registrado <b>' + Common.escapeHtml(payload.resultadoTexto) + '</b> para revisión del organizador. Se publicará en cuanto lo apruebe.</p>' +
                        '<button type="button" class="modal-btn-primary" id="btnCerrarExito">Volver al torneo</button>' +
                    '</div>';
                document.getElementById('btnCerrarExito').addEventListener('click', cerrarModal);
            })
            .catch(function (err) {
                btn.disabled = false;
                btn.textContent = 'Enviar para aprobación';
                mostrarErrorModal('No se pudo enviar el resultado (' + err.message + '). Comprueba que las reglas de Firestore estén actualizadas.');
            });
    }

    /* ======================================================================
       MODAL 2: PEDIR CAMBIO DE HORARIO (Pádel, Tenis y Fútbol — NO Mus)
       ====================================================================== */
    function abrirModalCambio(partido) {
        partidoActivo = partido;
        huecoSeleccionado = null;

        const cfg = Common.CONFIG_DEPORTES[ctx.deporte];
        const listaPartidos = (typeof ctx.getPartidos === 'function') ? ctx.getPartidos() : [];
        const dias = Common.obtenerDiasDeporte(ctx.deporte, listaPartidos);
        const diaInicial = (partido.dia && dias.indexOf(partido.dia) !== -1) ? partido.dia : (dias[0] || '');
        const etiqueta = obtenerEtiquetaPartido(partido);
        const eyebrow = cfg.icono + ' ' + cfg.nombre + (partido.categoria ? ' · ' + partido.categoria : '') + ' · ' + etiqueta;

        const actualTexto = (partido.dia && partido.hora)
            ? (partido.dia + ' · ' + partido.hora + (partido.pista ? ' · ' + partido.pista : ''))
            : 'Sin horario asignado todavía';

        const opcionesDia = dias.map(function (d) {
            return '<option value="' + Common.escapeHtml(d) + '" ' + (d === diaInicial ? 'selected' : '') + '>🗓️ ' + Common.escapeHtml(d) + '</option>';
        }).join('');

        const html =
            '<div class="modal-match-summary">' +
                '<b>' + Common.escapeHtml(partido.nombre1) + '</b>' +
                '<span class="modal-vs">VS</span>' +
                '<b>' + Common.escapeHtml(partido.nombre2) + '</b>' +
                '<div class="modal-current-slot">Horario actual: ' + Common.escapeHtml(actualTexto) + '</div>' +
            '</div>' +
            '<form id="formSolicitudCambio" novalidate>' +
                '<div class="modal-field">' +
                    '<label for="cambioDiaSelect">1. Elige el nuevo día</label>' +
                    '<select id="cambioDiaSelect" class="modal-input">' + opcionesDia + '</select>' +
                '</div>' +
                '<div class="modal-field">' +
                    '<label>2. Elige un hueco libre</label>' +
                    '<div id="listaHuecosLibres" class="slots-grid"></div>' +
                    '<div id="avisoConflictoHueco" class="modal-warning" style="display:none;"></div>' +
                '</div>' +
                '<div class="modal-field">' +
                    '<label for="cambioNombre">Tu nombre</label>' +
                    '<input type="text" id="cambioNombre" class="modal-input" placeholder="Ej: Laura (solo nombre, sin teléfono)" maxlength="80" required>' +
                '</div>' +
                '<label class="modal-checkbox-row">' +
                    '<input type="checkbox" id="cambioRivalOk">' +
                    '<span>Ya lo he hablado con el rival y está de acuerdo</span>' +
                '</label>' +
                '<div class="modal-field">' +
                    '<label for="cambioMotivo">Motivo (opcional)</label>' +
                    '<input type="text" id="cambioMotivo" class="modal-input" placeholder="Ej: Viaje, trabajo, otro partido..." maxlength="200">' +
                '</div>' +
                '<div id="modalFormError" class="modal-error" role="alert"></div>' +
                '<div class="modal-footer-btns">' +
                    '<button type="submit" id="btnEnviarCambio" class="modal-btn-primary">Solicitar cambio</button>' +
                '</div>' +
            '</form>';

        abrirModal(eyebrow, 'Solicitar cambio de partido', html);

        const diaSelect = document.getElementById('cambioDiaSelect');
        function pintarHuecosDelDia() {
            huecoSeleccionado = null;
            const aviso = document.getElementById('avisoConflictoHueco');
            if (aviso) { aviso.style.display = 'none'; aviso.textContent = ''; }

            const dia = diaSelect.value;
            const huecos = Common.calcularHuecosLibres({
                deporte: ctx.deporte,
                partido: partido,
                partidos: (typeof ctx.getPartidos === 'function') ? ctx.getPartidos() : [],
                solicitudesPendientes: solicitudesCambio,
                dia: dia
            });

            const cont = document.getElementById('listaHuecosLibres');
            if (huecos.length === 0) {
                cont.innerHTML = '<div class="slots-empty">No quedan huecos libres el ' + Common.escapeHtml(dia) + '. Prueba con otro día.</div>';
                return;
            }

            cont.innerHTML = huecos.map(function (h, idx) {
                const badges = [];
                if (h.choqueJugador) badges.push('<span class="slot-flag warn">⚠️ Choque</span>');
                if (h.yaSolicitado) badges.push('<span class="slot-flag info">⏳ Pedido</span>');
                return (
                    '<button type="button" class="slot-chip" data-slot-idx="' + idx + '">' +
                        '<span class="slot-time">' + Common.escapeHtml(h.hora) + '</span>' +
                        '<span class="slot-court">' + Common.escapeHtml(h.pista) + '</span>' +
                        (badges.length ? '<span class="slot-flags">' + badges.join('') + '</span>' : '') +
                    '</button>'
                );
            }).join('');

            cont.onclick = function (ev) {
                const chip = ev.target.closest('.slot-chip[data-slot-idx]');
                if (!chip) return;
                const idx = parseInt(chip.getAttribute('data-slot-idx'), 10);
                huecoSeleccionado = huecos[idx];

                cont.querySelectorAll('.slot-chip').forEach(function (c) { c.classList.remove('selected'); });
                chip.classList.add('selected');

                if (huecoSeleccionado.choqueJugador) {
                    const c = huecoSeleccionado.choqueJugador;
                    aviso.textContent = '⚠️ Aviso: uno de los jugadores/equipos ya tiene otro partido a las ' + huecoSeleccionado.hora + ' (' + (c.nombre1 || '') + ' vs ' + (c.nombre2 || '') + ').';
                    aviso.style.display = 'block';
                } else if (huecoSeleccionado.yaSolicitado) {
                    aviso.textContent = 'ℹ️ Otro partido también ha solicitado este hueco; el organizador confirmará cuál se asigna.';
                    aviso.style.display = 'block';
                } else {
                    aviso.style.display = 'none';
                    aviso.textContent = '';
                }
            };
        }

        diaSelect.addEventListener('change', pintarHuecosDelDia);
        pintarHuecosDelDia();

        document.getElementById('formSolicitudCambio').addEventListener('submit', function (e) {
            e.preventDefault();
            enviarSolicitudCambio(partido);
        });
    }

    function enviarSolicitudCambio(partido) {
        const errEl = document.getElementById('modalFormError');
        if (errEl) { errEl.textContent = ''; errEl.classList.remove('visible'); }

        if (!huecoSeleccionado) {
            return mostrarErrorModal('Selecciona primero un hueco libre en la cuadrícula.');
        }

        const solicitadoPor = (document.getElementById('cambioNombre').value || '').trim();
        const rivalConfirmado = document.getElementById('cambioRivalOk').checked;
        const motivo = (document.getElementById('cambioMotivo').value || '').trim();

        if (!solicitadoPor) {
            return mostrarErrorModal('Escribe tu nombre para registrar la solicitud.');
        }

        const cfg = Common.CONFIG_DEPORTES[ctx.deporte];
        const newId = generarId('CHG');
        const payload = {
            id: newId,
            deporte: ctx.deporte,
            coleccion: cfg.coleccionPartidos,
            partidoId: partido.id,
            categoria: partido.categoria || '',
            ronda: partido.ronda || 'Grupos',
            etiqueta: obtenerEtiquetaPartido(partido),
            nombre1: partido.nombre1,
            nombre2: partido.nombre2,
            diaActual: partido.dia || '',
            horaActual: partido.hora || '',
            pistaActual: partido.pista || '',
            diaPropuesto: huecoSeleccionado.dia,
            horaPropuesta: huecoSeleccionado.hora,
            pistaPropuesta: huecoSeleccionado.pista,
            solicitadoPor: solicitadoPor.slice(0, 80),
            rivalConfirmado: Boolean(rivalConfirmado),
            motivo: motivo.slice(0, 200),
            estado: 'pendiente',
            creadoEn: Date.now()
        };

        const btn = document.getElementById('btnEnviarCambio');
        btn.disabled = true;
        btn.textContent = 'Enviando solicitud...';

        ctx.db.collection('solicitudes_cambio').doc(newId).set(payload)
            .then(function () {
                const msgWa =
                    'Hola! He pedido cambiar nuestro partido de ' + cfg.nombre +
                    (partido.categoria ? ' (' + partido.categoria + ')' : '') +
                    ': ' + partido.nombre1 + ' vs ' + partido.nombre2 +
                    ' al ' + payload.diaPropuesto + ' a las ' + payload.horaPropuesta +
                    ' en ' + payload.pistaPropuesta + '. Queda pendiente de que lo apruebe la organización. ¿Os viene bien?';
                const waUrl = 'https://wa.me/?text=' + encodeURIComponent(msgWa);

                document.getElementById('bevelModalBody').innerHTML =
                    '<div class="modal-success-box">' +
                        '<div class="modal-success-icon">✓</div>' +
                        '<h4>¡Solicitud enviada!</h4>' +
                        '<p>Propuesta: <b>' + Common.escapeHtml(payload.diaPropuesto) + ' · ' + Common.escapeHtml(payload.horaPropuesta) + ' · ' + Common.escapeHtml(payload.pistaPropuesta) + '</b>.<br>El organizador la revisará y, al aprobarla, se actualizará automáticamente en la web.</p>' +
                        '<a href="' + waUrl + '" target="_blank" rel="noopener noreferrer" class="modal-btn-whatsapp">💬 Avisar al rival por WhatsApp</a>' +
                        '<button type="button" class="modal-btn-secondary" id="btnCerrarCambioExito">Volver al torneo</button>' +
                    '</div>';
                document.getElementById('btnCerrarCambioExito').addEventListener('click', cerrarModal);
            })
            .catch(function (err) {
                btn.disabled = false;
                btn.textContent = 'Solicitar cambio';
                mostrarErrorModal('No se pudo enviar la solicitud (' + err.message + '). Comprueba que las reglas de Firestore estén actualizadas.');
            });
    }

    global.TorneosPropuestas = {
        init: init,
        renderAccionesPartido: renderAccionesPartido,
        abrirModalResultado: abrirModalResultado,
        abrirModalCambio: abrirModalCambio,
        cerrarModal: cerrarModal
    };
})(window);
