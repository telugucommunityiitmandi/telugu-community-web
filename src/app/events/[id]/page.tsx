import { Suspense } from "react";
import EventDetailClient from "@/components/events/EventDetailClient";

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
  return <EventDetailClient id={id} />;
}
