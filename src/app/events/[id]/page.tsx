import { Suspense } from "react";
import { notFound } from "next/navigation";
import EventDetailClient from "@/components/events/EventDetailClient";
import { isDemoMode } from "@/lib/demo-mode";
import { publicReads } from "@/lib/data";

export default function EventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-[65vh] bgp px-5 py-20 text-[var(--mu)] sm:px-8 lg:px-12">Loading event details…</div>}>
      <EventFromParams params={params} />
    </Suspense>
  );
}

async function EventFromParams({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const event = await publicReads.getEvent(id);

  if (!event && !isDemoMode) notFound();

  const [festival, teamSet, result, seats] = event
    ? await Promise.all([
        publicReads.getFestival(event.festivalId),
        publicReads.getPublishedTeamSet(id),
        publicReads.getPublishedResult(id),
        publicReads.getSeatSnapshot(id),
      ])
    : [null, null, null, null];

  return (
    <EventDetailClient
      id={id}
      initialEvent={event}
      initialFestival={festival}
      initialTeamSet={teamSet}
      initialResult={result}
      initialSeats={seats}
    />
  );
}
