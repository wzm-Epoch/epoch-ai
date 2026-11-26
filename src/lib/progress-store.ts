"use client";

import { useSyncExternalStore } from "react";
import type { z } from "zod";
import { currentSnapshot, emptySnapshot, parseSnapshot } from "./progress-schema.mjs";

export type Snapshot = z.infer<typeof currentSnapshot>;
export type Attempt = Snapshot["attempts"][number];
export type ExperimentNote = Snapshot["experiments"][string];
type Change = (current: Snapshot) => Snapshot;
type View = { snapshot: Snapshot; state: "ready" | "corrupt" | "unsaved"; raw: string | null };
const key = "epoch-ai.progress";
const initial: View = { snapshot: emptySnapshot() as Snapshot, state: "ready", raw: null };
let view = initial;
let pending: Change[] = [];
let initialized = false;
const listeners = new Set<() => void>();

function emit(next: View) {
  view = next;
  listeners.forEach((listener) => listener());
}

function sync() {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === view.raw && view.state === "ready") return;
    const snapshot = raw ? parseSnapshot(raw) : initial.snapshot;
    emit({ snapshot: pending.reduce((current, change) => change(current), snapshot), state: pending.length ? "unsaved" : "ready", raw });
  } catch {
    try {
      emit({ ...view, raw: window.localStorage.getItem(key), state: "corrupt" });
    } catch {
      emit({ ...view, state: "unsaved" });
    }
  }
}

function onStorage(event: StorageEvent) {
  if (event.key === key || event.key === null) sync();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!initialized) {
    initialized = true;
    window.addEventListener("storage", onStorage);
    sync();
  }
  return () => listeners.delete(listener);
}

export function useProgress() {
  return useSyncExternalStore(subscribe, () => view, () => initial);
}

async function locked<T>(operation: () => T): Promise<T> {
  return navigator.locks ? navigator.locks.request(key, operation) : operation();
}

export async function changeProgress(change: Change) {
  return locked(() => {
    let base: Snapshot;
    let raw: string | null;
    try {
      raw = window.localStorage.getItem(key);
    } catch {
      pending.push(change);
      emit({ ...view, snapshot: change(view.snapshot), state: "unsaved" });
      return false;
    }
    try {
      base = raw ? parseSnapshot(raw) : initial.snapshot;
    } catch {
      pending.push(change);
      emit({ raw, snapshot: change(view.snapshot), state: "corrupt" });
      return false;
    }

    const snapshot = { ...pending.reduce((value, update) => update(value), base), updatedAt: new Date().toISOString() };
    const next = change(snapshot);
    try {
      const serialized = JSON.stringify(next);
      parseSnapshot(serialized);
      window.localStorage.setItem(key, serialized);
      pending = [];
      emit({ raw: serialized, state: "ready", snapshot: next });
      return true;
    } catch {
      pending.push(change);
      emit({ raw, snapshot: next, state: "unsaved" });
      return false;
    }
  });
}

export async function restoreProgress(snapshot: Snapshot) {
  return locked(() => {
    try {
      const serialized = JSON.stringify(snapshot);
      parseSnapshot(serialized);
      window.localStorage.setItem(key, serialized);
      pending = [];
      emit({ raw: serialized, state: "ready", snapshot });
      return true;
    } catch {
      emit({ ...view, state: view.state === "corrupt" ? "corrupt" : "unsaved" });
      return false;
    }
  });
}

export function markSection(paperId: string, sectionId: string, markRead = false) {
  const now = new Date().toISOString();
  return changeProgress((current) => {
    const previous = current.reading[paperId];
    const readSections = previous?.readSections ?? [];
    return { ...current, reading: { ...current.reading, [paperId]: {
      lastSection: sectionId, lastOpenedAt: now,
      readSections: markRead ? [...new Set([...readSections, sectionId])] : readSections,
    } } };
  });
}

export function saveExperiment(id: string, note: Omit<ExperimentNote, "updatedAt">) {
  const updatedAt = new Date().toISOString();
  return changeProgress((current) => ({
    ...current, experiments: { ...current.experiments, [id]: { ...note, updatedAt } },
  }));
}

export function saveAttempt(attempt: Attempt) {
  return changeProgress((current) => ({
    ...current, attempts: current.attempts.some(({ attemptId }) => attemptId === attempt.attemptId)
      ? current.attempts : [...current.attempts, attempt],
  }));
}
