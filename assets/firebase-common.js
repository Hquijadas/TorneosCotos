/* ==========================================================================
   Módulo compartido — Firebase, utilidades seguras, horarios y autenticación
   ========================================================================== */
(function (global) {
    'use strict';

    const FIREBASE_CONFIG = {
        apiKey: "AIzaSyAEsULVtB_DGK65CseESvzAunU3_MjjaiI",
        authDomain: "padel-4d591.firebaseapp.com",
        projectId: "padel-4d591",
        storageBucket: "padel-4d591.firebasestorage.app",
        messagingSenderId: "8047356944",
        appId: "1:8047356944:web:db6ea9e5d99ba371b2ae95",
        measurementId: "G-1T4924FJ7E"
    };

    const DIAS_TORNEO = [
        "L 13", "M 14", "X 15", "J 16", "V 17", "S 18", "D 19",
        "L 20", "M 21", "X 22", "J 23", "V 24", "S 25", "D 26", "L 27", "M 28"
    ];

    /* Configuración oficial de deportes, colecciones, pistas y franjas */
    const CONFIG_DEPORTES = {
        futbol: {
            key: "futbol",
            nombre: "Fútbol",
            icono: "⚽",
            coleccionPartidos: "partidos_futbol",
            permiteCambios: true,
            campoLabel: "Campo",
            pistas: ["Campo Segunda Fase", "Campo Polideportivo"],
            pistasPorCategoria: {
                "Senior": ["Campo Segunda Fase"],
                "Infantil": ["Campo Polideportivo"]
            },
            dias: ["J 16", "V 17", "S 18", "D 19", "L 20", "M 21", "X 22", "J 23", "V 24", "S 25"],
            horas: ["17:00", "18:00", "19:00", "20:00", "21:00", "22:00"],
            mapaAvance: {
                "Semi 1": { next: "Final", pos: 1 },
                "Semi 2": { next: "Final", pos: 2 }
            }
        },
        padel: {
            key: "padel",
            nombre: "Pádel",
            icono: "🎾",
            coleccionPartidos: "partidos",
            permiteCambios: true,
            campoLabel: "Pista",
            pistas: ["Pista 1", "Pista 2", "Pista 5ª Fase"],
            dias: ["X 15", "J 16", "V 17", "S 18", "D 19", "L 20", "M 21", "X 22", "J 23", "V 24", "S 25", "D 26"],
            horas: ["10:00", "11:00", "12:00", "13:00", "17:00", "18:00", "19:00", "20:00", "21:00", "22:00"],
            mapaAvance: {
                "1º A vs 2º C": { next: "Semi 1", pos: 1 }, "1º B vs 2º D": { next: "Semi 1", pos: 2 },
                "1º C vs 2º A": { next: "Semi 2", pos: 1 }, "1º D vs 2º B": { next: "Semi 2", pos: 2 },
                "Semi 1": { next: "Final", pos: 1 }, "Semi 2": { next: "Final", pos: 2 }
            }
        },
        tenis: {
            key: "tenis",
            nombre: "Tenis",
            icono: "🎾",
            coleccionPartidos: "tenis_partidos",
            permiteCambios: true,
            campoLabel: "Pista",
            pistas: ["Pista 1", "Pista 2", "Pista Primera Fase"],
            dias: ["X 15", "J 16", "V 17", "S 18", "D 19", "L 20", "M 21", "X 22", "J 23", "V 24", "S 25"],
            horas: ["10:00", "11:00", "12:00", "13:00", "17:00", "18:00", "19:00", "20:00", "21:00", "22:00"],
            mapaAvance: {
                "1º A vs 2º C": { next: "Semi 1", pos: 1 }, "1º B vs 2º D": { next: "Semi 1", pos: 2 },
                "1º C vs 2º A": { next: "Semi 2", pos: 1 }, "1º D vs 2º B": { next: "Semi 2", pos: 2 },
                "Semi 1": { next: "Final", pos: 1 }, "Semi 2": { next: "Final", pos: 2 }
            }
        },
        mus: {
            key: "mus",
            nombre: "Mus",
            icono: "🃏",
            coleccionPartidos: "partidos_mus",
            permiteCambios: false,
            campoLabel: "Mesa",
            pistas: [],
            dias: ["S 18", "D 19"],
            horas: [],
            mapaAvance: {
                "Octavos 1": { next: "Cuartos 1", pos: 1 }, "Octavos 2": { next: "Cuartos 1", pos: 2 },
                "Octavos 3": { next: "Cuartos 2", pos: 1 }, "Octavos 4": { next: "Cuartos 2", pos: 2 },
                "Octavos 5": { next: "Cuartos 3", pos: 1 }, "Octavos 6": { next: "Cuartos 3", pos: 2 },
                "Octavos 7": { next: "Cuartos 4", pos: 1 }, "Octavos 8": { next: "Cuartos 4", pos: 2 },
                "Cuartos 1": { next: "Semifinal 1", pos: 1 }, "Cuartos 2": { next: "Semifinal 1", pos: 2 },
                "Cuartos 3": { next: "Semifinal 2", pos: 1 }, "Cuartos 4": { next: "Semifinal 2", pos: 2 },
                "Semifinal 1": { next: "Final", pos: 1 }, "Semifinal 2": { next: "Final", pos: 2 }
            }
        }
    };

    function initFirebase(options) {
        const opts = options || {};
        if (!firebase.apps.length) {
            firebase.initializeApp(FIREBASE_CONFIG);
        }

        const db = firebase.firestore();
        try {
            db.settings({
                experimentalForceLongPolling: true,
                useFetchStreams: false
            });
        } catch (err) {
            console.warn("No fue necesario reaplicar db.settings():", err.message);
        }

        const result = { db: db };
        if (opts.withAuth && typeof firebase.auth === 'function') {
            result.auth = firebase.auth();
        }
        return result;
    }

    function escapeHtml(value) {
        if (value === null || value === undefined) return '';
        return String(value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function normalizarTexto(value) {
        return String(value || '')
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/\s+/g, ' ')
            .trim();
    }

    function esEquipoDescansa(nombre) {
        if (!nombre) return false;
        const limpio = String(nombre).trim().toUpperCase();
        return limpio === 'DESCANSA' || limpio === 'BYE';
    }

    function obtenerIndiceDia(dia) {
        if (!dia) return Number.MAX_SAFE_INTEGER;
        const limpio = String(dia).trim();
        const idx = DIAS_TORNEO.indexOf(limpio);
        if (idx !== -1) return idx;

        const match = limpio.match(/(\d+)/);
        if (match) {
            return 100 + parseInt(match[1], 10);
        }
        return 999;
    }

    function compararPartidosPorHorario(a, b) {
        if (!a.dia && !b.dia) return 0;
        if (!a.dia) return 1;
        if (!b.dia) return -1;

        const diffDia = obtenerIndiceDia(a.dia) - obtenerIndiceDia(b.dia);
        if (diffDia !== 0) return diffDia;

        return String(a.hora || '').localeCompare(String(b.hora || ''));
    }

    function obtenerHtmlHorario(partido, options) {
        const opts = options || {};
        const esFinal = Boolean(opts.esFinal);
        const campoDefecto = opts.campoLabel || 'Sin Pista';
        const textoPendiente = opts.textoPendiente || '🕒 Horario por definir';

        if (partido.dia && partido.hora) {
            const clasePista = esFinal ? 'pista-badge final-pista' : 'pista-badge';
            return (
                '<div class="info-horario">' +
                    '<span class="' + clasePista + '">' + escapeHtml(partido.pista || campoDefecto) + '</span>' +
                    '<span class="horario-fecha">🗓️ ' + escapeHtml(partido.dia) + ' · 🕒 ' + escapeHtml(partido.hora) + '</span>' +
                '</div>'
            );
        }
        return '<div class="result-pending" style="margin-top: 10px;">' + escapeHtml(textoPendiente) + '</div>';
    }

    /**
     * Analiza un marcador de tenis (ej. "6-4, 4-6, 10-8").
     * Si el tercer set tras empate 1-1 es un Super Tie-Break (>= 10 puntos),
     * suma 1 set y 1-0 en juegos (regla ITF/ATP).
     */
    function parsearMarcadorTenis(texto) {
        const regex = /(\d+)\s*-\s*(\d+)/g;
        const parciales = [];
        let match;

        while ((match = regex.exec(String(texto || ''))) !== null) {
            parciales.push([parseInt(match[1], 10), parseInt(match[2], 10)]);
        }

        if (parciales.length === 0) {
            return { error: "Formato no reconocido. Usa guiones para separar los juegos, ej: 6-4, 6-2" };
        }

        let sets1 = 0, sets2 = 0, juegos1 = 0, juegos2 = 0;

        for (let i = 0; i < parciales.length; i++) {
            const j1 = parciales[i][0];
            const j2 = parciales[i][1];

            if (j1 === j2) {
                return { error: 'El parcial "' + j1 + '-' + j2 + '" no puede ser empate.' };
            }

            const esSuperTieBreak = (i === 2 && sets1 === 1 && sets2 === 1 && Math.max(j1, j2) >= 10);

            if (esSuperTieBreak) {
                if (j1 > j2) { sets1++; juegos1 += 1; }
                else { sets2++; juegos2 += 1; }
            } else {
                juegos1 += j1;
                juegos2 += j2;
                if (j1 > j2) sets1++;
                else sets2++;
            }
        }

        if (sets1 === sets2) {
            return { error: "El partido no puede acabar en empate a sets." };
        }

        return { sets1: sets1, sets2: sets2, juegos1: juegos1, juegos2: juegos2 };
    }

    /* Utilidades compartidas de pistas, días, horas y conflictos */
    function obtenerPistasParaPartido(deporteKey, categoria, partidos) {
        const cfg = CONFIG_DEPORTES[deporteKey];
        if (!cfg) return [];

        if (cfg.pistasPorCategoria && categoria && cfg.pistasPorCategoria[categoria]) {
            return cfg.pistasPorCategoria[categoria].slice();
        }

        const set = new Set(cfg.pistas || []);
        (partidos || []).forEach(function (m) {
            if (m && m.pista && (!categoria || !cfg.pistasPorCategoria || m.categoria === categoria)) {
                set.add(m.pista);
            }
        });
        return Array.from(set);
    }

    function obtenerDiasDeporte(deporteKey, partidos) {
        const cfg = CONFIG_DEPORTES[deporteKey];
        const set = new Set((cfg && cfg.dias) || []);
        (partidos || []).forEach(function (m) {
            if (m && m.dia) set.add(m.dia);
        });
        return Array.from(set).sort(function (a, b) {
            return obtenerIndiceDia(a) - obtenerIndiceDia(b);
        });
    }

    function obtenerHorasDeporte(deporteKey, partidos) {
        const cfg = CONFIG_DEPORTES[deporteKey];
        const set = new Set((cfg && cfg.horas) || []);
        (partidos || []).forEach(function (m) {
            if (m && m.hora) set.add(m.hora);
        });
        return Array.from(set).sort(function (a, b) {
            return String(a).localeCompare(String(b));
        });
    }

    function extraerNombresParticipantes(nombreCompuesto) {
        if (!nombreCompuesto) return [];
        return String(nombreCompuesto)
            .split(/\s*[-/]\s*|\s+y\s+/i)
            .map(normalizarTexto)
            .filter(function (n) { return n.length >= 3 && n !== 'por definir' && n !== 'descansa'; });
    }

    function detectarConflictoHorario(options) {
        const partidoActual = options.partido;
        const todosPartidos = options.partidos || [];
        const dia = options.dia;
        const hora = options.hora;
        const pista = options.pista;

        let choquePista = null;
        let choqueJugador = null;

        const idsObjetivo = new Set([partidoActual.id1, partidoActual.id2].filter(Boolean));
        const nombresObjetivo = new Set(
            extraerNombresParticipantes(partidoActual.nombre1)
                .concat(extraerNombresParticipantes(partidoActual.nombre2))
        );

        for (let i = 0; i < todosPartidos.length; i++) {
            const m = todosPartidos[i];
            if (!m || m.id === partidoActual.id) continue;
            if (m.dia !== dia || m.hora !== hora) continue;

            if (pista && m.pista === pista) {
                choquePista = m;
            }

            if (!choqueJugador) {
                const mismoId = (m.id1 && idsObjetivo.has(m.id1)) || (m.id2 && idsObjetivo.has(m.id2));
                let mismoNombre = false;
                if (!mismoId && nombresObjetivo.size > 0) {
                    const otrosNombres = extraerNombresParticipantes(m.nombre1)
                        .concat(extraerNombresParticipantes(m.nombre2));
                    for (let j = 0; j < otrosNombres.length; j++) {
                        if (nombresObjetivo.has(otrosNombres[j])) {
                            mismoNombre = true;
                            break;
                        }
                    }
                }
                if (mismoId || mismoNombre) {
                    choqueJugador = m;
                }
            }
        }

        return { choquePista: choquePista, choqueJugador: choqueJugador };
    }

    function calcularHuecosLibres(options) {
        const deporteKey = options.deporte;
        const partido = options.partido;
        const partidos = options.partidos || [];
        const solicitudesPendientes = options.solicitudesPendientes || [];
        const dia = options.dia;

        const pistas = obtenerPistasParaPartido(deporteKey, partido.categoria, partidos);
        const horas = obtenerHorasDeporte(deporteKey, partidos);
        const huecos = [];

        horas.forEach(function (hora) {
            pistas.forEach(function (pista) {
                if (partido.dia === dia && partido.hora === hora && partido.pista === pista) {
                    return;
                }

                const conflicto = detectarConflictoHorario({
                    partido: partido,
                    partidos: partidos,
                    dia: dia,
                    hora: hora,
                    pista: pista
                });

                if (conflicto.choquePista) {
                    return; // Pista ya ocupada
                }

                const yaSolicitado = solicitudesPendientes.some(function (s) {
                    return s && s.estado === 'pendiente' &&
                        s.partidoId !== partido.id &&
                        s.diaPropuesto === dia &&
                        s.horaPropuesta === hora &&
                        s.pistaPropuesta === pista;
                });

                huecos.push({
                    dia: dia,
                    hora: hora,
                    pista: pista,
                    choqueJugador: conflicto.choqueJugador,
                    yaSolicitado: yaSolicitado
                });
            });
        });

        return huecos;
    }

    function formatearFechaCorta(ms) {
        if (!ms) return '';
        try {
            const d = new Date(ms);
            return d.toLocaleString('es-ES', {
                day: '2-digit',
                month: '2-digit',
                hour: '2-digit',
                minute: '2-digit'
            });
        } catch (e) {
            return '';
        }
    }

    const storage = {
        get: function (key) {
            try { return window.localStorage.getItem(key); } catch (e) { return null; }
        },
        set: function (key, value) {
            try { window.localStorage.setItem(key, value); return true; } catch (e) { return false; }
        },
        remove: function (key) {
            try { window.localStorage.removeItem(key); return true; } catch (e) { return false; }
        }
    };

    function crearGestorBorradores(storageKey) {
        let datos = {};
        try {
            const guardado = window.sessionStorage.getItem(storageKey);
            if (guardado) datos = JSON.parse(guardado) || {};
        } catch (e) {
            datos = {};
        }

        function persistir() {
            try { window.sessionStorage.setItem(storageKey, JSON.stringify(datos)); } catch (e) {}
        }

        return {
            get: function (id) { return datos[id]; },
            has: function (id) { return Object.prototype.hasOwnProperty.call(datos, id); },
            set: function (id, patch) {
                datos[id] = Object.assign({}, datos[id] || {}, patch);
                persistir();
            },
            remove: function (id) {
                if (Object.prototype.hasOwnProperty.call(datos, id)) {
                    delete datos[id];
                    persistir();
                }
            },
            prune: function (validIds) {
                const validSet = new Set(validIds);
                let changed = false;
                Object.keys(datos).forEach(function (id) {
                    if (!validSet.has(id)) {
                        delete datos[id];
                        changed = true;
                    }
                });
                if (changed) persistir();
            }
        };
    }

    function cambiarPestana(idPestana, botonActivo) {
        document.querySelectorAll('.tab-content').forEach(function (el) {
            el.classList.remove('active');
        });
        document.querySelectorAll('.nav-item').forEach(function (btn) {
            btn.classList.remove('active');
            btn.setAttribute('aria-selected', 'false');
        });

        const panel = document.getElementById(idPestana);
        if (panel) panel.classList.add('active');

        if (botonActivo) {
            botonActivo.classList.add('active');
            botonActivo.setAttribute('aria-selected', 'true');
        }

        const catWrapper = document.getElementById('categoriaSelectorWrapper');
        if (catWrapper) {
            catWrapper.classList.toggle('is-hidden', idPestana === 'tab-normas');
        }

        window.scrollTo(0, 0);
    }

    function traducirErrorAuth(error) {
        const code = (error && error.code) || '';
        switch (code) {
            case 'auth/invalid-credential':
            case 'auth/wrong-password':
            case 'auth/user-not-found':
                return 'Correo o contraseña incorrectos.';
            case 'auth/invalid-email':
                return 'El formato del correo electrónico no es válido.';
            case 'auth/too-many-requests':
                return 'Demasiados intentos fallidos. Espera unos minutos e inténtalo de nuevo.';
            case 'auth/network-request-failed':
                return 'Error de red. Comprueba tu conexión a internet.';
            case 'auth/operation-not-allowed':
                return 'El acceso con correo y contraseña aún no está activado en Firebase Console (Authentication → Sign-in method).';
            case 'auth/user-disabled':
                return 'Esta cuenta de árbitro está deshabilitada.';
            default:
                return 'No se pudo iniciar sesión: ' + ((error && error.message) || 'Error desconocido');
        }
    }

    function initRefereeAuth(config) {
        const db = config.db;
        const auth = config.auth;
        const onAuthorized = config.onAuthorized;
        const onSignedOut = config.onSignedOut;

        const loginPanel = document.getElementById('loginPanel');
        const unauthorizedPanel = document.getElementById('unauthorizedPanel');
        const appProtected = document.getElementById('appProtected');
        const authBar = document.getElementById('authBar');
        const authUserEmail = document.getElementById('authUserEmail');
        const loginForm = document.getElementById('loginForm');
        const emailInput = document.getElementById('authEmail');
        const passInput = document.getElementById('authPassword');
        const btnLogin = document.getElementById('btnLogin');
        const authError = document.getElementById('authError');
        const unauthEmail = document.getElementById('unauthEmail');
        const unauthUid = document.getElementById('unauthUid');
        const btnCopyUid = document.getElementById('btnCopyUid');
        const btnLogout = document.getElementById('btnLogout');
        const btnLogoutUnauth = document.getElementById('btnLogoutUnauth');
        const statusBar = document.getElementById('statusNube');

        function setStatus(msg, type) {
            if (!statusBar) return;
            statusBar.textContent = msg;
            statusBar.className = 'status-bar' + (type ? ' ' + type : '');
        }

        function mostrarErrorLogin(msg) {
            if (!authError) return;
            authError.textContent = msg;
            authError.classList.add('visible');
        }

        function ocultarErrorLogin() {
            if (!authError) return;
            authError.textContent = '';
            authError.classList.remove('visible');
        }

        function mostrarSolo(panel) {
            if (loginPanel) loginPanel.style.display = (panel === 'login') ? 'block' : 'none';
            if (unauthorizedPanel) unauthorizedPanel.style.display = (panel === 'unauthorized') ? 'block' : 'none';
            if (appProtected) appProtected.classList.toggle('visible', panel === 'app');
            if (authBar) authBar.classList.toggle('visible', panel === 'app');
        }

        if (loginForm) {
            loginForm.addEventListener('submit', function (e) {
                e.preventDefault();
                ocultarErrorLogin();
                const email = (emailInput.value || '').trim();
                const pass = passInput.value || '';

                if (!email || !pass) {
                    mostrarErrorLogin('Introduce tu correo y contraseña de árbitro.');
                    return;
                }

                btnLogin.disabled = true;
                btnLogin.textContent = 'Verificando acceso...';

                auth.signInWithEmailAndPassword(email, pass)
                    .catch(function (err) {
                        mostrarErrorLogin(traducirErrorAuth(err));
                    })
                    .finally(function () {
                        btnLogin.disabled = false;
                        btnLogin.textContent = 'Entrar al panel';
                    });
            });
        }

        function cerrarSesion() {
            auth.signOut().catch(function (err) {
                console.error('Error al cerrar sesión:', err);
            });
        }

        if (btnLogout) btnLogout.addEventListener('click', cerrarSesion);
        if (btnLogoutUnauth) btnLogoutUnauth.addEventListener('click', cerrarSesion);

        if (btnCopyUid) {
            btnCopyUid.addEventListener('click', function () {
                const uid = unauthUid ? unauthUid.textContent : '';
                if (!uid) return;
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(uid).then(function () {
                        btnCopyUid.textContent = '✓ UID copiado';
                        setTimeout(function () { btnCopyUid.textContent = '📋 Copiar mi UID'; }, 2000);
                    });
                }
            });
        }

        auth.onAuthStateChanged(async function (user) {
            if (!user) {
                mostrarSolo('login');
                setStatus('🔒 Inicia sesión como árbitro para gestionar el torneo.', '');
                if (typeof onSignedOut === 'function') onSignedOut();
                return;
            }

            setStatus('⏳ Comprobando permisos de árbitro...', '');

            let autorizado = false;
            try {
                const tokenResult = await user.getIdTokenResult();
                if (tokenResult && tokenResult.claims && tokenResult.claims.admin === true) {
                    autorizado = true;
                } else {
                    const doc = await db.collection('arbitros').doc(user.uid).get();
                    if (doc.exists) {
                        const data = doc.data() || {};
                        autorizado = (data.activo !== false);
                    }
                }
            } catch (err) {
                console.warn('No se pudo verificar el documento de árbitro:', err);
                autorizado = false;
            }

            if (!autorizado) {
                mostrarSolo('unauthorized');
                if (unauthEmail) unauthEmail.textContent = user.email || '(sin correo)';
                if (unauthUid) unauthUid.textContent = user.uid;
                setStatus('⛔ Cuenta autenticada sin permisos de árbitro.', 'error');
                if (typeof onSignedOut === 'function') onSignedOut();
                return;
            }

            if (authUserEmail) authUserEmail.textContent = '👤 ' + (user.email || user.uid);
            mostrarSolo('app');
            if (typeof onAuthorized === 'function') onAuthorized(user);
        });
    }

    global.TorneosCommon = {
        FIREBASE_CONFIG: FIREBASE_CONFIG,
        DIAS_TORNEO: DIAS_TORNEO,
        CONFIG_DEPORTES: CONFIG_DEPORTES,
        initFirebase: initFirebase,
        escapeHtml: escapeHtml,
        normalizarTexto: normalizarTexto,
        esEquipoDescansa: esEquipoDescansa,
        obtenerIndiceDia: obtenerIndiceDia,
        compararPartidosPorHorario: compararPartidosPorHorario,
        obtenerHtmlHorario: obtenerHtmlHorario,
        parsearMarcadorTenis: parsearMarcadorTenis,
        obtenerPistasParaPartido: obtenerPistasParaPartido,
        obtenerDiasDeporte: obtenerDiasDeporte,
        obtenerHorasDeporte: obtenerHorasDeporte,
        detectarConflictoHorario: detectarConflictoHorario,
        calcularHuecosLibres: calcularHuecosLibres,
        formatearFechaCorta: formatearFechaCorta,
        storage: storage,
        crearGestorBorradores: crearGestorBorradores,
        cambiarPestana: cambiarPestana,
        initRefereeAuth: initRefereeAuth
    };
})(window);
