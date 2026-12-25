"use client";

import { useEffect } from "react";
import { drawerView } from "./layout";
import { live } from "./store";

/** Ties scrolling to the scene. The page is complete without it, so GSAP and Lenis load afterwards. */
export function StoryDriver() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let stop = () => {}, dead = false;
    void Promise.all([import("gsap"), import("gsap/ScrollTrigger"), import("lenis")]).then(([{ gsap }, { ScrollTrigger }, { default: Lenis }]) => {
      if (dead) return;
      gsap.registerPlugin(ScrollTrigger);
      const s = live.story, open = s.drawer;
      const tl = gsap.timeline({ paused: true, defaults: { ease: "power2.inOut", duration: 0.8 } });
      const cam = (at: number, eye: [number, number, number], look: [number, number, number], duration = 0.8) => tl.to(s, { camX: eye[0], camY: eye[1], camZ: eye[2], lookX: look[0], lookY: look[1], lookZ: look[2], duration }, at + 0.1);
      const START = { camX: 1.9, camY: 2.6, camZ: 12.5, lookX: 0, lookY: 2.02, lookZ: 0, doors: 0, sheet: 0, stamp: 0, mark: 0, parcel: 0, pack: 0, lid: 0, away: 0 };
      Object.assign(s, START); open.fill(0);
      tl.set({}, {}, 0);
      cam(0, [-0.7, 3.05, 7.9], [0.1, 2.85, 0]); tl.to(s, { doors: 1 }, 0.1).to(s, { away: 1, duration: 0.5 }, 0.05).to(s, { away: 0, duration: 0.7 }, 9.25);
      for (let i = 0; i < 6; i++) {
        const v = drawerView(i);
        cam(1 + i, v.eye, v.look);
        tl.to(open, { [i]: 1, duration: 0.55 }, 1.35 + i).to(open, { [i]: 0, duration: 0.5 }, 2.05 + i);
        if (i === 0) tl.to(s, { doors: 0, duration: 0.6 }, 1.1);
      }
      cam(7, [0.8, 2.45, 5.3], [0, 1.98, 0.4]);
      tl.to(s, { sheet: 1, duration: 0.34, ease: "power2.out" }, 7.25).to(s, { stamp: 1, duration: 0.18, ease: "power3.in" }, 7.6).set(s, { mark: 1 }, 7.78).to(s, { stamp: 0, duration: 0.18 }, 7.8);
      tl.to(s, { sheet: 2, duration: 0.22, ease: "power2.in" }, 8.08);
      cam(8, [1.2, 3.9, 7.4], [0, 0.5, 2.7], 0.45);
      tl.to(s, { parcel: 1, duration: 0.3, ease: "power2.out" }, 8.2).to(s, { pack: 1, duration: 0.36, ease: "none" }, 8.42).to(s, { lid: 1, duration: 0.24 }, 8.74);
      cam(9, [-1.5, 2.8, 12.4], [0.7, 2.35, 0]); tl.to(s, { parcel: 2 }, 9.1);
      tl.set({}, {}, 10);

      // Sections can be taller than the screen, so progress is measured between their centres, not in equal steps.
      const scenes = [...document.querySelectorAll<HTMLElement>("[data-scene]")];
      const story = scenes[0].parentElement!;
      let stops: number[] = [];
      const measure = () => { stops = scenes.map((e) => { const r = e.getBoundingClientRect(); return r.top + scrollY + r.height / 2 - innerHeight / 2; }); stops[0] = 0; };
      const place = () => {
        const y = scrollY;
        let i = stops.findIndex((v) => v > y);
        if (i < 0) i = stops.length;
        const a = stops[i - 1] ?? 0, b = stops[i];
        tl.time(b === undefined ? 10 : Math.max(0, i - 1) + (y - a) / Math.max(1, b - a));
        story.style.setProperty("--scene", scenes[Math.round(tl.time())]?.dataset.scene ?? "");
        live.wake();
      };
      const trigger = ScrollTrigger.create({ trigger: scenes[0].parentElement, start: "top top", end: "bottom bottom", onUpdate: place, onRefresh: () => { measure(); place(); } });
      measure(); place();
      const smooth = matchMedia("(pointer: fine)").matches ? new Lenis({ lerp: 0.13 }) : null;
      const tick = (t: number) => smooth?.raf(t * 1000);
      if (smooth) { smooth.on("scroll", ScrollTrigger.update); gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0); }
      stop = () => { trigger.kill(); tl.kill(); if (smooth) { gsap.ticker.remove(tick); smooth.destroy(); } Object.assign(s, START); open.fill(0); };
    });
    return () => { dead = true; stop(); };
  }, []);
  return null;
}
