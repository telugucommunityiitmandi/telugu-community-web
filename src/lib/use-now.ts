'use client';

import { useEffect, useState } from 'react';

export function useNow(intervalMs = 60000): Date | null {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    let timer = 0;
    const stopTimer = () => {
      window.clearInterval(timer);
      timer = 0;
    };
    const refresh = () => {
      if (!document.hidden) setNow(new Date());
    };
    const handleVisibility = () => {
      if (document.hidden) {
        stopTimer();
      } else {
        stopTimer();
        refresh();
        timer = window.setInterval(refresh, intervalMs);
      }
    };

    refresh();
    if (!document.hidden) timer = window.setInterval(refresh, intervalMs);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      stopTimer();
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [intervalMs]);

  return now;
}
