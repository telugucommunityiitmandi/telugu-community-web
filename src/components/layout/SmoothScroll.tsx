"use client";

import Lenis from "lenis";
import { useEffect, type ReactNode } from "react";

interface SmoothScrollProps {
  children: ReactNode;
}

export default function SmoothScroll({ children }: SmoothScrollProps) {
  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let lenis: Lenis | undefined;
    let frameId = 0;

    const stop = () => {
      cancelAnimationFrame(frameId);
      lenis?.destroy();
      lenis = undefined;
    };

    const start = () => {
      stop();
      if (mediaQuery.matches) return;

      lenis = new Lenis();
      const animate = (time: number) => {
        lenis?.raf(time);
        frameId = requestAnimationFrame(animate);
      };
      frameId = requestAnimationFrame(animate);
    };

    start();
    mediaQuery.addEventListener("change", start);

    return () => {
      mediaQuery.removeEventListener("change", start);
      stop();
    };
  }, []);

  return <>{children}</>;
}
