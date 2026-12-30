import type { MetadataRoute } from "next";
import { SITE_URL } from "@/services/env";

/** Sitemap con las dos versiones de idioma (i18n por query param). */
export default function sitemap(): MetadataRoute.Sitemap {
  const languages = {
    es: `${SITE_URL}/?lang=es`,
    en: `${SITE_URL}/?lang=en`,
    "x-default": `${SITE_URL}/?lang=es`,
  };

  return [
    {
      url: languages.es,
      changeFrequency: "monthly",
      priority: 1,
      alternates: { languages },
    },
    {
      url: languages.en,
      changeFrequency: "monthly",
      priority: 0.9,
      alternates: { languages },
    },
  ];
}
