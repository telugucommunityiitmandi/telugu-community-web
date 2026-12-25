"use client";

import { useState } from "react";
import type { GuideSection } from "@/lib/types";

export default function FreshersGuideClient({
  sections,
}: {
  sections: readonly GuideSection[];
}) {
  const [activeSection, setActiveSection] = useState(sections[0]?.id ?? "");
  const activeGuide = sections.find((section) => section.id === activeSection);

  return (
    <div>
      <div className="hidden gap-2 border-b border-[var(--bd)] md:flex" role="tablist" aria-label="Freshers' guide topics">
        {sections.map((section) => {
          const isActive = section.id === activeSection;
          return (
            <button
              key={section.id}
              id={`tab-${section.id}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={`panel-${section.id}`}
              className={`border-b-2 px-4 py-4 text-sm font-semibold transition-colors ${
                isActive
                  ? "border-[var(--ac)] text-[var(--ac)]"
                  : "border-transparent text-[var(--mu)] hover:text-[var(--tx)]"
              }`}
              onClick={() => setActiveSection(section.id)}
            >
              {section.title}
            </button>
          );
        })}
      </div>

      {activeGuide && (
        <section
          id={`panel-${activeGuide.id}`}
          role="tabpanel"
          aria-labelledby={`tab-${activeGuide.id}`}
          className="hidden border-b border-[var(--bd)] py-8 md:block md:py-10"
        >
          <div className="grid gap-8 md:grid-cols-[0.8fr_1.2fr] md:gap-12">
            <div>
              <p className="eb">A few things to know</p>
              <h2 className="serif mt-3 text-3xl font-semibold leading-tight sm:text-4xl">
                {activeGuide.title}
              </h2>
              <p className="cm mt-4 leading-7">{activeGuide.introduction}</p>
            </div>
            <ul className="divide-y divide-[var(--bd)] border-y border-[var(--bd)]">
              {activeGuide.tips.map((tip, index) => (
                <li className="flex gap-4 py-4 leading-7" key={tip}>
                  <span className="serif text-lg font-semibold text-[var(--gd)]">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <div className="divide-y divide-[var(--bd)] border-y border-[var(--bd)] md:hidden">
        {sections.map((section, index) => (
          <details className="group" key={section.id}>
            <summary
              id={section.id}
              className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 [&::-webkit-details-marker]:hidden"
            >
              <span>
                <span className="eb mr-3">{String(index + 1).padStart(2, "0")}</span>
                <span className="serif text-xl font-semibold">{section.title}</span>
              </span>
              <span
                className="serif text-2xl text-[var(--ac)] transition-transform group-open:rotate-45"
                aria-hidden="true"
              >
                +
              </span>
            </summary>
            <div className="grid gap-5 pb-6">
              <p className="cm leading-7">{section.introduction}</p>
              <ul className="space-y-3">
                {section.tips.map((tip) => (
                  <li className="flex gap-3 text-sm leading-6" key={tip}>
                    <span className="mt-2 size-1.5 shrink-0 bg-[var(--gd)]" aria-hidden="true" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          </details>
        ))}
      </div>
    </div>
  );
}
