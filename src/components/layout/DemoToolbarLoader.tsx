"use client";

import dynamic from "next/dynamic";
import { isDemo } from "@/lib/seams/viewer";

const DemoToolbar = dynamic(() => import("@/components/layout/DemoToolbar"), {
  ssr: false,
});

export function DemoToolbarLoader() {
  if (!isDemo) return null;
  return <DemoToolbar />;
}
