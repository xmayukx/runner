import Link from "next/link";

export type Section = { title: string; body: React.ReactNode };

export const CONTACT = (
  <a href="https://www.mhazari.in/" target="_blank" rel="noreferrer">
    mhazari.in
  </a>
);

export function LegalPage({ title, updated, sections }: { title: string; updated: string; sections: Section[] }) {
  return (
    <main className="mx-auto max-w-2xl px-5 py-16 leading-relaxed [&_a]:underline [&_li]:mt-2 [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5">
      <Link href="/">Back to Runner</Link>
      <h1 className="mt-8 text-4xl font-semibold">{title}</h1>
      <p className="text-sm text-muted-foreground">Last updated {updated}</p>
      {sections.map((section) => (
        <section key={section.title} className="mt-10">
          <h2 className="text-xl font-semibold">{section.title}</h2>
          {section.body}
        </section>
      ))}
    </main>
  );
}
