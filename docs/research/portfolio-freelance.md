---

title: "Portfolio para freelance — capacidad de la card, auditoría y brechas"
type: research
project: portfolio-v2
scope: project
status: active
created: 2026-12-29
updated: 2026-12-29
tags: [freelance, portfolio, content, seo, card, research]
---

> **TL;DR:** La card con imagen agrandada (69 % vs 50 % de contenido) admite **6 líneas con badge / 7 sin badge**
> → el límite seguro es **260 caracteres** (`CARD_PARAGRAPH_MAX` en `schemas.ts`). El diseño está limpio pero hay
> 3 bugs de base (fuente declarada ≠ cargada, `lang="en"` fijo, metadata/OG de relleno). Para usarlo como freelance
> falta lo que un cliente no técnico busca: posicionamiento, oferta/servicios, casos con resultado, testimonios,
> proceso, CV y contacto directo.

## 1. Capacidad de texto en la card (medido)

Medido en Chromium a 1440×900 con el `zoom-110` y el `body` de 18 px que ya existen. La card con imagen ocupa el
ancho completo (926 px CSS: 50 % + 69 % se reparten por `flex-shrink` → 42 %/58 %) y la columna de texto mide ~364 px.

| Card                         | Líneas | Máx. caracteres (binaria sobre texto real) |
| ---------------------------- | ------ | ------------------------------------------ |
| Con imagen + badge destacado | 6      | 277                                        |
| Con imagen sin badge         | 7      | 325                                        |
| Sin imagen (2 columnas)      | 7      | 369                                        |

- Una línea ≈ 42–53 caracteres.
- **Límite aplicado: 260** en `CARD_PARAGRAPH_MAX` (`src/components/schemas.ts`), el caso más ajustado
  (badge) menos ~6 % de margen. Se valida en `paragraph` y en `tecnologies[].description` (el click en un
  icono reemplaza el texto de la card por esa descripción).
- Texto que no entra en la card → va al `modal`.
- `project.iotic-corp` era el único que se pasaba (343 ES / 337 EN → 8 líneas, el párrafo desbordaba):
  quedó en 238 ES / 229 EN.

## 2. Diseño y texto — cómo está hoy

Fortalezas (medidas):

- 4 paletas × 45 vars en `globals.css`; **0 hex** en `src/components` y `src/app/*.tsx`.
- Motion: `motion.` en 0 (LazyMotion strict), sin loops; el único `@keyframes` es `expandLine` (entrada).
- Copy ES/EN con modelo editorial: card = qué es · modal = cómo lo hice.
- Breakpoints propios (`qw` 921, `ew` 700, `ww` 640), cards con y sin imagen, `aria-label` en iconos.

Hallazgos:

| #   | Hallazgo                                                                                                                                                                                         | Dónde                                                                        | Efecto                                                                                           |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| 1   | **Fuente declarada ≠ cargada**: `--font-display: "Inter", sans-serif` pero `layout.tsx` carga Geist y Geist_Mono (`--font-geist-*` que nadie usa) → `document.fonts` solo tiene Geist `unloaded` | `globals.css:87`, `layout.tsx:2-17`                                          | Se renderiza la sans del sistema: distinta en Linux/Win/Mac y se pierde la intención tipográfica |
| 2   | `<html lang="en">` fijo con contenido por defecto en español                                                                                                                                     | `layout.tsx:33`, `page.tsx:17`                                               | A11y + SEO                                                                                       |
| 3   | Metadata de relleno: title `Emmanuel.dev`, description `Created by Emmanuel.dev`; sin `openGraph`, `metadataBase`, hreflang, og-image ni robots/sitemap (`public/` vacío)                        | `layout.tsx:19-22`                                                           | Link compartido sin tarjeta y peor SERP                                                          |
| 4   | 4 sombras con `rgba(139,92,246,...)` hardcodeado                                                                                                                                                 | `HeroSection:47,55`, `ContactSection:30`, `Formulary:145`, `ProjectCard:104` | Color fuera de los tokens                                                                        |
| 5   | `zoom-110` global + 18 px base                                                                                                                                                                   | `layout.tsx:35`                                                              | Texto ~19.8 px efectivos; los breakpoints no se leen en px físicos (qw 921 ≈ 1013 físicos)       |
| 6   | Dominio: el deploy nuevo vive en `emmanueltech.vercel.app`; `emmanuel.dev` sirve el sitio viejo (Emmanuel Fallancy)                                                                              | —                                                                            | Falta dominio propio para el portfolio actual                                                    |

Backdrop-blur (8 usos: nav, menú, modales) es coherente entre sí; no es problema.

## 3. Qué pide un portafolio de programador (mouredev/portafolio-template)

Clasificación del esquema (video `youtu.be/zFbTXe1yFGA`, imagen `mouredev.com/images/portafolio.jpg`):

- **Obligatorio:** nombre · habilidad principal · contacto (email) · CV (PDF) · proyectos principales
  (descripción, tecnologías, imagen, código) · habilidades técnicas categorizadas · sobre mí · experiencia
  laboral · formación.
- **Recomendable:** GitHub/LinkedIn · foto · otros proyectos · habilidades blandas · dominio propio ·
  roles desempeñados.
- **Opcional:** dark/light · traducción · blog/artículos · aficiones · divulgación · contribuciones ·
  qué estoy aprendiendo · reconocimientos · eventos · certificaciones · reseñas · idiomas.
- **Desaconsejado:** redes que no tienen que ver con el perfil · proyectos que no reflejan el conocimiento ·
  exceso de texto · exceso de conocimientos · redundancia · información irrelevante · exceso de animaciones.
- Cualidades de la web: UX/UI, coherencia, uniformidad, responsive, paleta, imágenes proporcionales,
  sinceridad, concisa, actualizada, navegación continua, tono de comunicación, SEO, menos es más.

## 4. Qué cierra clientes freelance (showproof.io)

El cliente que paga no es técnico: decide si «es seguro darte el dinero». 7 señales:

1. **Case studies en lenguaje de cliente** (problema → qué hiciste → resultado medible). No specs técnicas.
2. **Testimonios con nombre, rol y empresa** (3 buenos > 20 genéricos; enlazar LinkedIn si se puede).
3. **Logos de clientes** (con permiso; si no, descriptor anónimo: "PyME de 30 personas, fintech").
4. **Claridad de precio** (rango o mínimo, si se muestra).
5. **Señal de disponibilidad** actualizada (ej. "Disponible para nuevos proyectos · Remote LATAM").
6. **Transparencia de proceso** (descubrimiento → alcance/precio → hitos → entregas).
7. **Dominio propio + email profesional**.

Estructura que convierte: hero con posicionamiento específico → disponibilidad → 3–5 case studies →
testimonios → proceso → precios (opcional) → formulario → about breve con foto.

## 5. Estado actual vs. lo que falta

| Requisito                      | Estado                               | Acción                                                                                  |
| ------------------------------ | ------------------------------------ | --------------------------------------------------------------------------------------- |
| Nombre / foto / sobre mí       | ✅                                   | —                                                                                       |
| Habilidad principal            | ⚠️ genérica ("Full Stack Developer") | Especializar el posicionamiento (a quién y para qué)                                    |
| Proyectos                      | ✅ 17, 4 pestañas                    | Copy → caso con resultado (problema/qué hiciste/qué cambió)                             |
| Tecnologías categorizadas      | ✅ 3 categorías                      | —                                                                                       |
| Disponibilidad                 | ✅ `workstatus` en el hero           | Mantenerla vigente                                                                      |
| GitHub / LinkedIn              | ✅                                   | —                                                                                       |
| Traducción ES/EN + dark/light  | ✅                                   | —                                                                                       |
| **Contacto (email)**           | ❌ solo formulario EmailJS           | Email visible / `hello@tudominio`                                                       |
| **CV (PDF)**                   | ❌ no existe (`public/` vacío)       | Subir PDF + botón en el hero                                                            |
| **Dominio propio**             | ❌ `emmanueltech.vercel.app`         | Apuntar un dominio al deploy nuevo                                                      |
| **Experiencia laboral**        | ❌                                   | Sección (aunque sea autodidacta/freelance)                                              |
| **Formación**                  | ❌                                   | Sección (bootcamp, cursos, autodidacta)                                                 |
| **Servicios / oferta**         | ❌                                   | Qué se puede contratar (landing corporativa, panel/CMS a medida, integración Supabase…) |
| **Case studies con resultado** | ❌                                   | Centeno Advisory e Iotic Corp son la base real; faltan problema + resultado             |
| **Testimonios**                | ❌                                   | Pedirlos a los clientes de Centeno / Iotic                                              |
| **Proceso**                    | ❌                                   | 4 pasos                                                                                 |
| **Precio (rango)**             | ❌                                   | Opcional — decisión del usuario                                                         |
| SEO / OG / sitemap / `lang`    | ❌                                   | metadata real + OG image + `lang` dinámico                                              |
| Fuente real                    | ❌ (Inter no se carga)               | Cargar Inter con `next/font` o usar `--font-geist-sans`                                 |
| Habilidades blandas / idiomas  | ❌                                   | Opcional — con ES/EN ya listo es fácil                                                  |

## 6. Prioridad sugerida

1. **Base** (1 día): fuente real, `lang` dinámico, metadata + OG image, sitemap/robots.
2. **Credibilidad** (2–3 h): CV en PDF + email visible.
3. **Oferta** (1 día): «Servicios» + «Proceso» (4 pasos) + posicionamiento en el hero.
4. **Casos**: 2 case studies reales (Centeno Advisory, Iotic Corp) en el modal, con resultado.
5. **Prueba social**: testimonios/logos si hay permiso.
6. **Opcional**: experiencia, formación, rango de precios.

## Fuentes

- `github.com/mouredev/portafolio-template` — esquema, `assets/data/data.json`, `mouredev.com/images/portafolio.jpg`,
  video `youtu.be/zFbTXe1yFGA`.
- `showproof.io/guides/freelance-developer-portfolio` — 7 señales y estructura que convierte.
- `lilachbullock.com/freelance-portfolio-how-to-build` — 3–5 proyectos, no 15.
