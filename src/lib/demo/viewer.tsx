'use client';

import { createContext, useContext, type ReactNode } from 'react';
import type { Viewer } from '@/lib/types';
import { useDemoState, useHydrated } from '@/lib/demo/store';

const DemoViewerContext = createContext<Viewer>({
  id: null,
  role: 'guest',
  name: 'Guest',
  email: null,
  year: null,
});

export function DemoViewerProvider({ children }: { children: ReactNode }) {
  const state = useDemoState();
  useHydrated();
  return (
    <DemoViewerContext.Provider value={state.viewer}>
      {children}
    </DemoViewerContext.Provider>
  );
}

export function useViewer(): Viewer {
  return useContext(DemoViewerContext);
}
