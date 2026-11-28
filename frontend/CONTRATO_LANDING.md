# Contrato de Implementación: Landing Page de Beytcorp

> Documento de especificación para Claude Code. Define qué construir, con qué stack, con qué diseño, con qué arquitectura y con qué criterios de aceptación. Todo lo marcado como **[PENDIENTE]** debe resolverse antes de su implementación definitiva; mientras tanto, usar el valor provisional indicado.

---

## 1. Objetivo y alcance

Construir la landing page de **Beytcorp**, una consultora de software de reciente creación. La página debe:

- Presentar los servicios: desarrollo de software a medida, análisis de datos, tableros en Power BI, automatización de flujos y un producto propio en modalidad SaaS.
- Dar a conocer el producto SaaS con capturas y descripción de funcionalidades.
- Convertir visitantes en contactos mediante un CTA principal repetido en la página.
- Verse moderna y futurística, con una estética de vidrio translúcido (_glassmorphism_) sobre fondo oscuro.
- Estar optimizada para SEO, rendimiento y accesibilidad desde el inicio.
- Ser fácil de mantener y extender: componentes reutilizables, contenido separado de la presentación y convenciones de código explícitas.

**Fuera de alcance:** backend, base de datos, autenticación, panel administrativo, modo claro, páginas de detalle de servicios y el resto de contenido listado en la sección 8.

---

## 2. Stack tecnológico

| Área                     | Tecnología                                                                        | Notas                                                                                               |
| ------------------------ | --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Framework                | **Next.js** (App Router) con **React 19**                                         | Renderizado estático (SSG) para SEO. Server Components por defecto.                                 |
| Lenguaje                 | **TypeScript** en modo `strict`                                                   | Sin `any` explícito ni implícito.                                                                   |
| Estilos                  | **Tailwind CSS v4**                                                               | Tokens definidos en `src/app/globals.css` con `@theme`.                                             |
| Variantes de componentes | **class-variance-authority** (cva)                                                | Variantes tipadas de `Button`, `GlassCard`, `Badge`, etc.                                           |
| Utilidades de clases     | **clsx** y **tailwind-merge** (vía `cn`)                                          | Combinar clases sin conflictos.                                                                     |
| Estado global            | **Zustand**                                                                       | Solo estado de interfaz (sección 9).                                                                |
| Iconos                   | **Heroicons** (`@heroicons/react/24/outline` y `24/solid`)                        | **100 % Heroicons**. Ninguna otra librería de iconos.                                               |
| Animaciones              | **Motion** (`motion/react`) con `LazyMotion` y `domAnimation`                     | Solo en componentes cliente.                                                                        |
| Validación               | **Zod**                                                                           | Valida el formulario de contacto, las variables de entorno y el contenido tipado en `src/content/`. |
| Fuentes                  | `next/font/google`: **Space Grotesk** e **Inter**                                 | Gratuitas (SIL OFL), alojadas en el dominio.                                                        |
| Pruebas                  | **Vitest** y **Testing Library**                                                  | Pruebas unitarias de utilidades, stores y componentes clave.                                        |
| Calidad                  | **ESLint** (`eslint-config-next`), **Prettier** con `prettier-plugin-tailwindcss` | Formato y lint obligatorios.                                                                        |
| Hosting                  | **Vercel**                                                                        | Despliegue continuo desde el repositorio.                                                           |
| Analítica                | **Vercel Analytics** y **Speed Insights**                                         | Sin configuración externa.                                                                          |

**Restricciones:**

- Sin backend, sin API routes con lógica de negocio, sin base de datos.
- Sin librerías de componentes completas (Material, Chakra, shadcn con tema por defecto). Todos los componentes se construyen en el proyecto.
- Ninguna dependencia nueva se agrega sin justificarla en el `README.md`.

---

## 3. Dirección visual

### 3.1 Concepto

Sitio futurístico y técnico, con profundidad. Fondo oscuro azul-grafito, luces azules difusas, superficies de vidrio translúcido con desenfoque y bordes luminosos sutiles. La transparencia es un elemento central del diseño.

### 3.2 Paleta de colores

Extraída de la imagen de referencia. Se definen como tokens en `@theme`.

| Token               | Hex                      | Uso                                                  |
| ------------------- | ------------------------ | ---------------------------------------------------- |
| `base-950`          | `#05080F`                | Fondo principal                                      |
| `base-900`          | `#0B1220`                | Fondo de secciones alternas                          |
| `base-800`          | `#111B2E`                | Superficies elevadas, footer                         |
| `primary-600`       | `#1D4ED8`                | Glow, sombras de color, estados activos              |
| `primary-500`       | `#2563EB`                | Botones primarios, enlaces                           |
| `primary-400`       | `#3B82F6`                | Acentos, bordes luminosos, iconos destacados         |
| `primary-300`       | `#60A5FA`                | Texto de acento sobre fondo oscuro, gradientes       |
| `accent-cyan`       | `#22D3EE`                | Detalles de gradiente y líneas de luz (uso moderado) |
| `text-primary`      | `#F8FAFC`                | Titulares y texto principal                          |
| `text-secondary`    | `#94A3B8`                | Texto de apoyo                                       |
| `text-muted`        | `#64748B`                | Metadatos y textos secundarios                       |
| `glass-subtle`      | `rgba(255,255,255,0.04)` | Tarjetas en reposo                                   |
| `glass-default`     | `rgba(255,255,255,0.08)` | Tarjetas principales                                 |
| `glass-strong`      | `rgba(255,255,255,0.14)` | Hover y tarjetas destacadas                          |
| `glass-border`      | `rgba(255,255,255,0.12)` | Borde de vidrio estándar                             |
| `glass-border-glow` | `rgba(59,130,246,0.45)`  | Borde luminoso en hover o destacadas                 |

**Gradientes de referencia:**

- Texto de acento: `linear-gradient(90deg, #60A5FA, #22D3EE)`
- Botón primario: `linear-gradient(135deg, #2563EB, #1D4ED8)` con sombra `0 0 24px rgba(37,99,235,0.45)`
- Fondo de hero: radial de `primary-600` al 25 % de opacidad sobre `base-950`

**Contraste:** todo texto sobre superficies de vidrio debe cumplir WCAG AA (mínimo 4.5:1 en texto normal).

### 3.3 Sistema de vidrio (glassmorphism)

El componente `GlassCard` (sección 6.3) aplica:

- Fondo `glass-default` (o `glass-subtle` en reposo).
- `backdrop-blur-xl` (o `backdrop-blur-md` en móvil si el rendimiento lo exige).
- Borde `glass-border` y `rounded-2xl`.
- Brillo superior: pseudo-elemento con gradiente de blanco al 15 % a transparente.
- Hover: borde `glass-border-glow`, elevación de `-2px` y transición de 300 ms.

Variantes: `default`, `strong` (borde luminoso permanente) y `solid` (sin transparencia, para máxima legibilidad).

### 3.4 Elementos de atmósfera

- Patrón de cuadrícula o puntos en el hero (opacidad 5–8 %).
- Dos o tres orbes de luz azul (`blur-3xl`) detrás del hero y del CTA final.
- Línea de luz horizontal como separador de secciones (opcional, con reducción de movimiento).
- Gradiente en palabras clave del titular.

**Restricción de rendimiento:** no más de 3 elementos con `backdrop-blur` visibles a la vez en un mismo viewport.

### 3.5 Modo

Modo oscuro único. No implementar modo claro en esta fase.

---

## 4. Tipografía y espaciado

### 4.1 Familias

- Titulares: **Space Grotesk**, pesos 500 y 700.
- Cuerpo y UI: **Inter**, pesos 400, 500 y 600, subconjunto `latin`.
- Ambas se exponen como variables CSS (`--font-display`, `--font-sans`) y se registran en `@theme`.

### 4.2 Escala

- H1: `text-5xl` en móvil, hasta `text-7xl` en escritorio, `font-bold`, `tracking-tight`.
- H2 de sección: `text-3xl` a `text-5xl`.
- Cuerpo: `text-base` a `text-lg`, `leading-relaxed`.
- Eyebrow (etiqueta sobre títulos): `text-sm`, `uppercase`, `tracking-widest`, color `primary-300`.

### 4.3 Espaciado

- Secciones: `py-24` en escritorio, `py-16` en móvil.
- Contenedor: `max-w-7xl` con `px-6` en móvil y `px-8` en escritorio, siempre mediante el componente `Container`.

---

## 5. Arquitectura y estructura de carpetas

### 5.1 Rutas

| Ruta            | Descripción                                       |
| --------------- | ------------------------------------------------- |
| `/`             | Landing page completa (única página en esta fase) |
| `/privacidad`   | Página placeholder (pendiente de contenido legal) |
| `/terminos`     | Página placeholder (pendiente de contenido legal) |
| `not-found.tsx` | Página 404 con enlace al inicio                   |

### 5.2 Estructura de carpetas

```
beytcorp-landing/
├── public/
│   ├── brand/                 # logo-light.png, logo-dark.png, icon.png (provisionales)
│   └── images/saas/           # capturas del SaaS (placeholders hasta recibir las reales)
├── src/
│   ├── app/                   # Solo rutas, layouts y metadatos. Sin lógica de negocio.
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── not-found.tsx
│   │   ├── globals.css
│   │   ├── sitemap.ts
│   │   ├── robots.ts
│   │   ├── opengraph-image.tsx
│   │   ├── privacidad/page.tsx
│   │   └── terminos/page.tsx
│   ├── components/
│   │   ├── ui/                # Primitivas reutilizables, sin conocimiento del negocio
│   │   │   ├── button/        # Button.tsx, button.variants.ts
│   │   │   ├── glass-card/    # GlassCard.tsx, glass-card.variants.ts
│   │   │   ├── badge/
│   │   │   ├── container/
│   │   │   ├── section-heading/
│   │   │   ├── icon-badge/
│   │   │   ├── accordion/     # Accordion.tsx, AccordionItem.tsx
│   │   │   ├── glow-orb/
│   │   │   └── input/         # Input.tsx, Textarea.tsx, Select.tsx
│   │   ├── layout/            # Piezas de estructura de página
│   │   │   ├── navbar/        # Navbar.tsx, NavLinks.tsx, MobileMenu.tsx
│   │   │   ├── footer/
│   │   │   └── skip-link/
│   │   └── sections/          # Secciones de la página. Reciben datos por props.
│   │       ├── hero/
│   │       ├── services/
│   │       ├── saas/
│   │       ├── process/
│   │       ├── about/
│   │       ├── faq/
│   │       └── contact/
│   ├── content/               # Contenido tipado (textos, listas, enlaces). Sin JSX.
│   │   ├── site.ts
│   │   ├── navigation.ts
│   │   ├── hero.ts
│   │   ├── services.ts
│   │   ├── saas.ts
│   │   ├── process.ts
│   │   ├── about.ts
│   │   └── faq.ts
│   ├── features/
│   │   └── contact/           # Esquema Zod, construcción de mailto y WhatsApp (funciones puras)
│   ├── store/                 # Stores de Zustand (solo estado de UI)
│   │   ├── ui.store.ts
│   │   ├── faq.store.ts
│   │   └── contact-form.store.ts
│   ├── hooks/                 # useScrollPosition.ts, useReducedMotion.ts, useActiveSection.ts
│   ├── lib/                   # cn.ts, env.ts, constants.ts, seo.ts
│   └── types/                 # Tipos compartidos (NavItem, HeroIconComponent, etc.)
├── tests/                     # Pruebas espejo de src/
├── .env.example
├── .prettierrc
├── eslint.config.mjs
├── next.config.ts
├── tsconfig.json
├── vitest.config.ts
├── CONTRATO_LANDING.md
└── README.md
```

### 5.3 Reglas de organización

- **`app/` solo compone.** Las rutas leen `content/`, pasan datos a las secciones y no contienen JSX de negocio.
- **`ui/` no conoce el negocio.** Un `Button` no sabe qué es un servicio; recibe variante, tamaño y contenido.
- **`sections/` no importa contenido directamente.** Recibe sus datos por props desde `app/page.tsx`. Así cada sección se reutiliza y se prueba con datos de prueba.
- **`content/` son datos puros.** Sin JSX, lógica ni llamadas a APIs. Se valida con Zod en pruebas.
- **Una carpeta por componente cuando tiene más de un archivo** (componente, variantes, subcomponentes). Un componente simple puede ser un solo archivo.
- **Sin barrel files (`index.ts`) internos**, para evitar dependencias circulares y penalizar el tree-shaking. Importar directamente desde el archivo.

---

## 6. Principios de diseño de componentes

### 6.1 Aplicación de SOLID

| Principio                        | Aplicación en este proyecto                                                                                                                                                                                                        |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **S**: Responsabilidad única     | Cada componente hace una cosa. `Navbar` gestiona la barra; `NavLinks` renderiza enlaces; `MobileMenu` gestiona el panel móvil. La lógica del formulario vive en `features/contact/`, no en el componente visual.                   |
| **O**: Abierto/cerrado           | Las variantes se extienden con cva sin modificar el componente base. Las secciones aceptan `children` para ampliar contenido sin editar su código.                                                                                 |
| **L**: Sustitución de Liskov     | Un `Button` que se renderiza como `<a>` o como `<button>` (prop `as` tipada) mantiene el mismo contrato de props y el mismo comportamiento de foco y accesibilidad.                                                                |
| **I**: Segregación de interfaces | Las props son pequeñas y específicas. `ServiceCard` recibe `title`, `description`, `icon` y `href`, no el objeto completo del servicio ni del sitio. Los tipos se componen con `Pick` y `Omit` cuando haga falta.                  |
| **D**: Inversión de dependencias | Las secciones dependen de tipos (`ServiceItem`), no de un módulo concreto de datos. Las funciones de `features/contact/` reciben la configuración de contacto (correo, número) como parámetro; no leen `process.env` internamente. |

### 6.2 Reglas de reutilización

1. Antes de crear un componente, buscar si ya existe uno en `ui/` que resuelva el caso con una variante.
2. Un patrón visual que aparece **dos o más veces** se extrae a `ui/`.
3. Un bloque que aparece **una sola vez** puede quedarse en su sección, pero debe tener su propio archivo si supera 80 líneas.
4. Los estilos repetidos (glass, glow, gradiente de texto) se expresan como variantes o utilidades en `globals.css`, no como cadenas copiadas.

### 6.3 Patrón de componente esperado

```tsx
// src/components/ui/glass-card/GlassCard.tsx
import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';
import { glassCardVariants, type GlassCardVariants } from './glass-card.variants';

export interface GlassCardProps extends ComponentProps<'div'>, GlassCardVariants {}

/** Panel de vidrio translúcido. Variantes: default, strong, solid. */
export function GlassCard({ variant, className, ...props }: GlassCardProps) {
  return <div className={cn(glassCardVariants({ variant }), className)} {...props} />;
}
```

Reglas que se derivan del ejemplo:

- Props que extienden las nativas del elemento para permitir atributos adicionales.
- Clases combinadas siempre con `cn`, nunca con concatenación de strings.
- Export nombrado, no `default`.

---

## 7. Especificación de secciones

Orden de aparición en la página:

### 7.0 Identidad de marca

- Nombre comercial: **Beytcorp**.
- Razón social: aún no es oficial; mientras tanto se usa el nombre comercial **Beytcorp** en todo el sitio (`site.legalName`).
- Dominio: **beytcorp.com** (verificar disponibilidad antes del despliegue). Se usa como URL canónica y en Open Graph.
- Logotipos provisionales en `public/brand/`: `logo-light.png` (fondos oscuros), `logo-dark.png` (fondos claros, reservado) e `icon.png` (favicon y `apple-icon`). Son imágenes de ejemplo que se reemplazarán por los logotipos oficiales **sin cambiar nombres de archivo ni dimensiones**. Usar `next/image` con `width` y `height` fijos.
- Textos de marca, enlaces y datos de contacto viven en `src/content/site.ts`.

### 7.1 Navbar (fija)

- Logotipo a la izquierda, enlazado a `/`.
- Enlaces de ancla: Servicios, Soluciones SaaS, Proceso, Nosotros, Preguntas frecuentes, Contacto.
- Botón CTA a la derecha: "Agenda una consultoría".
- Fondo transparente al inicio; cambia a `glass-default` con `backdrop-blur` al desplazarse más de 16 px (hook `useScrollPosition`).
- Móvil: botón de menú con `Bars3Icon` y `XMarkIcon`, y panel de vidrio a pantalla completa. Se cierra al navegar por anclas.
- Sección activa resaltada según el scroll (`useActiveSection`).

### 7.2 Hero

- Eyebrow: "Beytcorp · Software, datos y automatización".
- H1 orientado al resultado para el cliente, no a la tecnología. Dirección: "Convertimos tus datos y procesos en decisiones y automatizaciones". Palabras clave con gradiente.
- Subtítulo de una línea.
- Dos botones: primario "Agenda una consultoría" (ancla a Contacto) y secundario "Ver soluciones" (ancla a Soluciones SaaS).
- Visual a la derecha en escritorio y debajo en móvil: placeholder de tablero dentro de `GlassCard` con leve rotación 3D. Cuando existan capturas reales, se reemplaza el placeholder sin cambiar la estructura de la sección.
- Tarjeta flotante de vidrio con una métrica genérica animada. **Sin cifras de clientes ni de proyectos.**
- **No incluir** barra de logotipos de clientes.
- Indicador de desplazamiento inferior con `ChevronDownIcon` (opcional).

### 7.3 Servicios

- Eyebrow "Servicios" y H2.
- Grid de cinco `GlassCard`: dos columnas en tablet, tres en escritorio. La quinta ocupa una fila propia destacada.
  1. **Desarrollo de software a medida:** aplicaciones web y sistemas internos a la medida del negocio.
  2. **Análisis de datos:** limpieza, modelado y visualización de información para decidir mejor.
  3. **Tableros en Power BI:** dashboards integrales con actualización automática y diseño orientado a la gestión.
  4. **Automatización de flujos:** eliminación de tareas manuales repetitivas entre sistemas y equipos.
  5. **Software como servicio (SaaS):** acceso a la plataforma propia sin implementación. Enlaza a 7.4.
- Cada tarjeta: `IconBadge` con icono de Heroicons (`CodeBracketIcon`, `ChartBarIcon`, `PresentationChartLineIcon`, `ArrowPathIcon`, `CloudIcon` o equivalentes), título, descripción de dos a tres líneas y enlace "Conocer más" con `ArrowRightIcon`.
- Hover: borde luminoso y brillo de color en el icono.
- Datos en `src/content/services.ts` con el tipo `ServiceItem`.

### 7.4 Soluciones SaaS (sección destacada)

Es la sección con mayor peso visual de la página.

- Eyebrow "Soluciones SaaS" y H2 que presente el producto.
- Fondo con orbe de luz más intenso y tarjeta `strong`.
- **Galería de capturas:** carrusel o grid accesible de 3 a 6 capturas dentro de marcos de dispositivo en vidrio. Usar `next/image` con WebP o AVIF. Hoy se usan placeholders en `public/images/saas/`.
- **Funcionalidades:** grid de 2 a 3 columnas; cada una con `IconBadge`, título corto y descripción de una línea.
- CTA secundario al final: "Solicita una demostración" (ancla a Contacto).
- **Excluido en esta fase:** planes, precios, tabla comparativa, prueba gratuita y testimonios.

Tipos en `src/content/saas.ts`:

```ts
export interface SaasFeature {
  readonly title: string;
  readonly description: string;
  readonly icon: HeroIconComponent;
}

export interface SaasScreenshot {
  readonly src: string;
  readonly alt: string;
  readonly caption?: string;
}
```

### 7.5 Proceso de trabajo

- Eyebrow "Cómo trabajamos" y H2.
- Cinco pasos: Diagnóstico, Propuesta, Prototipo, Entrega y Soporte.
- Línea de tiempo horizontal en escritorio y vertical en móvil, conectada por una línea de luz.
- Cada paso: número en círculo de vidrio, `IconBadge`, título y descripción breve.

### 7.6 Nosotros

- Eyebrow "Nosotros" y H2.
- Texto corto sobre misión y enfoque de la consultora.
- Tres `GlassCard` de valores (cercanía, calidad técnica, transparencia) con iconos de Heroicons.
- **Sección de equipo:** omitida en esta fase.

### 7.7 Preguntas frecuentes

- Acordeón accesible: `button` con `aria-expanded` y `aria-controls`. Un solo panel abierto a la vez (`faq.store.ts`).
- Preguntas mínimas: tiempos de entrega, modelos de contratación (proyecto, mantenimiento mensual, licencia SaaS), soporte posterior, propiedad del código y datos, y seguridad.
- Icono `ChevronDownIcon` que rota al abrir.
- El contenido de las respuestas se renderiza en el HTML (no se inyecta por JavaScript) para SEO.
- Generar JSON-LD `FAQPage` a partir de los mismos datos de `faq.ts`.

### 7.8 CTA final y contacto

- Sin formulario. WhatsApp es el canal principal y el correo, el secundario. En los textos visibles no se rotulan como «oficial» o «alternativo».
- Sección de contacto: titular a la izquierda y, a la derecha, una tarjeta destacada de WhatsApp (una frase breve y el botón que abre `https://wa.me/<numero>?text=<mensaje>`) y, debajo, el correo con un enlace `mailto:` simple.
- Los CTA con mensaje predeterminado abren WhatsApp directamente (pestaña nueva), sin pasar por la sección de contacto: «Lo quiero» de cada plan (plan, solución y ciclo) y «Cotiza esta solución» de las soluciones sin precios publicados. «Cotiza tu proyecto» aparece solo en el inicio (no en la barra de navegación) y lleva al ancla `#contacto`.
- Botón circular fijo en la esquina inferior derecha (`WhatsAppFab`) en todo el sitio público y en el portal de clientes.
- Portal de clientes: el contacto de soporte (WhatsApp con su número) se muestra en la cabecera, y cada «escríbenos» es un enlace a WhatsApp con el mensaje del caso (renovar, ayuda para ingresar, contratar, cambiar datos de la empresa).
- El logotipo de WhatsApp es un SVG propio (`components/ui/whatsapp/WhatsAppIcon.tsx`), sin librerías externas.
- Valores de ejemplo en variables de entorno, reemplazables sin tocar código:
  - `NEXT_PUBLIC_CONTACT_EMAIL`: valor de ejemplo `contacto@ejemplo.com`
  - `NEXT_PUBLIC_WHATSAPP_NUMBER`: valor de ejemplo `51999999999` (formato internacional sin signos)
  - Se leen en `src/lib/env.ts` con validación Zod y se documentan en `.env.example`.
- Las funciones de `features/contact/` reciben la configuración de contacto como parámetro (inversión de dependencias); no leen `process.env` internamente. `src/lib/contact.ts` las une con las variables de entorno (`contactConfig`, `whatsappLink(mensaje)`).

### 7.9 Footer

- Logotipo, descripción breve de una línea y enlaces de ancla.
- Contacto desde las variables de entorno de 7.8.
- Redes sociales con iconos de Heroicons si no existe logotipo oficial. Si se añaden logotipos oficiales, deben ser SVG propios, sin librerías externas.
- Enlaces legales a `/privacidad` y `/terminos` (placeholders).
- Copyright dinámico: "© {año} Beytcorp. Todos los derechos reservados."

---

## 8. Contenido que NO se implementa en esta fase

No crear componentes ni espacios vacíos para estas secciones.

- Barra de confianza con logotipos o cifras de clientes.
- Casos de éxito.
- Demo interactiva o calculadora de ROI.
- Bloque de inteligencia artificial o mención de IA como sección propia. Las soluciones pueden usar IA, pero no se comunica como oferta destacada.
- Stack tecnológico visible.
- Planes, precios, comparación de SaaS y prueba gratuita.
- Testimonios.
- Sección de equipo.

---

## 9. Estado con Zustand

Zustand gestiona **solo estado de interfaz**. No almacenar contenido estático en stores.

| Store                                           | Estado                           | Acciones                                             |
| ----------------------------------------------- | -------------------------------- | ---------------------------------------------------- |
| `ui.store.ts` (`useUiStore`)                    | `isMobileMenuOpen`, `isScrolled` | `toggleMobileMenu`, `closeMobileMenu`, `setScrolled` |
| `faq.store.ts` (`useFaqStore`)                  | `openIndex: number \| null`      | `toggle(index)`                                      |
| `contact-form.store.ts` (`useContactFormStore`) | `status`, `values`, `errors`     | `setField`, `setErrors`, `setStatus`, `reset`        |

**Reglas:**

- Un store por archivo, bajo `src/store/`, con interfaz de estado y acciones tipadas.
- Consumir siempre con selectores (`useUiStore((s) => s.isScrolled)`) para evitar re-renderizados innecesarios.
- Los stores son mínimos: la validación del formulario vive en `features/contact/`, y el store solo guarda su estado.
- Sin `persist` en esta fase.

---

## 10. Iconografía

- **Única librería:** `@heroicons/react` v2.
- Variantes: `24/outline` por defecto; `24/solid` solo en estados activos o botones primarios.
- Tamaño estándar: `h-6 w-6`. En tarjetas de servicio: `h-8 w-8` dentro de `IconBadge`.
- Color: `text-primary-300` para decorativos; `currentColor` en botones.
- Iconos decorativos con `aria-hidden="true"`. Los que comunican significado llevan `aria-label` o texto visible.
- No usar emojis como iconos.
- Importar cada icono por su ruta específica (`@heroicons/react/24/outline/ChartBarIcon`) para mantener el tree-shaking.

---

## 11. Convenciones de código

### 11.1 Nomenclatura

| Elemento                       | Convención                  | Ejemplo                        |
| ------------------------------ | --------------------------- | ------------------------------ |
| Componentes (archivo y nombre) | PascalCase                  | `GlassCard.tsx`, `ServiceCard` |
| Utilidades y contenido         | kebab-case                  | `cn.ts`, `contact-link.ts`     |
| Stores                         | `*.store.ts`                | `ui.store.ts`                  |
| Hooks                          | `use` + camelCase           | `useScrollPosition.ts`         |
| Variantes cva                  | `*.variants.ts`             | `button.variants.ts`           |
| Props                          | `NombreComponenteProps`     | `ServiceCardProps`             |
| Constantes globales            | `SCREAMING_SNAKE_CASE`      | `SCROLL_THRESHOLD_PX`          |
| Variables y funciones          | camelCase                   | `buildMailtoLink`              |
| Tipos e interfaces             | PascalCase, sin prefijo `I` | `ServiceItem`                  |

### 11.2 TypeScript

- `strict: true`, `noUncheckedIndexedAccess: true`, `noImplicitOverride: true`.
- Preferir `interface` para props y objetos de contenido; `type` para uniones y utilidades.
- Sin `any`. Si un tipo es desconocido, usar `unknown` y acotarlo.
- Props marcadas como `readonly` cuando el componente no las modifica.
- Los datos de `content/` se declaran con tipos explícitos o `satisfies`.
- Alias de importación `@/` apuntando a `src/`.

### 11.3 React y Next.js

- Server Components por defecto. Añadir `'use client'` solo cuando el componente use estado, efectos, eventos o Motion.
- Componentes funcionales; sin clases.
- Las secciones son presentacionales: reciben datos y no producen efectos secundarios.
- Export nombrado en componentes. Export `default` solo donde Next.js lo exige (`page.tsx`, `layout.tsx`, `not-found.tsx`, `opengraph-image.tsx`).
- Sin `useEffect` para derivar estado; calcular en render.
- Claves de lista estables y únicas (nunca el índice si la lista puede reordenarse).

### 11.4 Estilos

- Tailwind como única forma de estilo. Sin CSS modules ni estilos en línea, salvo valores dinámicos que no se puedan expresar como clase.
- Orden de clases gestionado por `prettier-plugin-tailwindcss`.
- Ningún color ni sombra fuera de los tokens de `@theme`.
- Sin `!important` ni selectores anidados profundos.

### 11.5 Tamaño y complejidad

- Un archivo de componente no debe superar **200 líneas**. Si lo supera, dividir en subcomponentes.
- Una función no debe superar **40 líneas** ni tener más de tres niveles de anidación.
- Preferir retornos tempranos sobre condicionales anidados.
- No duplicar lógica: si una validación o transformación aparece dos veces, se extrae a `lib/` o `features/`.

### 11.6 Comentarios y documentación

- El código se explica por sí mismo; los comentarios explican **por qué**, no **qué**.
- Cada componente de `ui/` tiene un JSDoc breve con su propósito y sus variantes.
- Cada función exportada de `lib/` y `features/` tiene JSDoc con parámetros y retorno.

### 11.7 Accesibilidad como norma de código

- HTML semántico: `header`, `nav`, `main`, `section` con `aria-labelledby`, `footer`.
- Un único `h1` por página; jerarquía de encabezados sin saltos.
- Foco visible con `focus-visible:ring-2 focus-visible:ring-primary-300`.
- Imágenes con `alt` significativo, o `alt=""` si son decorativas.

---

## 12. Calidad, pruebas y flujo de trabajo

### 12.1 Scripts obligatorios en `package.json`

| Script                    | Propósito                      |
| ------------------------- | ------------------------------ |
| `dev`                     | Servidor de desarrollo         |
| `build`                   | Compilación de producción      |
| `start`                   | Servir la compilación          |
| `lint`                    | ESLint sin advertencias        |
| `typecheck`               | `tsc --noEmit`                 |
| `format` y `format:check` | Prettier                       |
| `test`                    | Vitest en modo ejecución única |
| `test:watch`              | Vitest en modo observación     |

### 12.2 Pruebas mínimas

- **Utilidades** (`lib/`, `features/contact/`): casos válidos, inválidos y bordes. Por ejemplo, `buildMailtoLink` codifica correctamente caracteres especiales.
- **Stores**: transiciones de estado (abrir y cerrar menú, único FAQ abierto, reset del formulario).
- **Formulario**: validación de campos y mensajes de error asociados.
- **Componentes `ui/`**: renderizado de variantes y atributos de accesibilidad (`aria-*`).
- **Contenido**: validación del esquema Zod de `content/`, para asegurar que ningún dato rompa la página.
- Las pruebas viven en `tests/` con la misma estructura que `src/`.

### 12.3 Git

- Ramas: `main` (producción, protegida) y `feat/*`, `fix/*`, `chore/*` para trabajo.
- Commits con **Conventional Commits** en inglés: `feat(hero): add gradient headline`, `fix(navbar): close menu on anchor click`.
- Pull requests pequeños, con descripción y checklist de criterios de aceptación.
- Antes de fusionar: `lint`, `typecheck`, `test` y `build` deben pasar.

### 12.4 Herramientas opcionales recomendadas

- **Husky** y **lint-staged**: formato y lint en cada commit.
- **commitlint**: validar el formato de los mensajes de commit.
- **Dependabot** o Renovate: actualizaciones de dependencias.

### 12.5 Configuración de Next.js

- `poweredByHeader: false`.
- `images.formats: ['image/avif', 'image/webp']`.
- Cabeceras de seguridad básicas en `next.config.ts`: `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options` y una política de contenido (CSP) acotada a los orígenes necesarios.
- `reactStrictMode: true`.

---

## 13. SEO, rendimiento y accesibilidad

### 13.1 SEO

- `metadata` de Next.js en `layout.tsx`: `title`, `description`, `openGraph` (`locale: 'es_PE'`), `twitter` y `metadataBase: new URL('https://beytcorp.com')`.
- `title` sugerido: "Beytcorp | Software a medida, análisis de datos y Power BI".
- `description` que mencione los cinco servicios y el SaaS.
- `alternates.canonical` en la página principal.
- `opengraph-image.tsx` generado con la marca.
- `sitemap.ts` y `robots.ts`.
- JSON-LD: `Organization` (nombre, razón social, URL, logotipo), `Service` (una entrada por servicio) y `FAQPage`. Se genera desde los datos de `content/`, no se escribe a mano.
- `<html lang="es">`.

### 13.2 Rendimiento

- `next/image` con `sizes` correcto. `priority` solo en la imagen del hero.
- Fuentes con `next/font` y `display: swap`.
- Componentes cliente solo donde haga falta; el resto son Server Components.
- Animaciones con `transform` y `opacity`. No animar `blur` ni `box-shadow` en bucle.
- Motion con `LazyMotion` y `domAnimation`, usando `m` en lugar de `motion` para reducir el bundle.
- Objetivos Lighthouse: ≥ 90 en Performance, Accesibilidad, Mejores prácticas y SEO en escritorio; ≥ 85 en Performance móvil.

### 13.3 Accesibilidad

- Navegación completa por teclado, con foco visible.
- Contraste mínimo WCAG AA.
- `prefers-reduced-motion` desactiva animaciones no esenciales. El hook `useReducedMotion` centraliza esta lógica.
- Enlace "Saltar al contenido" como primer elemento del `body`.
- Formularios con `label` asociado, `aria-describedby` para errores y `aria-live="polite"` para mensajes de estado.

### 13.4 Responsive

- Diseño móvil primero.
- Breakpoints estándar de Tailwind: `sm`, `md`, `lg`, `xl`.
- Probar en 375 px, 768 px, 1024 px y 1440 px.

---

## 14. Criterios de aceptación

La implementación se considera completa cuando:

1. `lint`, `typecheck`, `test` y `build` pasan sin errores ni advertencias.
2. Todas las secciones de la sección 7 están presentes, en orden, y ninguna de la sección 8 aparece.
3. Los colores usan solo los tokens de la sección 3.2; no hay valores hardcodeados fuera de `globals.css`.
4. Los paneles de vidrio cumplen la sección 3.3.
5. Todos los iconos provienen de `@heroicons/react`.
6. Zustand gestiona menú móvil, cabecera fija, acordeón FAQ y estado del formulario.
7. Las anclas funcionan y el scroll es suave, respetando `prefers-reduced-motion`.
8. El formulario valida en cliente, muestra estados y construye el `mailto:` sin llamar a ningún backend.
9. WhatsApp y correo toman sus valores de variables de entorno.
10. Metadatos, JSON-LD, sitemap, robots y `opengraph-image` están generados.
11. Lighthouse cumple la sección 13.2.
12. El diseño es correcto en las cuatro anchuras de la sección 13.4.
13. Ningún archivo de componente supera 200 líneas ni ninguna función 40 líneas.
14. Las secciones reciben sus datos por props; ninguna importa directamente de `content/`.
15. Ningún componente de `ui/` importa de `sections/`, `content/` ni `features/`.
16. El sitio no muestra cifras, clientes, testimonios, precios ni menciones destacadas a IA.
17. `README.md` documenta instalación, scripts, variables de entorno y despliegue.

---

## 15. Pendientes

| #   | Tema                           | Decisión                                                                                    | Estado               |
| --- | ------------------------------ | ------------------------------------------------------------------------------------------- | -------------------- |
| 1   | Nombre, razón social y dominio | Beytcorp (razón social pendiente) / beytcorp.com (verificar disponibilidad)                 | Confirmado           |
| 2   | Logotipos                      | PNG provisionales en `public/brand/`, a reemplazar por los oficiales con los mismos nombres | Confirmado           |
| 3   | Número de WhatsApp y correo    | Valores de ejemplo en variables de entorno, a reemplazar por los oficiales                  | Confirmado (ejemplo) |
| 4   | Capturas del SaaS              | Placeholders en `public/images/saas/`, a reemplazar por las reales                          | Confirmado (ejemplo) |
| 5   | Destino del formulario         | `mailto:` prellenado y enlace a WhatsApp                                                    | Confirmado           |
| 6   | Tipografía                     | Space Grotesk + Inter (Google Fonts, gratuitas)                                             | Confirmado           |
| 7   | Hosting                        | Vercel                                                                                      | Confirmado           |
| 8   | Analítica                      | Vercel Analytics y Speed Insights                                                           | Confirmado           |
| 9   | Animaciones                    | Motion (`motion/react`) con `LazyMotion`                                                    | Confirmado           |
| 10  | Estado global                  | Zustand, solo para UI                                                                       | Confirmado           |
| 11  | Sección de equipo              | Omitida en esta fase                                                                        | Confirmado           |
| 12  | Páginas legales                | Placeholders en `/privacidad` y `/terminos`                                                 | Confirmado           |
| 13  | Tailwind                       | v4                                                                                          | Propuesta            |
| 14  | TypeScript                     | Modo estricto                                                                               | Propuesta            |
| 15  | Idioma                         | Solo español                                                                                | Propuesta            |

---

## 16. Entregables

1. Proyecto Next.js con la estructura de la sección 5.2.
2. `globals.css` con los tokens de la sección 3.2 y las utilidades de vidrio de la sección 3.3.
3. Componentes `ui/`, `layout/` y `sections/` según las secciones 6 y 7.
4. Contenido tipado en `src/content/` con validación Zod.
5. Stores de Zustand de la sección 9.
6. Lógica del formulario en `src/features/contact/`.
7. Pruebas de la sección 12.2.
8. Metadatos, JSON-LD, `sitemap.ts`, `robots.ts` y `opengraph-image.tsx`.
9. `.env.example`, `.prettierrc`, `eslint.config.mjs`, `tsconfig.json` y `vitest.config.ts` configurados.
10. `README.md` con instalación, scripts, variables de entorno, decisiones de arquitectura y despliegue en Vercel.
