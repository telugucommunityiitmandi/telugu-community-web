import { PosterTile } from "@/components/ui/PosterTile";
import { formatIST } from "@/lib/time";
import type { PublicFestival } from "@/lib/public-types";

export default function CampusMoments({
  festivals,
}: {
  festivals: PublicFestival[];
}) {
  if (festivals.length === 0) return null;

  return (
    <section className="border-y border-border bg-surface px-5 py-20 sm:px-8 sm:py-28 lg:px-12">
      <div className="mx-auto max-w-7xl">
        <header className="mb-10 max-w-3xl">
          <p className="eb">Campus moments</p>
          <h2 className="serif mt-4 text-4xl font-semibold leading-tight sm:text-5xl">
            Memories we keep close.
          </h2>
        </header>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {festivals.map((festival) => (
            <PosterTile
              key={festival.id}
              title={festival.name.en}
              titleTe={festival.name.te}
              meta={formatIST(festival.startsAt, {
                month: "long",
                year: "numeric",
              })}
              href="/events#past"
              tone="plain"
            />
          ))}
        </div>
      </div>
    </section>
  );
}
