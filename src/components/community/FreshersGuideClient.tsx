import Link from "next/link";
import type { GuideSection } from "@/lib/types";

export default function FreshersGuideClient({
  sections,
}: {
  sections: readonly GuideSection[];
}) {
  return (
    <div className="grid gap-10 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-16">
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <p className="eb">On this page</p>
        <nav aria-label="Freshers' guide contents" className="mt-3">
          <ol className="grid gap-1 sm:grid-cols-2 lg:grid-cols-1">
            {sections.map((section, index) => (
              <li key={section.id}>
                <Link
                  className="flex min-h-11 items-center gap-3 border-b border-border px-2 py-2 text-sm font-medium text-text hover:text-accent"
                  href={`#${section.id}`}
                >
                  <span className="font-mono text-xs text-muted">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  {section.title}
                </Link>
              </li>
            ))}
          </ol>
        </nav>
      </aside>

      <div className="divide-y divide-border border-y border-border">
        {sections.map((section, index) => (
          <section
            id={section.id}
            className="scroll-mt-24 py-8 first:pt-8 last:pb-8 sm:py-10"
            key={section.id}
          >
            <div className="grid gap-6 md:grid-cols-[0.8fr_1.2fr] md:gap-10">
              <div>
                <p className="eb">
                  Guide {String(index + 1).padStart(2, "0")}
                </p>
                <h2 className="serif mt-3 text-3xl font-semibold leading-tight sm:text-4xl">
                  {section.title}
                </h2>
                <p className="cm mt-4 leading-7">{section.introduction}</p>
              </div>
              <ul className="space-y-3">
                {section.tips.map((tip) => (
                  <li
                    className="flex gap-3 leading-7"
                    key={tip}
                  >
                    <span
                      className="mt-3 size-1.5 shrink-0 bg-gold"
                      aria-hidden="true"
                    />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
