import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { DoubleSide, MathUtils, Plane, Vector3, type Group, type MeshStandardMaterial } from "three";
import { SLOT_Y, SLOT_Z } from "./cabinet";
import { fitText, paint } from "./labels";
import { Pack } from "./packs";
import { live, type PackData } from "./store";

const KRAFT = { color: "#e2a25c", roughness: 0.85 } as const;
const STAMP_TEXT = { en: ["CHECKED BY", "PHARMACIST"], hi: ["फ़ार्मासिस्ट", "द्वारा जाँचा"] };

/** Hides whatever part of the sheet has gone below the slot. */
const belowSlot = [new Plane(new Vector3(0, 1, 0), -(SLOT_Y + 0.085))];

/** The prescription slides into the cabinet's slot, then the stamp comes down on it. */
export function PrescriptionScene() {
  const sheet = useRef<Group>(null), stamp = useRef<Group>(null), ink = useRef<MeshStandardMaterial>(null);
  const [paper, mark] = useMemo(() => [
    paint(640, 860, (c, w, h) => {
      c.fillStyle = "#fffdf8"; c.fillRect(0, 0, w, h);
      c.fillStyle = "#0a2a1f"; fitText(c, "Rx", 56, 128, 200, 92);
      c.fillStyle = "#d9e3e0"; c.fillRect(56, 168, w - 112, 4);
      c.fillStyle = "#93a7a0";
      [[56, 210, 300], [56, 246, 220], [56, 330, 430], [96, 368, 260], [56, 430, 380], [96, 468, 300], [56, 530, 410], [96, 568, 200]].forEach(([x, y, l]) => c.fillRect(x, y, l, 13));
      c.strokeStyle = "#0a2a1f"; c.lineWidth = 5; c.beginPath(); c.moveTo(380, 780); c.bezierCurveTo(420, 700, 440, 830, 475, 760); c.bezierCurveTo(500, 710, 510, 800, 580, 752); c.stroke();
    }),
    paint(512, 300, (c, w, h) => {
      c.strokeStyle = "#e5401b"; c.fillStyle = "#e5401b"; c.lineWidth = 14; c.strokeRect(18, 18, w - 36, h - 36); c.lineWidth = 4; c.strokeRect(36, 36, w - 72, h - 72);
      c.textAlign = "center";
      const [a, b] = STAMP_TEXT[live.lang === "hi" ? "hi" : "en"];
      fitText(c, a, w / 2, 134, w - 110, 72); fitText(c, b, w / 2, 222, w - 110, 72);
    }),
  ], []);
  useEffect(() => () => { paper.dispose(); mark.dispose(); }, [paper, mark]);
  useFrame(() => {
    const s = live.story;
    sheet.current!.visible = s.sheet > 0.01 && s.sheet < 1.99;
    // 0 to 1: arrives and drops halfway in. 1 to 2: goes all the way through after stamping.
    const arrive = Math.min(s.sheet, 1), leave = Math.max(0, s.sheet - 1);
    sheet.current!.position.set((1 - arrive) * 3.4, SLOT_Y + 0.48 + (1 - arrive) * 0.7 - leave * 1.35, SLOT_Z + (1 - arrive) * 0.7);
    sheet.current!.rotation.set(0, (1 - arrive) * -0.7, (1 - arrive) * -0.25);
    stamp.current!.visible = s.stamp > 0.01;
    stamp.current!.position.set(0.12 + (1 - s.stamp) * 1.2, SLOT_Y + 0.58 + (1 - s.stamp) * 0.9, SLOT_Z + 0.03 + (1 - s.stamp) * 1.2);
    ink.current!.opacity = s.mark;
  });
  return (
    <>
      <group ref={sheet}>
        <mesh castShadow><boxGeometry args={[0.98, 1.32, 0.008]} /><meshStandardMaterial color="#fffdf8" roughness={0.9} clippingPlanes={belowSlot} /></mesh>
        <mesh position-z={0.006}><planeGeometry args={[0.98, 1.32]} /><meshStandardMaterial map={paper} roughness={0.9} clippingPlanes={belowSlot} /></mesh>
        <mesh position={[0.12, 0.12, 0.011]} rotation-z={-0.16}><planeGeometry args={[0.66, 0.39]} /><meshStandardMaterial ref={ink} map={mark} clippingPlanes={belowSlot} transparent roughness={1} depthWrite={false} opacity={0} /></mesh>
      </group>
      <group ref={stamp} rotation={[Math.PI / 2 - 0.05, 0, 0.16]}>
        <RoundedBox args={[0.74, 0.12, 0.46]} radius={0.03} position-y={0.07} castShadow><meshStandardMaterial color="#007a4b" roughness={0.5} /></RoundedBox>
        <mesh position-y={0.3} castShadow><cylinderGeometry args={[0.07, 0.1, 0.38, 24]} /><meshPhysicalMaterial color="#ffb61e" roughness={0.25} clearcoat={1} /></mesh>
        <mesh position-y={0.52} castShadow><sphereGeometry args={[0.14, 28, 20]} /><meshPhysicalMaterial color="#ffb61e" roughness={0.25} clearcoat={1} /></mesh>
      </group>
    </>
  );
}

const PACKED: { data: PackData; x: number; z: number; r: number; s: number }[] = [
  { data: { kind: "bottle", name: "Kivanta Vitamin C", colour: "#FFB000", composition: null, pack: "Demo" }, x: -0.3, z: 0.08, r: 0.2, s: 0.5 },
  { data: { kind: "box", name: "Zelvora ORS", colour: "#FF7A1A", composition: null, pack: "Demo" }, x: 0.06, z: -0.12, r: -0.15, s: 0.56 },
  { data: { kind: "tube", name: "Kivanta Urea", colour: "#0BB5B5", composition: null, pack: "Demo" }, x: 0.36, z: 0.1, r: -0.3, s: 0.5 },
];

/** Kraft box. `lid` 0 is open, 1 is closed and taped. */
export function Parcel({ lid = () => 1, items = () => 0 }: { lid?: () => number; items?: () => number }) {
  const flaps = useRef<(Group | null)[]>([]), tape = useRef<Group>(null), goods = useRef<Group>(null);
  useFrame(() => {
    const l = lid(), n = items();
    const long = MathUtils.smoothstep(l, 0.3, 0.8), short = MathUtils.smoothstep(l, 0, 0.45);
    flaps.current[0]!.rotation.x = -MathUtils.lerp(-2.15, 0, long);
    flaps.current[1]!.rotation.x = MathUtils.lerp(-2.15, 0, long);
    flaps.current[2]!.rotation.z = MathUtils.lerp(-2.3, -0.02, short) * -1;
    flaps.current[3]!.rotation.z = MathUtils.lerp(-2.3, -0.02, short);
    const t = MathUtils.smoothstep(l, 0.82, 1);
    tape.current!.visible = t > 0.01;
    tape.current!.scale.x = Math.max(t, 0.001);
    if (goods.current) {
      goods.current.visible = n > 0.01 && l < 0.95;
      goods.current.children.forEach((g, i) => { const k = MathUtils.smoothstep(n, i * 0.25, i * 0.25 + 0.5); g.position.y = MathUtils.lerp(2.6, 0.06, k); g.visible = k > 0.01; });
    }
  });
  const w = 1.5, h = 0.66, d = 1.0, t = 0.025;
  const label = useMemo(() => paint(512, 340, (c, W, H) => { c.fillStyle = "#fff"; c.fillRect(0, 0, W, H); c.fillStyle = "#0a2a1f"; fitText(c, "Vaidora", 34, 84, 300, 62); c.fillStyle = "#93a7a0"; [[34, 130, 330], [34, 168, 260], [34, 206, 300]].forEach(([x, y, l]) => c.fillRect(x, y, l, 14)); c.fillStyle = "#0a2a1f"; for (let x = 34, i = 0; x < 470; i++) { const b = [6, 3, 9, 4, 5, 3, 8][i % 7]; c.fillRect(x, 250, b, 60); x += b + [4, 7, 3, 6, 4][i % 5]; } }), []);
  useEffect(() => () => label.dispose(), [label]);
  const kraft = <meshStandardMaterial {...KRAFT} side={DoubleSide} />;
  const ref = (i: number) => (g: Group | null) => { flaps.current[i] = g; };
  return (
    <group>
      <mesh position-y={t / 2} receiveShadow><boxGeometry args={[w, t, d]} />{kraft}</mesh>
      {[-1, 1].map((s) => <mesh key={`z${s}`} position={[0, h / 2, (s * d) / 2]} castShadow><boxGeometry args={[w, h, t]} />{kraft}</mesh>)}
      {[-1, 1].map((s) => <mesh key={`x${s}`} position={[(s * w) / 2, h / 2, 0]} castShadow><boxGeometry args={[t, h, d]} />{kraft}</mesh>)}
      <group ref={goods}>{PACKED.map((i) => <group key={i.data.name} position={[i.x, 2.6, i.z]} rotation-y={i.r} scale={i.s}><Pack data={i.data} /></group>)}</group>
      <group ref={ref(0)} position={[0, h, d / 2]}><mesh position={[0, 0.012, -d / 4]} castShadow><boxGeometry args={[w, 0.016, d / 2]} />{kraft}</mesh></group>
      <group ref={ref(1)} position={[0, h, -d / 2]}><mesh position={[0, 0.012, d / 4]} castShadow><boxGeometry args={[w, 0.016, d / 2]} />{kraft}</mesh></group>
      <group ref={ref(2)} position={[w / 2, h - 0.01, 0]}><mesh position={[-0.24, 0, 0]}><boxGeometry args={[0.48, 0.016, d - 0.04]} />{kraft}</mesh></group>
      <group ref={ref(3)} position={[-w / 2, h - 0.01, 0]}><mesh position={[0.24, 0, 0]}><boxGeometry args={[0.48, 0.016, d - 0.04]} />{kraft}</mesh></group>
      <group ref={tape}>
        <mesh position={[0, h + 0.023, 0]}><boxGeometry args={[w + 0.05, 0.006, 0.17]} /><meshStandardMaterial color="#007a4b" roughness={0.45} /></mesh>
        {[-1, 1].map((s) => <mesh key={s} position={[s * (w / 2 + 0.016), h - 0.1, 0]}><boxGeometry args={[0.006, 0.26, 0.17]} /><meshStandardMaterial color="#007a4b" roughness={0.45} /></mesh>)}
      </group>
      <mesh position={[0.3, 0.34, d / 2 + t / 2 + 0.002]}><planeGeometry args={[0.62, 0.41]} /><meshStandardMaterial map={label} roughness={0.8} /></mesh>
    </group>
  );
}

export function Basket() {
  const side = <meshStandardMaterial color="#00a562" roughness={0.5} side={DoubleSide} />;
  return (
    <group scale={[1, 1, 0.72]}>
      <mesh position-y={0.02}><cylinderGeometry args={[0.74, 0.74, 0.04, 48]} />{side}</mesh>
      <mesh position-y={0.34} castShadow><cylinderGeometry args={[0.95, 0.75, 0.66, 48, 1, true]} />{side}</mesh>
      {[0.2, 0.42].map((y) => <mesh key={y} position-y={y} rotation-x={Math.PI / 2}><torusGeometry args={[0.77 + y * 0.28, 0.018, 8, 64]} /><meshStandardMaterial color="#00c97a" roughness={0.6} /></mesh>)}
      <mesh position-y={0.67} rotation-x={Math.PI / 2} castShadow><torusGeometry args={[0.95, 0.045, 12, 64]} /><meshPhysicalMaterial color="#ffb61e" roughness={0.25} clearcoat={1} /></mesh>
      <mesh position={[0, 0.67, -0.35]} rotation-x={-0.5}><torusGeometry args={[0.93, 0.035, 12, 48, Math.PI]} /><meshPhysicalMaterial color="#ffb61e" roughness={0.25} clearcoat={1} /></mesh>
    </group>
  );
}

const CAPSULES: { at: [number, number, number]; r: [number, number]; s: number; a: string; b?: string }[] = [
  { at: [-2.35, 3.95, 0.7], r: [0.5, 0.6], s: 1.1, a: "#ff5a3d", b: "#ffffff" }, { at: [2.4, 4.55, 0.2], r: [-0.6, 0.3], s: 0.95, a: "#2f7bff", b: "#ffffff" }, { at: [-2.55, 1.5, 1.1], r: [0.9, -0.5], s: 0.85, a: "#ffb000", b: "#ff7a2f" },
  { at: [2.5, 2.5, 1], r: [0.35, 0.9], s: 1.05, a: "#ff6f9c", b: "#ffffff" }, { at: [-2.1, 5.15, -0.2], r: [1.1, 0.2], s: 0.9, a: "#ffffff" }, { at: [2.85, 1.55, 1.1], r: [1.25, 0.4], s: 0.95, a: "#0bb5b5" }, { at: [-2.75, 2.75, 0.1], r: [1.2, -0.3], s: 0.8, a: "#ff6f9c" },
];
/** Capsules and tablets drifting round the closed cabinet. They clear away as soon as the doors open. */
export function Floaters({ still }: { still: boolean }) {
  const group = useRef<Group>(null);
  // Drifting is decoration, so it gives way: it pauses while someone is typing, and stops for good on a
  // computer that can't draw it smoothly. Scrolling still moves everything.
  const drift = useRef({ time: 0, frames: 0, slow: 0, stopped: false });
  useEffect(() => {
    const resume = () => live.wake();
    window.addEventListener("focusout", resume);
    return () => window.removeEventListener("focusout", resume);
  }, []);
  useFrame((_, delta) => {
    const d = drift.current, idle = !still && !live.centred && !d.stopped && !document.activeElement?.matches("input, select, textarea");
    if (idle) {
      d.time += Math.min(delta, 0.05);
      d.frames++;
      // The first frames include set-up work, so they don't count against the computer.
      if (d.frames > 20 && delta < 1 && delta > 0.034) d.slow++;
      if (d.frames >= 80) { if (d.slow > 20) d.stopped = true; d.frames = 20; d.slow = 0; }
    }
    const s = live.story, g = group.current!, away = MathUtils.clamp(s.away, 0, 1);
    g.visible = away < 0.99;
    if (!g.visible) return;
    const t = still || live.centred ? 0 : d.time;
    g.children.forEach((c, i) => {
      const f = CAPSULES[i];
      c.position.set(f.at[0] * (1 + away * 1.4) + live.pointerX * 0.1 * (i % 3), f.at[1] + Math.sin(t * 0.9 + i * 1.7) * 0.11 + away * 0.6, f.at[2]);
      c.rotation.set(f.r[0] + Math.sin(t * 0.5 + i) * 0.18, f.r[1] + t * 0.12 * (i % 2 ? 1 : -1), f.r[1]);
      c.scale.setScalar(f.s * (1 - away));
    });
    if (idle) live.wake();
  });
  return (
    <group ref={group}>
      {CAPSULES.map((f, i) => (
        <group key={i}>
          {f.b ? (<>
            {[[f.a, 1], [f.b, -1]].map(([c, d]) => (
              <group key={d} scale={[1, Number(d), 1]}>
                <mesh position-y={0.12} castShadow><cylinderGeometry args={[0.15, 0.15, 0.24, 28, 1, true]} /><meshPhysicalMaterial color={String(c)} roughness={0.12} clearcoat={1} side={DoubleSide} /></mesh>
                <mesh position-y={0.24}><sphereGeometry args={[0.15, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshPhysicalMaterial color={String(c)} roughness={0.12} clearcoat={1} side={DoubleSide} /></mesh>
              </group>
            ))}
          </>) : (<>
            <mesh castShadow><cylinderGeometry args={[0.24, 0.24, 0.09, 40]} /><meshPhysicalMaterial color={f.a} roughness={0.3} clearcoat={0.7} /></mesh>
            <mesh rotation-x={Math.PI / 2}><torusGeometry args={[0.24, 0.045, 14, 48]} /><meshPhysicalMaterial color={f.a} roughness={0.3} clearcoat={0.7} /></mesh>
            <mesh position-y={0.047}><boxGeometry args={[0.36, 0.012, 0.025]} /><meshStandardMaterial color="#0a2a1f" transparent opacity={0.25} /></mesh>
          </>)}
        </group>
      ))}
    </group>
  );
}
