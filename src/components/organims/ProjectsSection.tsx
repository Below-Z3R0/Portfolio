"use client";
import { useState } from "react";
import { EyebrowReveal } from "../animations/Animations";
import { Button, Paragraph, Title2, Title3 } from "../components";
import { ProjectCard } from "../molecules/ProjectCard";
import type { ProjectsSectionProps } from "../types";

export function ProjectsSection({
  project_section_data,
  projects_array_data,
  currentLang,
}: ProjectsSectionProps) {
  // Las pestañas salen de la DB (section.projects.sections): key filtra, txt se muestra.
  const { sections } = project_section_data;
  const [section, setSection] = useState(sections[0]?.key ?? "");

  const projects = projects_array_data.filter(
    (project) => project.meta.section === section,
  );

  return (
    <section id="Proyects" className="flex flex-col gap-10">
      {/* Cabecera de la sección */}
      <div className="flex items-start flex-col gap-4">
        <EyebrowReveal>
          <Title3 txt={project_section_data.title_sm} />
        </EyebrowReveal>
        <Title2 txt={project_section_data.title_lg} />
        <Paragraph className="max-w-2xl" txt={project_section_data.paragraph} />
      </div>
      <div className="flex gap-3 flex-wrap">
        {sections.map((item) => (
          <Button
            key={item.key}
            txt={item.txt}
            buttonBody={`bg-popover transition-shadow rounded-xl h-10 px-4 border hover:border-accent ${
              item.key === section ? "border-accent" : "border-border"
            }`}
            onClick={() => setSection(item.key)}
          />
        ))}
      </div>
      {/* Grid de Proyectos de la sección activa */}
      <div className="w-full flex flex-wrap qw:flex-row gap-8 flex-col">
        {projects.map((project) => (
          <ProjectCard
            key={`${project.key}-${currentLang}`}
            project_data={project}
            labels_data={project_section_data.labels}
            category={project_section_data.title_lg}
          />
        ))}
      </div>
    </section>
  );
}
