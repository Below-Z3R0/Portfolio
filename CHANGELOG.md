# Changelog — Portfolio-v2

Todos los cambios relevantes del proyecto (código + setup IA).

## [0.1.1] — 2026-10-09 — Fix CMS i18n icon_key

### Fixed

- **DB (Supabase)**: `icon_key: "postgresql"` → `"postgressql"` en `portfolio.translations` para el bloque `project.centeno-advisory-db`, **ambos idiomas (`es` y `en`) en un único UPDATE**. La key del icon-registry (`PostGresSQLIcon`) está como `"postgressql"` (typo histórico). El `.refine()` de Zod fallaba en runtime en Home (`getSiteData → fetchPayload → safeParse`).
- **Docs**: `portfolio-v2/docs/issues.md` — agregados issues #028 (fix) y #029 (mejora derivada: pasar `IconNameSchema` de `.refine()` a `.enum()` para detectar typos en build).

### Verified

- `SELECT portfolio.get_site_payload('es', array['project.centeno-advisory-db'])` → `"icon_key": "postgressql"` ✓
- `IconNameSchema.safeParse('postgressql')` → `VALID` ✓
- `ProjectItemSchema.safeParse(...)` para ambos idiomas → `OK` ✓
- Cross-check SQL global `WHERE icon_key NOT IN (...registry completo...)` → `0 filas` ✓

## [0.1.0] — 2026-09-01 — Setup IA

### Added

- Estructura canónica Hermes instalada:
  - `AGENTS.md` (entry point)
  - `.hermes.md` (reglas operativas)
  - `KB_LINK.md` (puente al vault Knowledge)
  - `.hermes/project-knowledge.md` (conocimiento operativo)
  - `.gitignore` (excluye `.scratch/`, `.hermes/`, `.repo-map.txt`)
  - `.scratch/` (working space)
  - `README.md` (docs humanos)
  - `CHANGELOG.md` (este archivo)
- Proyecto registrado en vault: `Knowledge/projects/portfolio-v2/`
- `.repo-map.txt` generado en `portfolio-v2/`
- Indexado en Argos como `portfolio-v2`

### Notes

- Carpeta `portfolio-v2/` contiene el código Next.js (ya existía — no se tocó)
- Patrón de referencia: CentenoAdvisory
- Stack confirmado: Next.js + TypeScript + Biome + Bun
