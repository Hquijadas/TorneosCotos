# Guía de Seguridad y Despliegue (Firebase + GitHub Pages)

Para proteger los resultados oficiales de los 4 torneos y que solo los organizadores/árbitros puedan modificar marcadores, sigue estos **4 pasos rápidos** en Firebase Console:

---

## 1. Activar inicio de sesión con Correo y Contraseña
1. Abre [Firebase Console](https://console.firebase.google.com/) y entra en tu proyecto **`padel-4d591`**.
2. En el menú izquierdo entra en **Authentication → Sign-in method**.
3. Pulsa **Add new provider** (o haz clic en **Email/Password**), activa **Email/Password** y guarda.
   - *(Opcional)* En **Authentication → Settings → Authorized domains**, comprueba que esté añadido `hquijadas.github.io`.

## 2. Crear la cuenta de árbitro / organizador
1. En **Authentication → Users**, pulsa **Add user**.
2. Introduce un correo y contraseña para los árbitros (puedes crear una cuenta general o una por cada árbitro).
3. Copia el **User UID** que aparece en la tabla de usuarios (ej. `aBcDeFgHiJkLmNoPqRsTuVwXyZ12`).

## 3. Autorizar el UID en la colección `arbitros`
> **¿Por qué hace falta este paso?** Porque la `apiKey` web de Firebase es pública en GitHub Pages; con la lista blanca `arbitros/{uid}` impedimos que alguien se cree una cuenta por su lado y edite resultados.

1. Ve a **Firestore Database → Data**.
2. Pulsa **Start collection** y llámala exactamente: `arbitros`.
3. En **Document ID**, pega el **User UID** copiado en el paso 2 (*no uses Auto-ID*).
4. Puedes añadir campos informativos opcionales como `nombre` (`"Organizador"`) y `rol` (`"arbitro"`). Pulsa **Save**.
5. Si algún día quieres quitar permisos a un árbitro, basta con borrar su documento en `arbitros`.

> **Truco:** Si inicias sesión en cualquier panel de árbitro antes de añadir el UID, la propia pantalla te mostrará tu UID con un botón **«Copiar mi UID»** para pegarlo directamente.

## 4. Publicar las reglas de Firestore (`firestore.rules`)
1. Ve a **Firestore Database → Rules**.
2. Copia todo el contenido del archivo `firestore.rules` de este repositorio y pégalo en el editor de Firebase Console.
3. Pulsa **Publish**.

> **Nota si usas una herramienta local propia para dar de alta equipos/horarios:** A partir de publicar estas reglas, esa herramienta local también necesitará iniciar sesión con la cuenta de organizador (usando `firebase.auth().signInWithEmailAndPassword(...)`) para poder escribir en Firestore.

---

## Enlaces de los paneles de árbitro / anotador
Una vez subidos los archivos a GitHub Pages:
- **Fútbol:** `https://hquijadas.github.io/TorneosCotos/Futbol/Arbitro.html`
- **Mus:** `https://hquijadas.github.io/TorneosCotos/mus/resultadosmus.html` *(renombrado con `.html`)*
- **Pádel:** `https://hquijadas.github.io/TorneosCotos/padel/apuntes.html`
- **Tenis:** `https://hquijadas.github.io/TorneosCotos/tenis/anotadorTenis.html`
