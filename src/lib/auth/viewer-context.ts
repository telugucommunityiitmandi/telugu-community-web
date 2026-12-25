"use client";

import { createContext } from "react";
import type { Viewer } from "@/lib/types";

export const guestViewer: Viewer = {
  id: null,
  role: "guest",
  name: "Guest",
  email: null,
  year: null,
};

export const ViewerContext = createContext<Viewer>(guestViewer);
