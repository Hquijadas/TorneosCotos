/* ==========================================================================
   Módulo compartido — Firebase, utilidades seguras y autenticación de árbitros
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

    function initFirebase(options) {
        const opts = options || {};
        if (!firebase.apps.length) {
            firebase.initializeApp(FIREBASE_CONFIG);
        }

        const db = firebase.firestore();
        // Parche de estabilidad para Safari en iOS y navegadores integrados (WhatsApp)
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

        // Respaldo numérico si se añade un día fuera de la lista predefinida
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

    const storage = {
        get: function (key) {
            try {
                return window.localStorage.getItem(key);
            } catch (e) {
                return null;
            }
        },
        set: function (key, value) {
            try {
                window.localStorage.setItem(key, value);
                return true;
            } catch (e) {
                return false;
            }
        },
        remove: function (key) {
            try {
                window.localStorage.removeItem(key);
                return true;
            } catch (e) {
                return false;
            }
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
            try {
                window.sessionStorage.setItem(storageKey, JSON.stringify(datos));
            } catch (e) {
                // Ignorar si sessionStorage no está disponible
            }
        }

        return {
            get: function (id) {
                return datos[id];
            },
            has: function (id) {
                return Object.prototype.hasOwnProperty.call(datos, id);
            },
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
                setStatus('🔒 Inicia sesión como árbitro para editar resultados.', '');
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
        initFirebase: initFirebase,
        escapeHtml: escapeHtml,
        esEquipoDescansa: esEquipoDescansa,
        compararPartidosPorHorario: compararPartidosPorHorario,
        obtenerHtmlHorario: obtenerHtmlHorario,
        storage: storage,
        crearGestorBorradores: crearGestorBorradores,
        cambiarPestana: cambiarPestana,
        initRefereeAuth: initRefereeAuth
    };
})(window);
