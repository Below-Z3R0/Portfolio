import type { Metadata } from "next";
import { ContactSection } from "@/components/organims/ContactSection";
import { getGeneralData } from "@/services/data/site";
import { SITE_URL } from "@/services/env";
import { SectionReveal } from "../components/animations/Animations";
import {
  AboutMeSection,
  Footer,
  Header,
  HeroSection,
  ProjectsSection,
  SkillsSection,
} from "../components/components";

interface PageProps {
  searchParams: Promise<{ lang?: string }>;
}

// Metadata por idioma: título, description y OG. (El template del layout no aplica al mismo segmento.)
const META = {
  es: {
    title:
      "Emmanuel Centeno — Desarrollador Full Stack | Next.js, Supabase y PostgreSQL",
    description:
      "Desarrollador Full Stack en LATAM. Construyo sitios corporativos, paneles y automatizaciones a medida con Next.js, TypeScript, Supabase y PostgreSQL.",
  },
  en: {
    title:
      "Emmanuel Centeno — Full Stack Developer | Next.js, Supabase & PostgreSQL",
    description:
      "Full Stack developer in LATAM. I build corporate sites, dashboards and custom automations with Next.js, TypeScript, Supabase and PostgreSQL.",
  },
} as const;

export async function generateMetadata({
  searchParams,
}: PageProps): Promise<Metadata> {
  const { lang } = await searchParams;
  const l = lang === "en" ? "en" : "es";
  const { title, description } = META[l];

  return {
    title,
    description,
    alternates: {
      canonical: `/?lang=${l}`,
      languages: { es: "/?lang=es", en: "/?lang=en" },
    },
    openGraph: {
      type: "website",
      url: `/?lang=${l}`,
      siteName: "Emmanuel Centeno",
      title,
      description,
      locale: l === "es" ? "es_ES" : "en_US",
      images: [
        {
          url: "/og-image.jpg",
          width: 1200,
          height: 630,
          alt: "Emmanuel Centeno — Full Stack Developer",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/og-image.jpg"],
    },
  };
}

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

  // Datos estructurados para Google (Person + perfiles).
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: "Emmanuel Centeno",
    jobTitle: "Full Stack Developer",
    url: SITE_URL,
    image: `${SITE_URL}/og-image.jpg`,
    sameAs: [
      hero_section.meta.contacts.github.link,
      hero_section.meta.contacts.linkedin.link,
    ],
    knowsAbout: ["Next.js", "React", "TypeScript", "Supabase", "PostgreSQL"],
  };

  return (
    <>
      <script
        type="application/ld+json"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD armado con datos propios
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <Header nav_data={navbar_section} />

      <main
        id="main-content"
        className="flex flex-col gap-60 max-w-241.5 mx-auto px-5"
      >
        <SectionReveal>
          <HeroSection hero_data={hero_section} />
        </SectionReveal>

        <SectionReveal>
          <SkillsSection skills_data={skills_section} />
        </SectionReveal>

        <SectionReveal>
          <ProjectsSection
            project_section_data={projects_section}
            projects_array_data={projects_array}
            currentLang={currentLang}
          />
        </SectionReveal>

        <SectionReveal>
          <AboutMeSection aboutme_data={aboutme_section} />
        </SectionReveal>

        <SectionReveal>
          <ContactSection contact_data={contact_section} />
        </SectionReveal>
      </main>

      <Footer footer_data={footer_section} />
    </>
  );
}
