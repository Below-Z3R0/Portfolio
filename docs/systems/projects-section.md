---

title: "Projects section — pestañas desde la DB, cards y metadata"
type: system-documentation
project: portfolio-v2
scope: project
status: active
created: 2026-12-27
updated: 2026-12-27
tags: [projects, sections, cards, metadata, zod, portfolio-v2, system]
---

> **TL;DR:** La sección de proyectos tiene 4 pestañas (`Web`, `Harness`, `Services`, `OS`) que salen de la DB:
> `section.projects.sections = [{key, txt}]`. Cada proyecto tiene `metadata.section` con la key que le corresponde y
> `ProjectsSection` filtra por ahí. `link_github` y `link_live_demo` son **nullable**: si son `null`, el botón no se
> renderiza. `image_key` decide la card: con imagen = card grande + modal; sin imagen = card compacta.

## El contrato

| Bloque             | Tabla                     | Schema                   | Campos                                                                                                                             |
| ------------------ | ------------------------- | ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| `section.projects` | `translations` (es/en)    | `ProjectsContentSchema`  | `title_sm`, `title_lg`, `paragraph`, `labels{featured, in_construction}`, **`sections[{key, txt}]`**                               |
| `project.{slug}`   | `translations` (es/en)    | `ProjectItemSchema`      | `paragraph`, `tecnologies[]`, `modal?{ img_key, paragraph, tecnologies[] }`                                                        |
| `project.{slug}`   | `content_blocks_metadata` | `ProjectsMetadataSchema` | `title`, **`section`**, `image_key?`, `link_github` (nullable), `link_live_demo` (nullable), `is_relevant?`, `is_in_construction?` |

- `sections[].txt` es la etiqueta visible (se traduce: ES `Servicios` / EN `Services`).
- `sections[].key` es el valor de filtro y debe coincidir **exacto** con `metadata.section` del proyecto.
- Si un proyecto no tiene `section` válida, `ProjectItemSchema`/`ProjectsMetadataSchema` falla en la validación del
  payload (el error nombra el bloque).

## Flujo

1. `src/services/data/site.ts`
   - `PROJECT_SLUGS` define el orden y qué proyectos existen en el payload (las keys de `SitePayloadSchema` también).
   - `getGeneralData(lang)` devuelve `GeneralData`: `projects_section` (= `content["section.projects"]`) y
     `projects_array` (`{ key, data, meta }[]`, en el orden de `PROJECT_SLUGS`).
2. `src/components/organims/ProjectsSection.tsx` (client component)
   - `useState(sections[0]?.key ?? "")` — arranca en la primera pestaña de la DB.
   - Los botones se map-ean de `project_section_data.sections` (`txt` visible, `key` al `setSection`).
   - `projects_array_data.filter((p) => p.meta.section === section)`.
3. `ProjectCard.tsx`
   - `meta.image_key` presente → card grande + click abre el `Modal` (solo si `data.modal` existe).
   - `meta.image_key` ausente → card compacta (sin modal).
   - Botones: `GitHub` solo si `meta.link_github` no es null; `Live Demo` solo si `meta.link_live_demo` no es null.

## Agregar un proyecto

1. **DB** (`content_blocks`): insert `key = 'project.<slug>'`, `owner = 'portfolio'`.
2. **DB** (`translations`): `es` y `en` con el shape de `ProjectItemSchema` (paragraph + tecnologies + modal opcional).
3. **DB** (`content_blocks_metadata`): `title`, `section` (= una `key` de `sections`), `link_github` / `link_live_demo`
   (nullable), `image_key` solo si es proyecto principal.
4. **`site.ts`**: agregar el slug a `PROJECT_SLUGS` **y** las dos entradas en `SitePayloadSchema`
   (`content["project.<slug>"]` y `metadata["project.<slug>"]`). Sin esto el RPC no lo trae (`p_keys`) y Zod no lo valida.

## Agregar una pestaña

1. En `translations` de `section.projects` (es y en) agregar `{ "key": "<Key>", "txt": "<etiqueta>" }` a `sections`.
2. Asignar esa `key` en `metadata.section` de los proyectos que correspondan (si no hay ninguno, la pestaña se ve vacía).

## Iconos de tecnología

El campo `tecnologies[].icon_key` se valida con `IconNameSchema` contra `ICON_REGISTRY`
(`src/services/assets/icon-registry.ts`): una key desconocida hace fallar el Zod del payload.

1. Agregar el componente SVG en `src/services/assets/Icons.tsx` (viewBox 24×24, `fill="currentColor"`, `<title>`).
2. Registrarlo en `ICON_REGISTRY` (`icon-registry.ts`) con la key que va a usar la DB.
3. Usar esa key en `translations.content.tecnologies[].icon_key`.

Keys disponibles: `react`, `docker`, `node`, `supabase`, `typescript`, `tailwind`, `postgressql`, `figma`, `html5`,
`github`, `git`, `next`, `hamburnav`, `language`, `linkedin`, `mail`, `daynight`, `alert_circle`, `refresh_cw`, `home`,
`zod`, `motion`, `framer`, `arch`, `bash`, `bun`, `go`, `lua`, `obsidian`, `onnx`, `oracle`, `python`, `qdrant`.

## Largo del texto de la card

`CARD_PARAGRAPH_MAX = 260` (`src/components/schemas.ts`) es el tope de `paragraph` y de
`tecnologies[].description` (el click en un icono reemplaza el texto de la card). Medido en Chromium a
1440×900: la card con imagen y badge entra 6 líneas (277 chars) y sin badge 7 (325). Lo que no entra va al
`modal`. Detalle en `docs/research/portfolio-freelance.md`.

## Catálogo actual (17 proyectos)

| Sección      | Principal (con imagen)                              | Complementarios (sin imagen)         |
| ------------ | --------------------------------------------------- | ------------------------------------ |
| **Web**      | Centeno Advisory · Portfolio · Dossier · Iotic Corp | Data Base · Features                 |
| **Harness**  | Hermes Harness                                      | b3l0w-kit · Knowledge Resolver       |
| **OS**       | b3l0wz3r0-os                                        | b3l0w-cli · b3l0w-iso · boot-preview |
| **Services** | Argos                                               | Sonus · b3l0w-oracle · b3l0w-ort     |

- `project.nincy` existe en `content_blocks` pero no está en `PROJECT_SLUGS` → no viaja en el payload.
- `project.nextjs-template` y `placeholder.png` siguen en la DB pero fuera del schema (no se muestran).
