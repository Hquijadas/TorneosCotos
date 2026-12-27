# DESIGN.md — Torneos Cotos (Refero Styles: Bevel)

> Basado en el sistema de diseño **Bevel** de [Refero Styles](https://styles.refero.design/style/c0717d1a-b446-4166-a445-6497fe287fea) — *"Morning metrics in cloudlight"*.

## Dirección visual
Interfaz luminosa de verano sobre lienzo **Paper White (`#ffffff`)**, encabezada por el cielo degradado **Hero Sky (`linear-gradient(180deg, #d2e5ff 0%, #fff9ee 100%)`)**, navegación flotante en cápsula (`32px` + `backdrop-filter: blur`), superficies bento **Cloud Card (`#ebf0f8`)** sin bordes ni sombras, y controles principales en cápsula **Charcoal (`#1f2025`)** con texto claro (`#ebf0f8`). Los colores saturados se reservan como indicadores compactos por deporte y métricas en directo.

---

## Tokens de Color

| Token CSS | Valor | Rol en Torneos Cotos |
|---|---|---|
| `--color-paper-white` | `#ffffff` | Lienzo principal de página, cápsula de navegación, tarjetas internas de partido y pie de página |
| `--color-cloud-card` | `#ebf0f8` | Tarjetas bento de torneo, bloques de filtros, contenedores de grupo/clasificación y texto en botones Charcoal |
| `--color-charcoal` | `#1f2025` | Botones cápsula primarios (`128px`), pestaña activa y acentos oscuros monocromos |
| `--color-ink` | `#222326` | Titulares display (`600`), nombres de equipos/parejas, resultados y texto principal |
| `--color-body-gray` | `#747679` | Subtítulos, descripciones, enlaces secundarios y etiquetas de apoyo (`400` / `500`) |
| `--gradient-hero-sky` | `linear-gradient(180deg, #d2e5ff 0%, #fff9ee 100%)` | Atmósfera superior en portada y lavado sutil en las páginas de torneo |
| `--color-recovery-green` | `#31ce01` | Indicador de sincronización en directo, clasificados (Top 2), ganadores y acento de **Fútbol** |
| `--color-metric-blue` | `#415eee` | Acento de **Pádel** y etiquetas de horario/pista |
| `--color-coral-signal` | `#ffab94` | Acento cálido de **Mus** y lavados suaves en tarjetas |
| `--color-signal-gold` | `#ffca00` | Estrellas de favoritos, filtro activo **«Mis Partidos»**, **Gran Final** y acento de **Tenis** |
| `--color-sleep-lilac` | `#b9a6ff` | Indicador suave de rondas de **Semifinal** en cuadros finales |

*(Para garantizar contraste WCAG AA/AAA en texto sobre fondos claros, los acentos brillantes se acompañan de pares oscuros legibles en etiquetas de texto como `#166500`, `#1d3fd1`, `#9a3412` y `#222326`).*

---

## Tipografía

* **Familia:** `-apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', sans-serif`
* **Pesos estrictos:** `400` (cuerpo y textos de apoyo), `500` (navegación, botones cápsula y metadatos), `600` (titulares display, títulos de tarjeta y marcadores). Nunca superar `600` en titulares grandes.
* **Tracking:** `-0.03em` en titulares grandes (`36px–64px`), `-0.02em` en títulos de sección/tarjeta (`20px–28px`), `0` en cuerpo y navegación.
* **Cifras:** `font-variant-numeric: tabular-nums` en marcadores y tablas de clasificación.

---

## Superficies, Radios y Elevación

* **Nivel 0 (`#ffffff`):** Lienzo abierto y piezas internas dentro de Cloud Cards.
* **Nivel 1 (`#ebf0f8`):** Cloud Cards sin borde ni sombra (`border-radius: 24px–28px`, padding `24px–32px`).
* **Nivel 2 (`#1f2025`):** Controles en cápsula (`border-radius: 128px`, padding `10px 20px`) y pastillas activas.
* **Navegación flotante:** `border-radius: 32px`, fondo `rgba(255, 255, 255, 0.86)`, `backdrop-filter: blur(18px)`, sombra suave `0 2px 16px rgba(0, 0, 0, 0.08)`.
* **Sin sombras pesadas ni botones cuadrados:** Toda acción primaria es una cápsula (`9999px` / `128px`) y las tarjetas nube se separan por contraste de superficie, no por bordes oscuros.
