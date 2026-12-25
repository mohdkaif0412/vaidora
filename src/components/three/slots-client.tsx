"use client";

import { useLayoutEffect, useRef } from "react";
import { claimStage, live, type SceneData } from "./store";

export function StageSlot({ data, className, children }: { data: SceneData; className: string; children?: React.ReactNode }) {
  const el = useRef<HTMLDivElement>(null);
  const key = JSON.stringify(data);
  useLayoutEffect(() => claimStage({ el: el.current!, data: JSON.parse(key) }), [key]);
  return <div ref={el} aria-hidden="true" className={`relative ${className}`}>{children}</div>;
}

/** Drag, swipe sideways or use the arrow keys to turn the pack. */
export function PackViewer({ data, hint, background, children }: { background: string; data: Extract<SceneData, { scene: "product" }>; hint: string; children: React.ReactNode }) {
  const from = useRef<{ x: number; y: number; turn: number; tilt: number } | null>(null);
  useLayoutEffect(() => { live.turn = 0.1; live.tilt = 0.08; }, []);
  const set = (turn: number, tilt: number) => { live.turn = turn; live.tilt = Math.max(-0.35, Math.min(0.55, tilt)); live.wake(); };
  return (
    <div>
      <div role="group" tabIndex={0} aria-label={`${data.pack.name}. ${hint}`} style={{ background }} className="cursor-grab touch-pan-y overflow-hidden rounded-lg select-none active:cursor-grabbing"
        onPointerDown={(e) => { from.current = { x: e.clientX, y: e.clientY, turn: live.turn, tilt: live.tilt }; e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => { const f = from.current; if (f) set(f.turn + (e.clientX - f.x) * 0.011, f.tilt + (e.pointerType === "mouse" ? (e.clientY - f.y) * 0.005 : 0)); }}
        onPointerUp={() => { from.current = null; }} onPointerCancel={() => { from.current = null; }}
        onKeyDown={(e) => {
          const d = { ArrowLeft: [-0.35, 0], ArrowRight: [0.35, 0], ArrowUp: [0, -0.12], ArrowDown: [0, 0.12] }[e.key];
          if (d) { e.preventDefault(); set(live.turn + d[0], live.tilt + d[1]); }
        }}>
        <StageSlot data={data} className="aspect-square max-h-[70svh] w-full">{children}</StageSlot>
      </div>
      <p className="stage-only mt-3 text-center text-sm text-ink-soft">{hint}</p>
    </div>
  );
}
