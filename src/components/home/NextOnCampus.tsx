import NextOnCampusIsland from "@/components/home/NextOnCampusIsland";
import type { PublicFestivalEvent } from "@/lib/public-types";

export default function NextOnCampus({
  candidates,
}: {
  candidates: PublicFestivalEvent[];
}) {
  return (
    <section
      id="events"
      className="bg-bg px-5 py-20 sm:px-8 sm:py-28 lg:px-12"
    >
      <div className="mx-auto max-w-7xl">
        <header className="mb-10 max-w-3xl">
          <p className="eb">Next on campus</p>
          <h2 className="serif mt-4 text-4xl font-semibold leading-tight sm:text-5xl">
            Mark the calendar. Bring your people.
          </h2>
        </header>
        <NextOnCampusIsland candidates={candidates} />
      </div>
    </section>
  );
}
