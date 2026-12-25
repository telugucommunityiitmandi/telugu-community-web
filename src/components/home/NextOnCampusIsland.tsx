"use client";

import Link from "next/link";
import { ArrowUpRight, Clock3, MapPin, Ticket } from "lucide-react";
import { DateTile } from "@/components/ui/DateTile";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Te } from "@/components/ui/Te";
import { pickFeatured } from "@/lib/featured";
import { formatIST, getEffectiveTimes, getEventDisplayStatus } from "@/lib/time";
import { useNow } from "@/lib/use-now";
import { useLiveEvents } from "@/lib/seams/live-events";
import { safeHttpUrl } from "@/lib/safe-url";
import type { PublicFestivalEvent } from "@/lib/public-types";

function EventRegistrationLink({ event }: { event: PublicFestivalEvent }) {
  switch (event.registration.mode) {
    case "individual":
    case "core_teams":
    case "self_teams":
      return (
        <Link className="btn bp mt-7 w-fit" href={`/events/${event.id}#register`}>
          Register
        </Link>
      );
    case "external": {
      const registrationUrl = safeHttpUrl(event.registration.externalUrl);
      return registrationUrl ? (
        <a
          className="btn bp mt-7 w-fit"
          href={registrationUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          Register via Google Form ↗
        </a>
      ) : (
        <p className="mt-7 text-sm font-semibold text-accent" role="status">
          Registration link unavailable.
        </p>
      );
    }
    case "none":
      return (
        <Link className="btn bo mt-7 w-fit" href={`/events/${event.id}`}>
          View details
        </Link>
      );
  }
}

export default function NextOnCampusIsland({
  candidates,
}: {
  candidates: PublicFestivalEvent[];
}) {
  const now = useNow();
  const events = useLiveEvents(candidates);

  if (now === null) return null;

  const { primary, next } = pickFeatured(events, now);
  if (!primary) {
    return (
      <>
        <EmptyState
          title="Nothing is on the calendar just yet."
          description="Check back soon for the next gathering at Kamand."
        />
        <Link
          className="bgh mt-6 inline-flex font-semibold"
          href="/events"
        >
          See all festivals this semester →
        </Link>
      </>
    );
  }

  const effectiveTimes = getEffectiveTimes(primary);
  const status = getEventDisplayStatus(primary, now);

  return (
    <div className="grid gap-8 lg:grid-cols-3">
      <article className="grid overflow-hidden border border-border bg-bg sm:grid-cols-5 lg:col-span-2">
        <div className="flex min-h-56 flex-col items-start justify-between bg-surface p-6 sm:col-span-2 sm:p-8">
          <DateTile iso={effectiveTimes.startsAt} />
          <div className="mt-8">
            <StatusBadge status={status} />
          </div>
        </div>
        <div className="flex flex-col justify-center p-6 sm:col-span-3 sm:p-8">
          <h3 className="serif text-3xl font-semibold leading-tight sm:text-4xl">
            {primary.title.en}
          </h3>
          {primary.title.te && <Te className="mt-1">{primary.title.te}</Te>}
          <ul className="mt-6 grid gap-3 text-sm text-muted">
            <li className="flex items-center gap-2">
              <Clock3 className="size-4 shrink-0 text-accent" aria-hidden="true" />
              <span>{formatIST(effectiveTimes.startsAt, { hour: "numeric", minute: "2-digit" })} IST</span>
            </li>
            <li className="flex items-center gap-2">
              <MapPin className="size-4 shrink-0 text-accent" aria-hidden="true" />
              <span>{primary.venue.en}</span>
            </li>
            {primary.payment && (
              <li className="flex items-center gap-2">
                <Ticket className="size-4 shrink-0 text-accent" aria-hidden="true" />
                <span>₹{primary.payment.amountInr}</span>
              </li>
            )}
          </ul>
          <EventRegistrationLink event={primary} />
        </div>
      </article>

      <aside>
        <h3 className="eb mb-3">Also coming up</h3>
        <div className="border-t border-border">
          {next.map((event) => {
            const startsAt = getEffectiveTimes(event).startsAt;
            return (
              <Link
                className="ev group flex min-h-24 items-center gap-4 border-b border-border px-4 py-4"
                href={`/events/${event.id}`}
                key={event.id}
              >
                <DateTile iso={startsAt} />
                <span className="serif min-w-0 flex-1 text-xl font-semibold leading-snug">
                  {event.title.en}
                  {event.title.te && (
                    <Te className="block text-sm font-normal">{event.title.te}</Te>
                  )}
                </span>
                <ArrowUpRight
                  className="arrow size-5 shrink-0"
                  aria-hidden="true"
                />
              </Link>
            );
          })}
        </div>
      </aside>

      <Link
        className="bgh w-fit font-semibold lg:col-span-3"
        href="/events"
      >
        See all festivals this semester →
      </Link>
    </div>
  );
}
