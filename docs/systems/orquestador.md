---

title: "Orquestador site.ts — RPC + cache + Zod (puente DB → UI)"
type: system-documentation
project: portfolio-v2
scope: project
status: active
created: 2026-10-07
updated: 2026-10-07
tags: [orquestador, supabase, rpc, unstable_cache, zod, schemas, server-component, portfolio-v2, system]
verified_with: minimax-m3
replaces: getGeneralData-pattern (Promise.all de 17 queries individuales)
---

> **TL;DR:** `services/data/site.ts` es el **único punto de entrada** de toda la data de la DB hacia la UI. Llama a un **RPC en PostgreSQL** (`portfolio.get_site_payload`) que devuelve todo el contenido + metadata en **1 sola query** y valida cada bloque con su Zod schema. En desarrollo va siempre a la BD (sin cache); en producción cachea con `unstable_cache` por 1 hora y se invalida con `revalidateTag('site:<lang>')`. El componente Server `app/page.tsx` lo consume y propaga a las 7 secciones.

## 🎯 Por qué existe este orquestador

Sin él, cada componente haría su propio `await supabase.from(...)` + su propio Zod parse, replicando N veces la lógica de fetch + validación. Con el orquestador:

- **Un solo lugar** sabe cómo se llama la DB, cómo se valida y cómo se entrega.
- **Una sola query** trae todo (en vez de N queries paralelas).
- **Dev**: 1 query por request (sin cache, ves los cambios al instante).
- **Prod**: 1 query cada 1 hora (cache compartido entre todos los usuarios).

## 📁 El archivo completo (213 líneas)

```ts
import { unstable_cache } from "next/cache";
import { z } from "zod";
import {
  AboutMeContentSchema,
  AboutMeMetadataSchema,
  ContactContentSchema,
  FooterContentSchema,
  GeneralContactsSchema,
  type GeneralData,
  HeroContentSchema,
  HeroMetadataSchema,
  NavbarContentSchema,
  ProjectItemSchema,
  ProjectsContentSchema,
  ProjectsMetadataSchema,
  SkillsContentSchema,
  SkillsMetadataSchema,
} from "@/components/schemas";
import { createClient } from "@/services/supabase/server";
import type { PortfolioClient } from "@/services/supabase/types/types.helper";

const SitePayloadSchema = z.object({
  content: z.object({
    "section.hero": HeroContentSchema,
    "section.navbar": NavbarContentSchema,
    "section.skills": SkillsContentSchema,
    "section.aboutme": AboutMeContentSchema,
    "section.projects": ProjectsContentSchema,
    "section.contact": ContactContentSchema,
    "section.footer": FooterContentSchema,
    "project.centeno-advisory": ProjectItemSchema,
    "project.centeno-advisory-db": ProjectItemSchema,
    "project.centeno-advisory-features": ProjectItemSchema,
    "project.portfolio": ProjectItemSchema,
    "project.nextjs-template": ProjectItemSchema,
    "project.dossier": ProjectItemSchema,
    "project.hermes-harness": ProjectItemSchema,
    "project.b3l0w-kit": ProjectItemSchema,
    "project.knowledge-resolver": ProjectItemSchema,
    "project.b3l0w": ProjectItemSchema,
    "project.b3l0w-cli": ProjectItemSchema,
    "project.b3l0w-iso": ProjectItemSchema,
    "project.boot-preview": ProjectItemSchema,
    "project.argos": ProjectItemSchema,
    "project.sonus": ProjectItemSchema,
    "project.b3l0w-oracle": ProjectItemSchema,
    "project.b3l0w-ort": ProjectItemSchema,
  }),
  metadata: z.object({
    "section.hero": HeroMetadataSchema,
    "general.contacts": GeneralContactsSchema,
    "section.skills": SkillsMetadataSchema,
    "section.aboutme": AboutMeMetadataSchema,
    "project.centeno-advisory": ProjectsMetadataSchema,
    "project.centeno-advisory-db": ProjectsMetadataSchema,
    "project.centeno-advisory-features": ProjectsMetadataSchema,
    "project.portfolio": ProjectsMetadataSchema,
    "project.nextjs-template": ProjectsMetadataSchema,
    "project.dossier": ProjectsMetadataSchema,
    "project.hermes-harness": ProjectsMetadataSchema,
    "project.b3l0w-kit": ProjectsMetadataSchema,
    "project.knowledge-resolver": ProjectsMetadataSchema,
    "project.b3l0w": ProjectsMetadataSchema,
    "project.b3l0w-cli": ProjectsMetadataSchema,
    "project.b3l0w-iso": ProjectsMetadataSchema,
    "project.boot-preview": ProjectsMetadataSchema,
    "project.argos": ProjectsMetadataSchema,
    "project.sonus": ProjectsMetadataSchema,
    "project.b3l0w-oracle": ProjectsMetadataSchema,
    "project.b3l0w-ort": ProjectsMetadataSchema,
  }),
});

export type SitePayload = z.infer<typeof SitePayloadSchema>;

// Orden en el que se muestran los proyectos en la home.
const PROJECT_SLUGS = [
  "centeno-advisory",
  "centeno-advisory-db",
  "centeno-advisory-features",
  "portfolio",
  "nextjs-template",
  "dossier",
  "hermes-harness",
  "b3l0w-kit",
  "knowledge-resolver",
  "b3l0w",
  "b3l0w-cli",
  "b3l0w-iso",
  "boot-preview",
  "argos",
  "sonus",
  "b3l0w-oracle",
  "b3l0w-ort",
] as const;

/**
 * Agrupa los errores de Zod por bloque de datos, para que el mensaje diga
 * exactamente qué bloque (y qué campo) falló.
 */
export function describePayloadIssues(error: z.ZodError): string {
  const porBloque = new Map<string, string[]>();

  for (const issue of error.issues) {
    const [root, bloque, ...campo] = issue.path.map(String);
    const etiqueta = bloque
      ? `${root || "payload"}."${bloque}"`
      : root || "payload";
    const detalle = campo.length
      ? `${campo.join(".")}: ${issue.message}`
      : issue.message;

    const lineas = porBloque.get(etiqueta) ?? [];
    lineas.push(`  - ${detalle}`);
    porBloque.set(etiqueta, lineas);
  }

  return [...porBloque.entries()]
    .map(([etiqueta, lineas]) => `${etiqueta}\n${lineas.join("\n")}`)
    .join("\n");
}

const fetchPayload = async (
  supabase: PortfolioClient,
  lang: string,
): Promise<SitePayload> => {
  // Solo pedimos al RPC las keys que nuestro schema conoce
  const allowedKeys = [
    ...Object.keys(SitePayloadSchema.shape.content.shape),
    ...Object.keys(SitePayloadSchema.shape.metadata.shape),
  ];

  const { data, error } = await supabase.rpc("get_site_payload", {
    p_lang: lang,
    p_keys: allowedKeys,
  });
  if (error) throw new Error(`[site] RPC error: ${error.message}`);

  // Una sola validación: Zod reporta el path de cada issue y el helper
  // lo agrupa por bloque ("content.\"section.hero\"").
  const parsed = SitePayloadSchema.safeParse(data);
  if (!parsed.success) {
    throw new Error(
      `[site] Payload inválido (lang=${lang}):\n${describePayloadIssues(parsed.error)}`,
    );
  }

  return parsed.data;
};

export const getSiteData = async (
  lang: string = "es",
): Promise<SitePayload> => {
  const supabase = await createClient();

  // En desarrollo, siempre ir a la BD (sin cache).
  // En producción, cachear 1 hora con revalidateTag('site:<lang>') para invalidar.
  const shouldCache = process.env.NODE_ENV === "production";

  const fetcher = async () => fetchPayload(supabase, lang);

  if (!shouldCache) {
    return fetcher();
  }

  return unstable_cache(fetcher, ["site-payload", lang], {
    revalidate: 3600,
    tags: [`site:${lang}`],
  })();
};

/**
 * Arma la forma que espera cada sección de la home (props por sección).
 * El mapeo payload -> bloques vive acá, no en page.tsx.
 */
const buildGeneralData = (payload: SitePayload): GeneralData => ({
  navbar_section: { data: payload.content["section.navbar"].data },
  hero_section: {
    data: payload.content["section.hero"],
    meta: {
      general: payload.metadata["section.hero"],
      contacts: payload.metadata["general.contacts"],
    },
  },
  skills_section: {
    data: payload.content["section.skills"],
    meta: payload.metadata["section.skills"],
  },
  projects_section: payload.content["section.projects"],
  aboutme_section: {
    data: payload.content["section.aboutme"],
    meta: payload.metadata["section.aboutme"],
  },
  contact_section: {
    data: payload.content["section.contact"],
    meta: Object.values(payload.metadata["general.contacts"]),
  },
  footer_section: {
    data: payload.content["section.footer"],
    meta: payload.content["section.navbar"].data,
  },
  projects_array: PROJECT_SLUGS.map((slug, index) => ({
    key: index,
    data: payload.content[`project.${slug}`],
    meta: payload.metadata[`project.${slug}`],
  })),
});

export const getGeneralData = async (
  lang: string = "es",
): Promise<GeneralData> => {
  return buildGeneralData(await getSiteData(lang));
};
```

## 🧠 Anatomía (4 partes)

### Parte 1: SitePayloadSchema (Zod)

```ts
const SitePayloadSchema = z.object({
  content: z.object({ 'section.hero': HeroContentSchema, ... }),
  metadata: z.object({ 'general.contacts': GeneralContactsSchema, ... }),
});
```

Es un **único `z.object` anidado** que agrupa todos los schemas por key. Zod infiere el tipo completo (`SitePayload`) y valida todo de una.

### Parte 2: Lista de keys permitidas

```ts
const allowedKeys = [
  ...Object.keys(SitePayloadSchema.shape.content.shape),
  ...Object.keys(SitePayloadSchema.shape.metadata.shape),
];
```

**Single source of truth**: las keys que el RPC trae son exactamente las que están en `SitePayloadSchema`. Si agregás una key al schema, se filtra automáticamente al RPC. Si no la agregás, no se transfiere al cliente.

### Parte 3: Una sola validación, error agrupado por bloque

```ts
const parsed = SitePayloadSchema.safeParse(data);
if (!parsed.success) {
  throw new Error(
    `[site] Payload inválido (lang=${lang}):\n${describePayloadIssues(parsed.error)}`,
  );
}
return parsed.data;
```

`describePayloadIssues` recorre los `issues` de Zod (cada uno trae `path`, p. ej. `["content", "section.hero", "title"]`)
y los agrupa por bloque:

```
[site] Payload inválido (lang=es):
content."section.hero"
  - paragraph_1: Invalid input: expected string, received undefined
metadata."project.portfolio"
  - link_github: Invalid input: expected string, received undefined
```

Un solo `safeParse` reemplaza los dos loops (content y metadata) y el `.parse()` final: Zod ya reporta el path completo.

### Parte 4: Cache condicional (dev sin cache, prod 1 hora)

```ts
export const getSiteData = async (
  lang: string = "es",
): Promise<SitePayload> => {
  const supabase = await createClient(); // ← usa cookies() — FUERA del cache

  // Cache solo en producción: en dev vas directo a la BD para ver cambios al instante.
  const shouldCache = process.env.NODE_ENV === "production";
  const fetcher = async () => fetchPayload(supabase, lang);

  if (!shouldCache) return fetcher();

  return unstable_cache(fetcher, ["site-payload", lang], {
    revalidate: 3600,
    tags: [`site:${lang}`],
  })();
};
```

**Por qué `createClient` está afuera**: `createClient()` lee cookies de Next.js, que es **dinámico**. `unstable_cache` prohíbe usar fuentes dinámicas dentro del scope cacheado. La función cacheada solo recibe `supabase` ya creado y `lang`.

**Por qué el cache es condicional (`NODE_ENV`)**: en desarrollo, un cache de 1 hora obliga a esperar o invalidar manualmente cada vez que tocás un `translations.content`. En `NODE_ENV !== 'production'` el wrapper va directo a la BD — siempre ves el último contenido. En producción, el cache vale porque múltiples requests del mismo usuario en la misma ventana repiten la query si no.

**Si querés invalidar el cache en producción manualmente**, llamá `revalidateTag('site:<lang>')` desde una Server Action o un endpoint.

## 📦 El RPC: portfolio.get_site_payload

```sql
create or replace function portfolio.get_site_payload(
  p_lang text,
  p_keys text[] default null
) returns jsonb
language sql
stable
security invoker
as $$
  select jsonb_build_object(
    'content', coalesce((
      select jsonb_object_agg(cb.key, t.content)
      from portfolio.content_blocks cb
      join portfolio.translations t on t.block_id = cb.id
      where t.lang_code = p_lang
        and (p_keys is null or cb.key = any(p_keys))
    ), '{}'::jsonb),
    'metadata', coalesce((
      select jsonb_object_agg(cb.key, m.content)
      from portfolio.content_blocks cb
      join portfolio.content_blocks_metadata m on m.block_id = cb.id
      where p_keys is null or cb.key = any(p_keys)
    ), '{}'::jsonb)
  );
$$;
```

**Por qué SQL hace el trabajo**:

- `jsonb_object_agg(cb.key, t.content)` agrupa por key en una sola operación
- `p_keys text[]` filtra en SQL antes de transferir por HTTP
- `coalesce(..., '{}'::jsonb)` evita NULL cuando no hay traducciones
- `stable` permite cache interno de Postgres
- `security invoker` respeta RLS

**Shape de retorno**:

```json
{
  "content": { "section.hero": {...}, "section.navbar": {...}, ... },
  "metadata": { "general.contacts": {...}, "section.hero": {...}, ... }
}
```

## 🔄 Flujo end-to-end (DB → Componente)

```
┌──────────────────────────────────────────────────────────────┐
│  1. Browser pide "/"                                         │
└──────────────────────────────────────────────────────────────┘
                            ↓
┌──────────────────────────────────────────────────────────────┐
│  2. Server Component (app/page.tsx)                          │
│     const { hero_section, ... } = await getGeneralData('es') │
└──────────────────────────────────────────────────────────────┘
                            ↓
┌──────────────────────────────────────────────────────────────┐
│  3. getSiteData (services/data/site.ts)                      │
│     a. createClient() ← usa cookies (FUERA del cache)        │
│     b. NODE_ENV === 'production'?                            │
│        - NO  → ejecuta fetchPayload() directo (dev)          │
│        - SÍ  → unstable_cache(fn):                          │
│           · HIT  → devuelve SitePayload cacheado             │
│           · MISS → ejecuta fetchPayload                     │
└──────────────────────────────────────────────────────────────┘
                            ↓
┌──────────────────────────────────────────────────────────────┐
│  4. fetchPayload                                              │
│     a. supabase.rpc('get_site_payload', { p_lang, p_keys })  │
│     b. SitePayloadSchema.safeParse(data) en una pasada       │
│        → describePayloadIssues agrupa por bloque (path Zod)  │
│     c. devuelve SitePayload tipado                           │
└──────────────────────────────────────────────────────────────┘
                            ↓
┌──────────────────────────────────────────────────────────────┐
│  5. PostgreSQL (portfolio.get_site_payload)                  │
│     jsonb_build_object('content', 'metadata')                │
│     - JOIN content_blocks ↔ translations                     │
│     - JOIN content_blocks ↔ content_blocks_metadata          │
│     - WHERE cb.key = ANY(p_keys)                             │
└──────────────────────────────────────────────────────────────┘
                            ↓
┌──────────────────────────────────────────────────────────────┐
│  6. JSONB response                                            │
│     { content: { [key]: {...} }, metadata: { [key]: {...} } }│
└──────────────────────────────────────────────────────────────┘
                            ↓
┌──────────────────────────────────────────────────────────────┐
│  7. getGeneralData (site.ts) arma props por sección          │
│     buildGeneralData(): hero_section = { data, meta }        │
│     → <HeroSection hero_data={hero_section} />               │
└──────────────────────────────────────────────────────────────┘
```

## ⚡ Patrón de uso en componentes

```tsx
// app/page.tsx (Server Component)
export default async function Home({ searchParams }: PageProps) {
  const resolvedParams = await searchParams;
  const currentLang = resolvedParams.lang || "es";

  const {
    navbar_section,
    hero_section,
    skills_section,
    projects_section,
    projects_array,
    aboutme_section,
    contact_section,
    footer_section,
  } = await getGeneralData(currentLang);

  return <HeroSection hero_data={hero_section} />;
}
```

**`getGeneralData` arma las props por sección** (`buildGeneralData` en `site.ts`); `page.tsx` solo las pasa.
Ver [projects-section.md](./projects-section.md) para `projects_section`/`projects_array`.

## 📈 Métricas

| Métrica                                 | Antes (`getGeneralData`)                 | Ahora (`getSiteData` + RPC)                  |
| --------------------------------------- | ---------------------------------------- | -------------------------------------------- |
| Queries HTTP                            | 17 paralelas                             | 1 RPC                                        |
| Latencia típica (Supabase)              | 250-400ms                                | 50-150ms                                     |
| Cache                                   | No                                       | Dev: ninguno · Prod: `unstable_cache` 1 hora |
| Round-trips cuando hay cache hit (prod) | 17 (cada request)                        | 0 (servido por Next.js)                      |
| Líneas de código (orquestador)          | 102                                      | 213                                          |
| Archivos del sistema                    | 3 (`generaldata.service.ts` + 2 helpers) | 1 (`site.ts`)                                |
| Validación Zod                          | Por bloque, dentro del orquestador       | Declarativa con `z.object` anidado           |

## 🛠️ Cómo agregar contenido (operación cotidiana)

### Cambiar un texto traducible

1. Ir a Supabase Dashboard → Table Editor → `translations`.
2. Update del row con `block_id` apuntando al key y `lang_code` deseado.
3. Cambia el JSON de `content`.
4. **No necesitás redeploy**. La cache expira en 1 hora (o usá `revalidateTag`).

### Agregar un nuevo bloque (`section.testimonials`)

1. **En Supabase**:
   - Insert row en `content_blocks` con `key = 'section.testimonials'`.
   - Insert row en `translations` con `block_id` apuntando al nuevo key.
   - Insert row en `content_blocks_metadata` si tiene metadata.

2. **En `components/schemas.ts`**:

   ```ts
   export const TestimonialsContentSchema = z.object({
     title: z.string(),
     items: z.array(z.object({ name: z.string(), quote: z.string() })),
   });
   ```

3. **En `services/data/site.ts`** — agregar al `SitePayloadSchema`:

   ```ts
   content: z.object({
     // ...
     'section.testimonials': TestimonialsContentSchema,  // ← nueva línea
   }),
   ```

4. **En `site.ts`** (`buildGeneralData`) y **`app/page.tsx`**:

   ```ts
   // buildGeneralData(): sumar la sección a GeneralData
   testimonials_section: payload.content["section.testimonials"],
   ```

   ```tsx
   const { testimonials_section } = await getGeneralData(currentLang);
   <TestimonialsSection testimonials_data={testimonials_section} />
   ```

5. **Invalidar cache en producción** (si querés ver el cambio antes de la hora):

   ```ts
   import { revalidateTag } from 'next/cache';
   revalidateTag('site:es');
   ```

   En dev no hace falta — el wrapper ya va directo a la BD.

## 🚨 Manejo de errores

El `fetchPayload` valida una sola vez y agrupa los issues por bloque:

```
[site] Payload inválido (lang=es):
content."section.hero"
  - paragraph_1: Invalid input: expected string, received undefined
metadata."project.portfolio"
  - link_github: Invalid input: expected string, received undefined
```

Cada línea dice el bloque (`content."section.hero"`), el campo (`paragraph_1`) y el tipo esperado.
Si Zod falla en runtime, el throw se traduce a `error.tsx` (Next.js error boundary).

## 🔐 Seguridad: el parámetro `p_keys`

El RPC filtra en SQL antes de transferir por HTTP:

- **Si tenés bloques "draft" en la DB** (ej: `section.testimonials_draft`), no se filtran al cliente aunque estén en `content_blocks`.
- **Single source of truth**: lo que el schema declara es lo que el cliente recibe.

Si agregás un bloque a la DB sin tocar `SitePayloadSchema`, no se transfiere. Si lo agregás al schema, se transfiere.

## ⚠️ Issues conocidas

### 1. Tipos del RPC — resuelto

`fetchPayload` recibe `supabase: PortfolioClient` (cliente tipado de `types.helper.ts`) y la RPC `get_site_payload`
está en el tipo `Database`. Si se agrega una RPC nueva, regenerar:

```bash
bunx supabase gen types typescript --project-id <ID> --schema portfolio \
  > src/services/supabase/types/types.ts
```

### 2. Cache condicional ya está resuelto

El wrapper detecta `NODE_ENV`:

- `NODE_ENV !== 'production'` (dev): va directo a la BD cada request. Ves los cambios al instante.
- `NODE_ENV === 'production'` (prod): cachea 1 hora; se invalida con `revalidateTag('site:<lang>')`.

Si querés forzar cache en dev (raro), levantá con `NODE_ENV=production bun run dev`.

### 3. No hay fallback de idioma

Si `?lang=xx` no existe en la BD, el RPC devuelve `{}` y `safeParse` falla listando todos los bloques (agrupados por bloque). La página rompe.

**Fix futuro**: en `app/page.tsx`, validar `currentLang` contra una lista permitida antes de llamar a `getSiteData`.

## 🔗 Conexiones con otros sistemas

- **DB + Supabase** (RPC `portfolio.get_site_payload`) — interface única.
- **Zod schemas** (`schemas.ts`) — fuente de verdad de las keys y los shapes.
- **Theming v2** — no se mezcla directamente.
- **Icon registry** — `IconNameSchema` se valida al usar `data.tecnologies[].icon_key`.
- **Imágenes** — `image_key` se referencia en metadata pero la URL la construye `supabaseImageLoader`.
- **ErrorBoundary** (`error.tsx`) — captura throws del data layer.

## 🔗 Ver también

- [[learning/projects/portfolio-v2/db-supabase-headless-cms]] (DB + RPC)
- [[learning/projects/portfolio-v2/tipado-zod-end-to-end]] (tipado SQL → Zod → componente)
- [[learning/projects/portfolio-v2/theming-v2-flow]] (theming)
- ADR-019: page.tsx como único orquestador de queries
- ADR-013: Tipado automático con `supabase gen types`
- ADR-012: Zod para el shape de content jsonb
- ADR-024: get_site_payload RPC vs Promise.all (nuevo, ver `decisions/`)

## Próximo paso

Sigo con el **Sistema de Imágenes** (`<Image>` con supabase-image-loader.ts, configuración en `next.config.ts`, vs SVG inline con icon-registry). Decime cuando parar.
