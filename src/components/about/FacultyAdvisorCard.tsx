import { SurfaceCard } from "@/components/ui/SurfaceCard";

export default function FacultyAdvisorCard({
  advisorName,
}: {
  advisorName: string | null;
}) {
  return (
    <SurfaceCard
      as="article"
      tone="sand"
      className="mt-12 grid gap-6 sm:grid-cols-[auto_1fr] sm:items-center"
    >
      <div aria-hidden="true" className="serif flex size-16 items-center justify-center border border-[var(--gd)] bgp text-2xl font-semibold text-[var(--ac)]">
        FA
      </div>
      <div>
        <p className="eb">Faculty Advisor</p>
        <h3 className="serif mt-2 text-2xl font-semibold">
          {advisorName ?? "Advisor details will be shared soon."}
        </h3>
        <p className="cm mt-2 max-w-2xl leading-7">
          {advisorName
            ? "A steady guide for the student community, helping our traditions and campus life come together."
            : "The community's faculty advisor will be introduced here when details are available."}
        </p>
      </div>
    </SurfaceCard>
  );
}
