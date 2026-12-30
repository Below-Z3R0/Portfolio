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
    "project.dossier": ProjectItemSchema,
    "project.iotic-corp": ProjectItemSchema,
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
    "project.dossier": ProjectsMetadataSchema,
    "project.iotic-corp": ProjectsMetadataSchema,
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
  "dossier",
  "iotic-corp",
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
