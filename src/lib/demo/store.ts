'use client';

import { useEffect, useSyncExternalStore } from 'react';
import type { DemoState, Viewer } from '@/lib/types';
import { demoSeed } from '@/lib/mock-data';

const schemaVersion = demoSeed.schemaVersion;
const storageKey = `tcw-demo-v${schemaVersion}`;
let currentState: DemoState = demoSeed;
let hydrated = false;
const listeners = new Set<() => void>();

function cloneSeed(): DemoState {
  return structuredClone(demoSeed);
}

function notify(): void {
  for (const listener of listeners) listener();
}

function isDemoState(value: unknown): value is DemoState {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<DemoState>;
  return candidate.schemaVersion === schemaVersion
    && Boolean(candidate.viewer)
    && Array.isArray(candidate.demoStudents)
    && Array.isArray(candidate.terms)
    && Array.isArray(candidate.festivals)
    && Array.isArray(candidate.events)
    && Array.isArray(candidate.registrations)
    && Array.isArray(candidate.complaints)
    && Array.isArray(candidate.committee)
    && Array.isArray(candidate.audit);
}

function persist(state: DemoState): void {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(storageKey, JSON.stringify(state));
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot(): DemoState {
  return currentState;
}

function getServerSnapshot(): DemoState {
  return demoSeed;
}

export function getDemoSnapshot(): DemoState {
  return currentState;
}

export function hydrateDemoStore(): void {
  if (typeof window === 'undefined' || hydrated) return;
  hydrated = true;
  const stored = window.localStorage.getItem(storageKey);

  if (stored === null) {
    currentState = cloneSeed();
    persist(currentState);
  } else {
    let parsed: unknown;
    try {
      parsed = JSON.parse(stored);
    } catch (error) {
      console.error('Unable to read persisted demo data; resetting to seed data.', error);
      currentState = cloneSeed();
      persist(currentState);
      notify();
      return;
    }

    if (isDemoState(parsed)) {
      currentState = parsed;
    } else {
      currentState = cloneSeed();
      persist(currentState);
    }
  }
  notify();
}

export function updateDemoState(updater: (state: DemoState) => DemoState): DemoState {
  const nextState = updater(currentState);
  currentState = nextState;
  persist(nextState);
  notify();
  return nextState;
}

export function setDemoViewer(viewer: Viewer): DemoState {
  return updateDemoState((state) => ({ ...state, viewer }));
}

export function resetDemo(): void {
  currentState = cloneSeed();
  hydrated = true;
  persist(currentState);
  notify();
}

export function useDemoState(): DemoState {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function useHydrated(): boolean {
  useEffect(() => {
    hydrateDemoStore();
  }, []);

  return useSyncExternalStore(
    subscribe,
    () => hydrated,
    () => false,
  );
}
