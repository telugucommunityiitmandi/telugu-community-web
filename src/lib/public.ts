import type { Festival, FestivalEvent } from "@/lib/types";
import type { PublicFestival, PublicFestivalEvent } from "@/lib/public-types";

export function toPublicEvent(event: FestivalEvent): PublicFestivalEvent {
  const { payment, updatedBy, ...publicEvent } = event;

  return {
    ...publicEvent,
    payment: payment ? { amountInr: payment.amountInr } : null,
    updatedByName: updatedBy.name,
  };
}

export function toPublicFestival(festival: Festival): PublicFestival {
  const { updatedBy, ...publicFestival } = festival;

  return {
    ...publicFestival,
    updatedByName: updatedBy.name,
  };
}
