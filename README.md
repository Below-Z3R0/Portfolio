<div align="center">

# 🏛️ Emmanuel Centeno — Portfolio-v2

**Personal portfolio — Next.js 16 + TypeScript + Tailwind v4 + Supabase + Motion**

_"Modern stack. Personal brand. Production-ready architecture."_

[![Next.js](https://img.shields.io/badge/Next.js-16.2.6-000000?logo=nextdotjs)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19.2.4-61DAFB?logo=react)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9.3-3178C6?logo=typescript)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3.0-38B2AC?logo=tailwindcss)](https://tailwindcss.com)
[![Supabase](https://img.shields.io/badge/Supabase-Auth_%2B_RPC-3ECF8E?logo=supabase)](https://supabase.com)
[![License](https://img.shields.io/badge/License-MIT-lightgrey)](./LICENSE)

[Demo](https://emmanueltech.vercel.app) · [Stack](#-stack-tecnológico) · [Arquitectura](#-arquitectura) · [Instalación](#-instalación) · [Features](#-features) · [Roadmap](#-roadmap)

</div>

---

## 📋 Tabla de contenidos

- [✨ Visión general](#-visión-general)
- [🧩 Features](#-features)
- [🛠️ Stack tecnológico](#-stack-tecnológico)
- [🏗️ Arquitectura](#-arquitectura)
- [🎨 Sistema de diseño](#-sistema-de-diseño)
- [🔐 Datos & autenticación](#-datos--autenticación)
- [🚀 Instalación](#-instalación)
- [📜 Scripts disponibles](#-scripts-disponibles)
- [🧪 Reporte de issues](#-reporte-de-issues)
- [🗺️ Roadmap](#-roadmap)
- [📄 Licencia](#-licencia)

---

## ✨ Visión general

**Portfolio-v2** es el portfolio personal de Emmanuel Centeno, migrado de un template de create-next-app a una arquitectura completa de producción con:

- **Landing bilingüe (ES / EN)** servida dinámicamente desde una BD PostgreSQL (Supabase) via RPC.
- **Sistema de theming con 4 paletas** (dark, light, rosepine-dark, rosepine-light) usando CSS custom properties y patrón shadcn/Material 3.
- **Animaciones con Motion** (LazyMotion + 7 wrappers level-based) sin recargar la página.
- **Formulario de contacto** con EmailJS (envía email al admin + auto-reply al usuario).
- **Modal fullscreen** de proyectos con info detallada (tecnologías + descripción interactiva).
- **Imágenes raster optimizadas** con un custom loader para Supabase Storage.

El sitio está construido como un **Server Component orquestador** (`app/page.tsx`) que hace 17 queries en paralelo a Supabase, valida con Zod, y reensambla en un `GeneralData` que se pasa tipado a los 7 organismos.

## 🧩 Features

### Landing page

- 7 secciones: Hero, Skills, Projects, AboutMe, Contact, Footer, Header.
- Datos dinámicos desde Supabase (sin hardcodear en componentes).
- Skeletons espejados durante la carga (mismo layout que la página real).

### Animaciones

- `LazyMotion` con `domAnimation` (bundle reducido a 4.6KB vs 30KB de `framer-motion`).
- 7 wrappers level-based reveal: `SectionReveal`, `TextReveal`, `SlideReveal`, `StaggerGroup`, `StaggerItem`, `EyebrowReveal`, `PopReveal`.
- `<AnimatePresence>` en 3 modales (success, error, modal de proyecto) para exit animations.
- Variants reutilizables (definidas una vez en `Animations.tsx`).

### Sistema de theming v2

- 4 paletas configurables: `dark`, `light`, `rosepine-dark`, `rosepine-light`.
- 36 CSS variables por paleta (background, card, popover, primary, accent, semantic states, borders, etc.).
- Shadcn conventions: `{rol}` y `{rol}-foreground` (texto sobre el rol).
- `next-themes` con `attribute="class"` (no `data-theme`) para matchear los selectores CSS.
- Script inline anti-flash (FOUC) en `<head>` para que el tema se aplique antes del primer paint.

### Sistema de assets dual

- **Imágenes raster** (`<Image>` con custom loader que añade `?width=&quality=` a la URL de Supabase Storage).
- **SVGs inline** con `ICON_REGISTRY` tipado (Zod `IconNameSchema` valida las keys).
- **Barrel pattern** (`components.ts`) re-exporta todos los componentes; type helpers (`PortfolioClient`) dan tipos derivados del schema de Supabase.

## 🛠️ Stack tecnológico

| Capa        | Herramienta                                 | Versión |
| ----------- | ------------------------------------------- | ------- |
| Framework   | Next.js (App Router + Turbopack + RSC)      | 16.2.6  |
| Lenguaje    | TypeScript (strict)                         | 5.9.3   |
| UI          | React                                       | 19.2.4  |
| Styling     | Tailwind CSS v4 (con `@theme` + tokens)     | 4.3.0   |
| Animations  | Motion (LazyMotion + `domAnimation`)        | 13.x    |
| Lint/Format | Biome                                       | latest  |
| Runtime     | Bun                                         | latest  |
| Data        | Supabase (Postgres + Auth + RPC + Storage)  | cloud   |
| Forms       | React Hook Form + Zod (resolver)            | latest  |
| Email       | EmailJS (client-side)                       | latest  |
| Fonts       | Geist + Geist_Mono (via `next/font/google`) | latest  |

## 🏗️ Arquitectura

```
src/
├── app/                          # Next.js App Router
│   ├── layout.tsx               # Root (ThemeProvider + LazyMotion + FOUC)
│   ├── page.tsx                 # Server Component orquestador (async)
│   ├── loading.tsx              # HomePageSkeleton
│   ├── error.tsx                # ErrorBoundary raíz
│   └── globals.css              # Theming v2 (4 paletas × 36 vars)
│
├── components/
│   ├── atoms/                   # 12 (Button, LinkButton, Span, Title1-4, IconRender, etc.)
│   ├── molecules/               # 8 (Modal, Formulary, ProjectCard, NavBar, etc.)
│   ├── organims/                # 9 (HeroSection, SkillsSection, etc.)
│   ├── animations/              # Motion wrappers (7 level-based)
│   ├── skeletons/               # 6 loading states
│   ├── hooks/                   # themeProvider, useTheme, theming.v2
│   ├── types.ts                 # UI contracts
│   ├── schemas.ts               # Zod schemas (fuente de verdad)
│   └── components.ts            # Barrel
│
└── services/
    ├── Data/                    # data.service, metadata.service
    ├── assets/                  # icon-registry, Icons.tsx, supabase-image-loader
    ├── supabase/                # client, server, types
    └── generaldata.service.ts    # Orquestador
```

### Flujo de datos (landing)

```
Browser GET /?lang=es
  ↓
Next.js: app/page.tsx es async, renderiza app/loading.tsx (HomePageSkeleton)
  ↓
Browser ve skeleton ~250-400ms
  ↓
app/page.tsx ejecuta: const currentLang = searchParams.lang || "es"
  ↓
await getGeneralData("es")
  ↓
  17 queries en paralelo a Supabase
  Zod valida cada bloque
  ↓
Next.js hace streaming swap: skeleton → contenido
  ↓
Browser ve la home en español
```

### Flujo del modal de proyecto

```
Browser click en ProjectCard
  ↓ setActivetxt/setOpenModal (state local en ProjectCard)
  → Renderiza <Modal ...> con motion
  → m.div backdrop fade-in + m.div modal spring scale
  → Click en tecnología: setActivetxt(item.description)
  → Description updates (motion is only visual, not data)
```

## 🎨 Sistema de diseño

### Theming v2 (4 paletas, 36 vars)

Patrón shadcn/Material 3: cada rol es un par `{rol}` y `{rol}-foreground` (texto sobre el rol). Variables incluyen: `background`, `card`, `popover`, `primary`, `accent`, semantic states (`destructive`, `warning`, `success`), borders, highlights.

**Paleta `dark`** (default):

- `bg-page: #000000`, `bg-card: #1a1a1a`, `bg-popover: #2a2a2a`
- `primary: #9466ff` (violeta), `primary-foreground: #ffffff`
- `destructive: #f87171`, `warning: #f59e0b`, `success: #34d399`

**Paleta `light`**:

- `bg-page: #ffffff`, `bg-card: #ededed`, `bg-popover: #e4e4e7`
- `primary: #7c3aed`, `primary-foreground: #ffffff`

**Paletas `rosepine-dark` y `rosepine-light`**: colores oficiales Rosepine (Noctalia shell theme).

### Tipografía

- `Geist` (sans-serif) — para la UI general.
- `Geist_Mono` (monospace) — disponible para bloques de código.
- Carga optimizada vía `next/font/google` (self-host, sin CDN).

### Breakpoints custom

- `qw`: 921px (desktop)
- `ew`: 700px (tablet)
- `ww`: 640px (mobile)

### Radios

- `rounded-xl` (default para cards)
- `rounded-2xl`, `rounded-3xl` (modales y containers)

## 🔐 Datos & autenticación

### Variables de entorno

```env
NEXT_PUBLIC_SUPABASE_URL=https://<id>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<anon-key>
NEXT_PUBLIC_EMAILJS_SERVICE_ID=service_xxx
NEXT_PUBLIC_EMAILJS_TEMPLATE_ID=template_xxx
NEXT_PUBLIC_EMAILJS_PUBLIC_KEY=public_key_xxx
```

### Tablas de la BD (schema `portfolio`)

| Tabla                     | Rol                                                  |
| ------------------------- | ---------------------------------------------------- |
| `content_blocks`          | Catálogo semántico de bloques editables              |
| `translations`            | Contenido traducible (`lang_code` + `content jsonb`) |
| `content_blocks_metadata` | Datos no traducibles (image_keys, links, flags)      |
| `general_data`            | Datos globales (metadatos)                           |
| `projects`                | Catálogo de proyectos (content jsonb)                |
| `languages`               | Catálogo de idiomas activos                          |

### Flujo de fetch (genérico)

```ts
export const getData = async <Schema extends z.ZodType>(
  block_key: string,
  lang: string,
  supabase: PortfolioClient,
  schema: Schema
): Promise<z.infer<Schema>> => {
  const { data, error } = await supabase
    .from("translations")
    .select("content, content_blocks!inner(key)")
    .eq("lang_code", lang)
    .eq("content_blocks.key", block_key)
    .limit(1)
    .single();

  if (error || !data) throw new Error(...);
  return schema.parse(data.content);
};
```

El orquestador hace 17 queries en paralelo (8 content + 9 metadata) usando `Promise.all`.

## 🚀 Instalación

### Requisitos

- Bun 1.1+ (o Node.js 20+)
- Una cuenta de Supabase con el schema `portfolio` configurado

### Pasos

```bash
# 1. Clonar
git clone https://github.com/Below-Z3R0/Portfolio-v2.git
cd Portfolio-v2

# 2. Instalar dependencias
bun install

# 3. Variables de entorno
# Editar .env con tus credenciales de Supabase y EmailJS
cp .env.example .env  # (si existe)

# 4. Regenerar tipos desde la BD (opcional, solo si modificaste la BD)
bun run gen-types

# 5. Levantar dev server
bun run dev

# 6. Abrir en el navegador
# http://localhost:3000
```

### Setup de Supabase (primera vez)

1. Crear proyecto en [supabase.com](https://supabase.com)
2. Crear las 6 tablas del schema `portfolio` (ver docs de DB para el DDL)
3. Insertar idiomas iniciales: `INSERT INTO languages (code, name) VALUES ('es', 'Español'), ('en', 'English');`
4. Copiar `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` al `.env`

## 📜 Scripts disponibles

| Script      | Comando             | Función                              |
| ----------- | ------------------- | ------------------------------------ |
| `dev`       | `bun run dev`       | Servidor de desarrollo con Turbopack |
| `build`     | `bun run build`     | Build de producción                  |
| `start`     | `bun run start`     | Sirve el build de producción         |
| `lint`      | `bun run lint`      | Biome check                          |
| `format`    | `bun run format`    | Biome format con auto-fix            |
| `gen-types` | `bun run gen-types` | Regenera `src/types` desde Supabase  |

## 🧪 Reporte de issues

Issues conocidas y deudas técnicas documentadas en [`vault/projects/portfolio-v2/issues.md`](./vault/projects/portfolio-v2/issues.md):

- **27 issues** catalogadas con severidad (🟢 crítica, 🟡 media, 🔵 baja)
- Las críticas afectan funcionalidad core (theming, i18n, sin tests)
- Las medias afectan mantenibilidad (type safety, barrel pattern, error handling)
- Las bajas son polish (SEO, prefers-reduced-motion, i18n de UI)

## 🗺️ Roadmap

- [x] Sistema theming v2 con 4 paletas
- [x] Bilingüe (ES/EN) con i18n dinámico
- [x] Form de contacto con EmailJS
- [x] Modal fullscreen de proyectos
- [x] Custom image loader para Supabase Storage
- [x] Skeletons espejados
- [x] LazyMotion (4.6KB bundle)
- [ ] Tests (Vitest + Playwright)
- [ ] CI (GitHub Actions)
- [ ] Sitemap + robots.txt
- [ ] prefers-reduced-motion handler
- [ ] Monitoring (Sentry o similar)

## 📄 Licencia

MIT — ver archivo `LICENSE`.
