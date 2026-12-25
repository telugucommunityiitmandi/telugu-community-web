import type { Festival, FestivalEvent } from "@/lib/types";

export type PublicPayment = { amountInr: number };

export type PublicFestivalEvent = Omit<FestivalEvent, "payment" | "updatedBy"> & {
  payment: PublicPayment | null;
  updatedByName: string;
};

export type PublicFestival = Omit<Festival, "updatedBy"> & {
  updatedByName: string;
};
