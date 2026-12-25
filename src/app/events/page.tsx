import Link from "next/link";
import { ArrowDownRight } from "lucide-react";
import EventsList from "@/components/events/EventsList";
import Muggu from "@/components/ui/Muggu";
import { site } from "@/config/site";
import {
  getPastMoments,
  getSemesterCalendar,
  getUpcomingEvents,
} from "@/lib/data";

export default async function EventsPage() {
  const [events, moments, calendar] = await Promise.all([
    getUpcomingEvents(),
    getPastMoments(),
    getSemesterCalendar(),
  ]);

  return (
    <>
      <header className="relative overflow-hidden border-b border-[var(--bd)] bgp px-5 pb-16 pt-14 sm:px-8 sm:pb-20 sm:pt-20 lg:px-12">
        <Muggu className="sp pointer-events-none absolute -right-20 -top-20 w-80 text-[var(--gd)] opacity-20 sm:right-8 sm:top-4 sm:w-[25rem]" />
        <div className="relative z-10 mx-auto max-w-7xl">
          <p className="eb">
            <span className="te mr-2 tracking-normal">వేడుకలు</span> •
            Celebrations &amp; Events
          </p>
          <h1 className="serif mt-5 max-w-4xl text-[clamp(2.8rem,7vw,5.8rem)] font-semibold leading-[1.02] tracking-[-0.045em]">
            Make room for a little celebration.
          </h1>
          <p className="cm mt-5 max-w-2xl text-lg leading-8">
            Festivals, familiar faces, and new memories in the heart of Kamand
            Valley.
          </p>
          <nav aria-label="Events page sections" className="mt-9 flex flex-wrap gap-3">
            {[
              ["Upcoming", "#upcoming"],
              ["Past & Gallery", "#past"],
              ["Semester Calendar", "#calendar"],
            ].map(([label, href]) => (
              <Link className="btn bo px-4 py-2.5 text-sm" href={href} key={href}>
                {label} <ArrowDownRight aria-hidden="true" size={15} />
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <EventsList
        events={events}
        moments={moments}
        photoArchiveUrl={site.urls.photoArchive}
      />

      <section id="calendar" className="bgp scroll-mt-24 px-5 py-20 sm:px-8 sm:py-28 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 grid gap-8 md:grid-cols-[1fr_auto] md:items-end">
            <div>
              <p className="eb">January — November</p>
              <h2 className="serif mt-3 text-4xl font-semibold leading-tight tracking-[-0.03em] sm:text-5xl">
                A semester, in good company.
              </h2>
            </div>
            <p className="cm max-w-sm leading-6">
              Save the dates as they take shape. Unannounced timings will be
              shared closer to each gathering.
            </p>
          </div>
          <ol className="border-t border-[var(--bd)]">
            {calendar.map((item) => (
              <li
                className="grid gap-3 border-b border-[var(--bd)] py-5 sm:grid-cols-[8rem_1fr] sm:gap-8 sm:py-6"
                key={item.id}
              >
                <div className="flex items-center gap-3 sm:items-start">
                  <span
                    className="mt-1.5 size-2.5 shrink-0 bg-[var(--gd)]"
                    aria-hidden="true"
                  />
                  <span className="eb">{item.month}</span>
                </div>
                <div className="grid gap-2 md:grid-cols-[10rem_1fr] md:gap-8">
                  <p className="text-sm font-semibold text-[var(--ac)]">{item.date}</p>
                  <div>
                    <h3 className="serif text-xl font-semibold sm:text-2xl">{item.title}</h3>
                    <p className="cm mt-1 max-w-3xl text-sm leading-6">
                      {item.description}
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
