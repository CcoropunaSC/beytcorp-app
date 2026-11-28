import type { PolicySection } from '@/types/legal';

/** Apartados numerados de un documento legal (subtítulos, párrafos y listas). */
function Section({ section, nested = false }: { section: PolicySection; nested?: boolean }) {
  const Heading = nested ? 'h3' : 'h2';
  return (
    <section
      id={section.id}
      aria-labelledby={`${section.id}-title`}
      className="flex flex-col gap-3"
    >
      <Heading
        id={`${section.id}-title`}
        className={
          nested ? 'text-base font-semibold text-ink' : 'mt-4 text-xl font-semibold text-ink'
        }
      >
        {section.title}
      </Heading>
      {section.paragraphs?.map((text) => (
        <p key={text}>{text}</p>
      ))}
      {section.items ? (
        <ul className="list-disc space-y-1 pl-6">
          {section.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ) : null}
      {section.after?.map((text) => (
        <p key={text}>{text}</p>
      ))}
      {section.subsections?.map((child) => (
        <Section key={child.id} section={child} nested />
      ))}
    </section>
  );
}

export function LegalSections({ sections }: { sections: readonly PolicySection[] }) {
  return sections.map((section) => <Section key={section.id} section={section} />);
}
