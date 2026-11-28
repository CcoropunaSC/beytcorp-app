# Beytcorp · Landing page

Landing page de **Beytcorp Solutions SAC**: software a medida, análisis de datos, tableros en
Power BI, automatización de flujos y una plataforma SaaS propia. La especificación completa está en
[`CONTRATO_LANDING.md`](./CONTRATO_LANDING.md).

Esta fase es **solo frontend**: sitio estático (SSG) sin backend, base de datos ni API routes. El
formulario de contacto abre el cliente de correo del visitante con un `mailto:` prellenado.

## Requisitos

- Node.js ≥ 20.9 (desarrollado con Node 24)
- npm ≥ 10

## Instalación

```bash
npm install
cp .env.example .env.local   # ajusta los valores de contacto
npm run dev                  # http://localhost:3000
```

## Scripts

| Script                 | Propósito                                             |
| ---------------------- | ----------------------------------------------------- |
| `npm run dev`          | Servidor de desarrollo (Turbopack)                    |
| `npm run build`        | Compilación de producción (todas las rutas estáticas) |
| `npm run start`        | Sirve la compilación                                  |
| `npm run lint`         | ESLint sin advertencias (`--max-warnings=0`)          |
| `npm run typecheck`    | `tsc --noEmit`                                        |
| `npm run format`       | Formatea con Prettier                                 |
| `npm run format:check` | Verifica el formato                                   |
| `npm run test`         | Vitest en ejecución única                             |
| `npm run test:watch`   | Vitest en modo observación                            |

Antes de fusionar a `main` deben pasar `lint`, `typecheck`, `test` y `build`.

## Variables de entorno

Se validan con Zod en [`src/lib/env.ts`](./src/lib/env.ts). Si faltan, se usan los valores de
ejemplo; si tienen un formato inválido, el build falla con un mensaje descriptivo.

| Variable                      | Ejemplo                | Uso                                                           |
| ----------------------------- | ---------------------- | ------------------------------------------------------------- |
| `NEXT_PUBLIC_CONTACT_EMAIL`   | `contacto@ejemplo.com` | Destino del formulario (`mailto:`), footer, JSON-LD           |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | `51999999999`          | Botón de WhatsApp (`wa.me`). Solo dígitos, con código de país |

Al ser `NEXT_PUBLIC_*`, se incrustan en el HTML durante el build: tras cambiarlas hay que volver a
compilar (en Vercel, redeploy).

## Arquitectura

```
src/
├── app/            Rutas, layouts y metadatos. Solo compone: lee content/ y pasa props.
├── components/
│   ├── ui/         Primitivas sin conocimiento del negocio (Button, Card, Carousel, Accordion…)
│   ├── layout/     Navbar, Footer, SkipLink, MotionProvider, JsonLd
│   └── sections/   Secciones de la landing. Reciben todos sus datos por props.
├── content/        Textos y listas tipadas. Sin JSX ni lógica.
├── features/contact/  Esquema Zod y construcción de mailto/WhatsApp (funciones puras)
├── store/          Zustand: solo estado de interfaz (menú, scroll, FAQ, formulario)
├── hooks/          useScrollPosition, useReducedMotion, useActiveSection, useCountUp
├── lib/            cn, env, constants, seo, content-schema
└── types/          Tipos compartidos (contenido, navegación, HeroIconComponent)
tests/              Pruebas con la misma estructura que src/
```

### Decisiones

- **Reglas de capas verificadas por ESLint** (`eslint.config.mjs`): `ui/` no puede importar de
  `sections/`, `layout/`, `content/` ni `features/`; `sections/` y `layout/` no pueden importar de
  `content/`. También se prohíben los barrel files, importar Heroicons desde el índice y usar
  `motion` en lugar de `m`. Los límites de 200 líneas por archivo y 40 por función son reglas de lint.
- **Tipos de contenido en `src/types/content.ts`** (no en `content/*.ts` como sugiere el contrato):
  así las secciones dependen de la forma de los datos sin importar nada de `content/`, y la regla
  del criterio 14 se puede verificar de forma automática.
- **Esquemas Zod del contenido en `src/lib/content-schema.ts`**: `content/` queda como datos
  puros, y `tests/content/content.test.ts` valida cada archivo contra su esquema.
- **Estilo basado en `.claude/docs/ux-moderno.jpg`** (reemplaza las secciones 3.2–3.5 y 4.1 del
  contrato): fondos oscuros casi negros (`navy-*`, sin matiz violeta), azul puro como primario
  (`primary-500` = `#0B6BF0`, con contraste AA para texto blanco) y acentos vivos (`accent-emerald`,
  `accent-amber`, `accent-violet`, `accent-cyan`) usados como rellenos con texto `on-accent` u
  `on-primary`. Botones, iconos y pasos usan el degradado `bg-primary-gradient`. Títulos en Plus
  Jakarta Sans y texto en Inter.
- **Secciones oscuras y claras alternadas**: los colores semánticos (`canvas`, `surface-*`, `line`,
  `ink`, `body`, `muted`, `brand`, `danger`) son variables CSS. `:root` define el tema claro y la
  utilidad `theme-dark` lo invierte, así los mismos componentes sirven en ambos fondos. Orden:
  hero (oscuro) → servicios (claro) → SaaS (oscuro) → proceso (claro) → nosotros (oscuro) → FAQ
  (claro) → contacto (oscuro) → footer (oscuro). La navbar es siempre oscura y usa
  `site.logoOnDark`.
- **Carrusel SaaS** (`ui/carousel/`): sigue el patrón WAI-ARIA, sin autoplay. Tiene selector por
  nombre, flechas, teclado (← →) y swipe. Todas las diapositivas se renderizan en el HTML (SEO) y
  las inactivas quedan `inert`. Como las soluciones llevan iconos (componentes que no se pueden
  pasar a un componente cliente), las diapositivas se renderizan en el servidor y se pasan como
  `children` al carrusel.
- **Tarjetas degradadas con destellos** (`ui/card/`): las variantes `blue`, `black` y `metal` (plomo)
  combinan un degradado, estrellas tenues y un brillo en la esquina (`card-sparkle`). En las
  grillas rotan en ese orden (`getCardSurface`), y `getContrastTone` evita iconos azules sobre la
  tarjeta azul. `featured` (negra con borde azul) destaca el SaaS y el visual del hero, y `accent`
  (azul) el CTA final. El acordeón de FAQ es metal cerrado y azul abierto. Los servicios usan tarjetas del mismo tamaño con la última fila centrada.
- **Fondo espacial** (`ui/space-backdrop/`): el hero usa `public/images/hero-galaxy.webp` (galaxia
  provisional, 26 KB) con nebulosa y estrellas que titilan. Las demás secciones oscuras usan la
  misma nebulosa y estrellas, sin imagen. Bajo el hero hay una barra de propuestas de valor; no
  lleva cifras porque el contrato prohíbe mostrar números de clientes o proyectos.
- **Escala contenida**: H1 de 36 a 48 px, H2 de 24 a 36 px, cuerpo de 14 a 16 px, botones de 40 a
  44 px de alto y secciones con `py-14 lg:py-20`, para que la página se vea completa sin hacer zoom
  en laptops.
- **Animaciones**: el hero usa animaciones CSS (`motion-safe:`), que corren antes de hidratar y no
  afectan el LCP. El resto usa `Reveal` (Motion con `LazyMotion` + `domAnimation`), que no anima
  si el visitante tiene activado `prefers-reduced-motion`. El scroll suave también solo se activa
  sin esa preferencia.
- **Imagen del hero**: usa `preload` (en Next.js 16 reemplaza a la prop `priority`, ya obsoleta).
- **Anclas absolutas** (`/#servicios`) en la navegación, para que funcionen también desde
  `/privacidad`, `/terminos` y la página 404.
- **Colores fuera de CSS**: la imagen Open Graph y `themeColor` no pueden leer variables CSS. Usan
  `BRAND_COLORS` de `src/lib/constants.ts`, que replica los tokens de `globals.css`.
- **Páginas legales**: son placeholders con `noindex` y no aparecen en el sitemap hasta tener el
  texto definitivo.
- **CSP**: incluye `'unsafe-inline'` en `script-src` porque Next.js necesita scripts inline para
  hidratar páginas estáticas sin nonce. Ver `next.config.ts`.

## Logotipos oficiales

Isotipo del ciervo, sin texto. El nombre "Beytcorp" se muestra como texto junto a él
(`wordmark` en `site.logo`), así se lee bien en cualquier tamaño.

| Archivo                       | Tamaño  | Uso                                                                       |
| ----------------------------- | ------- | ------------------------------------------------------------------------- |
| `public/brand/logo-light.png` | 292×474 | Ciervo azul: navbar, footer y JSON-LD                                     |
| `public/brand/logo-dark.png`  | 292×473 | Ciervo lavanda: reservado                                                 |
| `public/brand/icon.png`       | 292×474 | Origen de la imagen OG y de `src/app/icon.png` / `src/app/apple-icon.png` |

`src/app/icon.png` (512×512, transparente) y `src/app/apple-icon.png` (180×180, fondo negro de
marca) son versiones cuadradas derivadas de `icon.png`. Si cambia el isotipo, hay que regenerarlas.
Si cambian las dimensiones de los logos, hay que actualizar `width` y `height` en
`src/content/site.ts`.

## Recursos provisionales

Se reemplazan **manteniendo nombre de archivo y dimensiones**:

| Archivo                                      | Tamaño    | Uso                                                                     |
| -------------------------------------------- | --------- | ----------------------------------------------------------------------- |
| `public/images/hero-dashboard.webp`          | 1200×800  | Visual del hero                                                         |
| `public/images/saas/<id>/screenshot-0N.webp` | 1600×1000 | Capturas de cada solución SaaS (`<id>` = `id` en `src/content/saas.ts`) |

Los textos (`src/content/`) son una primera versión y deben revisarse antes del lanzamiento, en
especial las respuestas de preguntas frecuentes (garantía, seguridad). Las soluciones SaaS (Beyt Retail,
Beyt Salud, Beyt Logística), sus rubros y módulos son **ejemplos**: para añadir o cambiar una
solución basta con editar `solutions` en `src/content/saas.ts` y colocar sus capturas en
`public/images/saas/<id>/`.
`site.social` está vacío a propósito: el footer solo muestra redes cuando hay perfiles oficiales.

## Dependencias

Justificación de cada dependencia (sección 2 del contrato):

| Paquete                                                      | Motivo                                        |
| ------------------------------------------------------------ | --------------------------------------------- |
| `next`, `react`, `react-dom`                                 | Framework (App Router, SSG)                   |
| `tailwindcss`, `@tailwindcss/turbopack`                      | Estilos; loader de Tailwind v4 para Turbopack |
| `class-variance-authority`                                   | Variantes tipadas de componentes              |
| `clsx`, `tailwind-merge`                                     | Utilidad `cn`                                 |
| `zustand`                                                    | Estado de interfaz                            |
| `@heroicons/react`                                           | Única librería de iconos                      |
| `motion`                                                     | Animaciones con `LazyMotion`                  |
| `zod`                                                        | Validación de formulario, entorno y contenido |
| `@vercel/analytics`, `@vercel/speed-insights`                | Analítica y Web Vitals                        |
| `vitest`, `@vitejs/plugin-react`, `jsdom`                    | Ejecución de pruebas                          |
| `@testing-library/react`, `/dom`, `/jest-dom`, `/user-event` | Pruebas de componentes                        |
| `eslint`, `eslint-config-next`                               | Lint                                          |
| `prettier`, `prettier-plugin-tailwindcss`                    | Formato y orden de clases                     |

## Despliegue en Vercel

1. Importa el repositorio en Vercel. Si `frontend/` no es la raíz del repositorio, configura
   **Root Directory = `frontend`**.
2. Framework preset: **Next.js** (detección automática). Build: `npm run build`.
3. En _Settings → Environment Variables_, define `NEXT_PUBLIC_CONTACT_EMAIL` y
   `NEXT_PUBLIC_WHATSAPP_NUMBER` con los valores oficiales.
4. Activa **Web Analytics** y **Speed Insights** en el proyecto. Los componentes ya están montados en
   `src/app/layout.tsx`.
5. Asigna el dominio `beytcorp.com` (es la URL canónica en metadatos, sitemap y JSON-LD; para
   cambiarla, edita `SITE_URL` en `src/lib/constants.ts`).
