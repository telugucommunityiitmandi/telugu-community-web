"use client";

import { useState } from "react";
import { ArrowUpRight, Clock3, MapPin, Ticket } from "lucide-react";
import Muggu from "@/components/ui/Muggu";
import type { EventItem, MomentItem } from "@/lib/types";

const categories = ["All", "Festival", "Cultural", "Movie Night", "Meetup"] as const;

function isConfiguredUrl(url?: string) {
  return Boolean(url && !url.includes("your-"));
}

function EventCard({ event }: { event: EventItem }) {
  const [month, day] = event.date.split(" ");
  const hasRegistration = isConfiguredUrl(event.registrationUrl);

  return (
    <article className="flex flex-col border border-[var(--bd)] bgp">
      <div className="flex items-start justify-between gap-5 border-b border-[var(--bd)] p-5 sm:p-6">
        <div>
          <p className="eb">{event.category}</p>
          <h3 className="serif mt-2 text-2xl font-semibold leading-tight sm:text-3xl">
            {event.title}
          </h3>
        </div>
        <div className="shrink-0 border border-[var(--bd)] bg-[var(--sf)] px-3 py-2 text-center">
          <span className="block text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-[var(--mu)]">
            {month?.replace(",", "").slice(0, 3)}
          </span>
          <span className="serif mt-0.5 block text-2xl font-semibold leading-none text-[var(--ac)]">
            {day?.replace(",", "")}
          </span>
        </div>
      </div>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <p className="cm leading-7">{event.summary}</p>
        <ul className="mt-5 grid gap-3 border-t border-[var(--bd)] pt-5 text-sm sm:grid-cols-2">
          <li className="flex items-center gap-2">
            <MapPin className="ca size-4 shrink-0" aria-hidden="true" />
            <span>{event.location}</span>
          </li>
          <li className="flex items-center gap-2">
            <Clock3 className="ca size-4 shrink-0" aria-hidden="true" />
            <span>{event.time}</span>
          </li>
          <li className="flex items-center gap-2 sm:col-span-2">
            <Ticket className="ca size-4 shrink-0" aria-hidden="true" />
            <span>{event.feeText}</span>
          </li>
        </ul>
        {hasRegistration ? (
          <a
            className="btn bp mt-6 w-fit"
            href={event.registrationUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Register (Google Form) <ArrowUpRight aria-hidden="true" size={17} />
          </a>
        ) : (
          <p className="cm mt-6 w-fit border border-[var(--bd)] px-4 py-3 text-sm font-medium">
            Details Coming Soon
          </p>
        )}
      </div>
    </article>
  );
}

function MomentCard({
  moment,
  index,
  photoArchiveUrl,
}: {
  moment: MomentItem;
  index: number;
  photoArchiveUrl: string;
}) {
  const posterStyles = [
    "from-[#D98A1F] via-[#A83226] to-[#54231D]",
    "from-[#6F1F17] via-[#A83226] to-[#D98A1F]",
    "from-[#A83226] via-[#87502F] to-[#D98A1F]",
    "from-[#33231B] via-[#87502F] to-[#C9853E]",
  ];

  return (
    <article className="mo group relative flex min-h-[25rem] flex-col justify-between overflow-hidden border border-[var(--bd)] bg-[var(--sf)] p-6 sm:p-8">
      <div
        className={`absolute inset-0 bg-cover bg-center ${moment.coverImageUrl ? "" : `bg-gradient-to-br ${posterStyles[index % posterStyles.length]}`}`}
        style={
          moment.coverImageUrl
            ? { backgroundImage: `url("${moment.coverImageUrl}")` }
            : undefined
        }
        role="img"
        aria-label={`${moment.title} event poster`}
      />
      <div className="in2 absolute inset-0">
        <Muggu className="sp absolute -right-[13%] -top-[10%] w-[90%] text-[#F0C27B]/50" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1E1512]/90 via-[#1E1512]/30 to-[#1E1512]/10" />
      </div>
      <div className="relative z-10 flex items-center justify-between gap-4 text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-[#FFF7E9]">
        <span>{moment.date}</span>
        <span className="border border-white/40 px-2 py-1">{moment.category}</span>
      </div>
      <div className="relative z-10 mt-24 text-[#FFF7E9]">
        <p className="text-sm font-medium text-[#F0C27B]">{moment.location}</p>
        <h3 className="serif mt-2 text-3xl font-semibold leading-tight sm:text-4xl">
          {moment.title}
        </h3>
        <p className="mt-3 max-w-lg text-sm leading-6 text-white/85">
          {moment.description}
        </p>
        <a
          className="btn bo mt-6 border-[#FFF7E9] text-[#FFF7E9] hover:text-[#FFF7E9]"
          href={photoArchiveUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          View Photos <ArrowUpRight aria-hidden="true" size={17} />
        </a>
      </div>
    </article>
  );
}

export default function EventsList({
  events,
  moments,
  photoArchiveUrl,
}: {
  events: readonly EventItem[];
  moments: readonly MomentItem[];
  photoArchiveUrl: string;
}) {
  const [activeCategory, setActiveCategory] = useState<(typeof categories)[number]>("All");
  const visibleEvents =
    activeCategory === "All"
      ? events
      : events.filter((event) => event.category === activeCategory);

  return (
    <>
      <section id="upcoming" className="bgp scroll-mt-24 px-5 py-20 sm:px-8 sm:py-28 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <div className="mb-9 max-w-3xl">
            <p className="eb">On the horizon</p>
            <h2 className="serif mt-3 text-4xl font-semibold leading-tight tracking-[-0.03em] sm:text-5xl">
              Gatherings worth looking forward to.
            </h2>
          </div>
          <div className="mb-8 flex flex-wrap gap-2" role="group" aria-label="Filter events by category">
            {categories.map((category) => {
              const isActive = category === activeCategory;
              return (
                <button
                  key={category}
                  type="button"
                  className={`btn ${isActive ? "bp" : "bo"} px-4 py-2.5 text-sm`}
                  aria-pressed={isActive}
                  onClick={() => setActiveCategory(category)}
                >
                  {category}
                </button>
              );
            })}
          </div>
          {visibleEvents.length > 0 ? (
            <div className="grid gap-5 lg:grid-cols-2">
              {visibleEvents.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          ) : (
            <p className="border border-[var(--bd)] bg-[var(--sf)] p-6 text-[var(--mu)]">
              No {activeCategory.toLowerCase()} events are announced just yet.
            </p>
          )}
        </div>
      </section>

      <section
        id="past"
        className="bgs scroll-mt-24 border-y border-[var(--bd)] px-5 py-20 sm:px-8 sm:py-28 lg:px-12"
      >
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 max-w-3xl">
            <p className="eb">
              <span className="te mr-2 tracking-normal">జ్ఞాపకాలు</span> • Past
              gatherings
            </p>
            <h2 className="serif mt-3 text-4xl font-semibold leading-tight tracking-[-0.03em] sm:text-5xl">
              Kamand moments, kept close.
            </h2>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            {moments.map((moment, index) => (
              <MomentCard
                key={moment.id}
                moment={moment}
                index={index}
                photoArchiveUrl={photoArchiveUrl}
              />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
