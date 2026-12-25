import { useSyncExternalStore } from "react";

export type PackData = { kind: "bottle" | "box" | "tube" | "strip" | "device"; name: string; composition: string | null; pack: string; colour: string; form?: string };
export type SceneData = { scene: "home" } | { scene: "drawer"; slug: string } | { scene: "product"; pack: PackData } | { scene: "track"; step: number; total: number; pickup?: boolean };
export type Slot = { el: HTMLElement; data: SceneData };

let slot: Slot | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

/** A page claims the one shared canvas by registering its slot. */
export function claimStage(next: Slot) {
  slot = next;
  emit();
  return () => { if (slot === next) { slot = null; emit(); } };
}
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const useSlot = () => useSyncExternalStore(subscribe, () => slot, () => null);

/** Live values the scenes read every frame. GSAP writes the story ones; React never re-renders for them. */
export const live = {
  pointerX: 0, pointerY: 0, turn: 0.1, tilt: 0.08, lang: "en",
  story: { doors: 0, drawer: [0, 0, 0, 0, 0, 0], camX: 0, camY: 2.35, camZ: 9.4, lookX: 0, lookY: 2.15, lookZ: 0, sheet: 0, stamp: 0, mark: 0, parcel: 0, pack: 0, lid: 0, away: 0 },
  wake: () => {},
  /** Where the delivery truck is, so a narrow screen can follow it. */
  truckX: -4,
  /** Set by scripts/render-stills.ts to frame the subject in the middle. */
  centred: false,
};
export type Story = typeof live.story;
export { DRAWERS } from "./slugs";
