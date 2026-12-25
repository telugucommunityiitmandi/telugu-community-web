"use client";

import { useDemoState } from "@/lib/demo/store";

export default function FacultyAdvisorCard() {
  const state = useDemoState();
  const advisor = state.committee.find((member) => member.role === "advisor" && member.active);

  return (
    <article className="mt-12 grid gap-6 border border-[var(--bd)] bg-[var(--sf)] p-6 sm:grid-cols-[auto_1fr] sm:items-center sm:p-8">
      <div aria-hidden="true" className="serif flex size-16 items-center justify-center border border-[var(--gd)] bgp text-2xl font-semibold text-[var(--ac)]">
        FA
      </div>
      <div>
        <p className="eb">Faculty Advisor</p>
        <h3 className="serif mt-2 text-2xl font-semibold">
          {advisor?.name ?? "Demo Faculty Advisor"}
        </h3>
        <p className="cm mt-2 max-w-2xl leading-7">
          A steady guide for the student community, helping our traditions and campus life come together.
        </p>
      </div>
    </article>
  );
}
