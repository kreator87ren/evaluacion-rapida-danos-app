# Evaluación Rápida de Daños en Edificaciones — FUNVISIS
### PWA offline-first — Arquitectura y decisiones técnicas

Metodología: *Informe Técnico de Evaluación Rápida de Daños en Edificaciones* (FUN-001-2022, v. 02-05-2022), FUNVISIS.

---

## 1. Por qué esta app es una PWA en TypeScript puro (sin React, sin npm install)

Este proyecto nació como una app React Native/Expo (ver la carpeta hermana del MVP original). Siguiendo tu indicación de construir la app **en el mismo formato que tu aplicación "Índice de Priorización de Edificaciones"** — PWA, 100% offline, instalable, desplegada por GitHub + Netlify — se reconstruyó sobre esa misma base.

Una restricción real de este entorno de trabajo (el sandbox donde Claude generó el código) es que no tiene acceso al registro de npm (`registry.npmjs.org` devuelve 403). Esto significa que aquí no se puede ejecutar `npm install` para traer React, Vite, Tailwind como dependencia, etc. En lugar de simularlo o dejar código roto, se tomó la decisión honesta de construir la app con:

- **TypeScript puro**, compilado con el compilador `tsc` (sin bundler, sin Babel, sin JSX).
- **Cero dependencias de runtime.** El único paquete en `devDependencies` es `typescript`, usado solo para compilar.
- **APIs nativas del navegador** en vez de librerías: `IndexedDB` (en vez de un ORM), `Geolocation`, `<input type="file" capture>` (cámara), `Canvas` + `Pointer Events` (firma y croquis), `window.print()` (PDF vía diálogo de impresión), `Service Worker` + `Web App Manifest` (instalación y offline).
- **Tailwind vía CDN** (`<script src="https://cdn.tailwindcss.com">`), igual de válido que una instalación por npm para un proyecto sin paso de build, y cacheado por el Service Worker tras la primera carga.
- Un helper propio `h()` (en `src/ui/helpers.ts`) que da una ergonomía parecida a JSX para construir el DOM, sin necesitar React ni un compilador de JSX.

**Esto es 100% compatible con tu flujo de trabajo real.** Una vez que lo subas a GitHub, puedes:
- Desplegarlo tal cual (el código ya compilado en `app/` se sube junto con el resto), sin que Netlify necesite ejecutar ningún build, **o**
- Configurar Netlify con el comando de build `npm run build` (que corre `tsc`) si prefieres seguir editando los archivos `.ts` de `src/` y que Netlify compile automáticamente en cada despliegue.

Ambas opciones funcionan porque el `package.json` ya incluye el script `build`.

## 2. Motor de reglas FUNVISIS (idéntico al de la versión React Native)

Toda la lógica de negocio vive en `src/logic/riesgoEngine.ts`, un módulo puro (sin UI, sin DOM) que implementa exactamente el árbol de decisión del instructivo:

- **Paso 2 — Riesgo Externo:** evalúa los 5 aspectos (colapso de edificios vecinos, inclinación, caída de objetos, cables eléctricos, otros peligros). Si alguno es "C", el riesgo externo es automáticamente "C. Alto" y la inspección **corta aquí** con dictamen Rojo (`exitoTempranoExterno`).
- **Paso 3 — Daño Severo/Completo:** cuenta elementos con daño severo o completo (N). Si N ≥ 1, dictamen Rojo inmediato (`exitoTempranoSevero`), sin evaluar más pasos.
- **Paso 4 — Daño Moderado:** calcula el porcentaje de elementos con daño moderado por tipo (columnas, vigas, muros, losas) y lo clasifica en Bajo (<10%), Medio (10–30%) o Alto (>30%).
- **Paso 5 — Riesgo de Componentes no estructurales:** regla especial: si el conteo de aspectos en "b" es ≤ 1, el riesgo se considera Bajo aunque existan varios aspectos en "b".
- **Paso 6 — Dictamen Final:** toma el peor caso entre todos los pasos evaluados y lo traduce a la etiqueta oficial (Verde / Amarilla / Roja) con su texto de acceso correspondiente ("Habitable", "Acceso Restringido", "Peligro — No Entre Ni Ocupe").

La función orquestadora `evaluarInspeccion()` devuelve tanto los resultados calculados como el objeto `flujo` que le dice al wizard qué pasos mostrar u omitir (los saltos por corte crítico).

Este motor se probó en un navegador real (Chromium vía Playwright), no solo con tipos estáticos: se verificó que al marcar los 5 aspectos del Paso 2 en "C" la app salta automáticamente al Paso 6 con "ETIQUETA ROJA" y el texto "PELIGRO — NO ENTRE NI OCUPE", y que ese resultado persiste correctamente tras recargar la página (confirmando que se guarda en IndexedDB y no solo en memoria).

## 3. Estructura del proyecto

```
funvisis-pwa/
├── index.html                 # Shell de la app (producción/despliegue real)
├── manifest.webmanifest       # Metadatos de instalación PWA
├── sw.js                      # Service Worker (cache-first, offline)
├── icons/                      # Ícono de la app (SVG + PNG generados)
├── package.json
├── tsconfig.json
└── src/
    ├── types/inspeccion.ts     # Modelo de datos completo de una inspección
    ├── logic/
    │   ├── riesgoEngine.ts     # Motor de reglas FUNVISIS (puro, sin DOM)
    │   └── constants.ts        # Guía de criterios, colores de etiqueta, aviso legal
    ├── storage/repository.ts   # Capa de persistencia (IndexedDB)
    ├── store/store.ts          # Estado global del wizard (patrón pub-sub)
    ├── services/
    │   ├── location.ts         # Geolocalización (GPS)
    │   ├── photos.ts           # Captura/compresión de fotografías
    │   ├── print.ts            # Generación de planilla/etiqueta imprimibles
    │   └── exportCsv.ts        # Exportación de datos a CSV
    └── ui/
        ├── helpers.ts          # Helper h() para construir DOM sin JSX
        ├── home.ts             # Pantalla de inicio (listado de inspecciones)
        ├── wizard.ts           # Orquestador del wizard de 8 pasos
        ├── components/         # RiskBadge, OpcionABC, SignaturePad, SketchCanvas, etc.
        └── steps/               # step0.ts … step7.ts (un archivo por paso del wizard)
```

El código compilado (`app/`) se genera a partir de `src/` con `tsc` y se sirve directamente — no requiere bundler ni minificador.

## 4. Cómo probarlo localmente

```bash
npm install          # instala solo el compilador TypeScript
npm run build         # compila src/ → app/
npm run serve         # servidor estático local en http://localhost:8787
```

(El script `serve` usa `_devserver.cjs`, un servidor Node de ~40 líneas sin dependencias, incluido para que puedas probar la app sin instalar nada adicional.)

## 5. Despliegue en GitHub + Netlify (mismo flujo que tu app de Índice de Priorización)

1. Sube esta carpeta a un repositorio de GitHub.
2. En Netlify, conecta ese repositorio.
3. Configuración de build:
   - **Build command:** `npm run build` (opcional si no vas a seguir editando los `.ts`; si no lo configuras, usa el comando "ninguno" y sube `app/` ya compilado tal cual está).
   - **Publish directory:** `.` (la raíz del proyecto — ahí están `index.html`, `manifest.webmanifest`, `sw.js`, `icons/` y `app/`).
4. Netlify te dará una URL `https://tu-app.netlify.app`. Ábrela desde el celular del inspector y usa "Agregar a pantalla de inicio" (Android/Chrome) o "Agregar a inicio" (iOS/Safari) para instalarla como app.

A partir de ahí, la app funciona 100% sin conexión: el Service Worker cachea el shell completo (HTML, JS compilado, íconos, manifest) desde la primera carga.

## 6. Diferencias funcionales frente a la versión React Native/Expo

No hay ninguna diferencia en las reglas de negocio ni en los datos que se capturan — el modelo (`inspeccion.ts`) y el motor (`riesgoEngine.ts`) son los mismos. Las diferencias son solo de plataforma:

| Aspecto | Versión React Native | Versión PWA (esta) |
|---|---|---|
| Almacenamiento | SQLite (expo-sqlite) | IndexedDB (nativo del navegador) |
| Cámara | expo-image-picker | `<input type="file" capture="environment">` |
| GPS | expo-location | API Geolocation del navegador |
| Firma/croquis | react-native-svg + view-shot | `<canvas>` + Pointer Events |
| Exportación a PDF | expo-print | Diálogo de impresión del navegador (`window.print()`) sobre una hoja con el formato oficial |
| Instalación | Tienda de apps / APK | "Agregar a pantalla de inicio" desde el navegador (manifest + Service Worker) |

Ambas versiones quedan en tu proyecto: la de React Native como base para una futura app nativa publicada en tiendas, y esta PWA como la que puedes desplegar y usar hoy mismo sin pasar por ninguna tienda de aplicaciones.
