import { RoundedBox } from "@react-three/drei";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Color, MathUtils, Object3D, type Group, type InstancedMesh } from "three";
import { fitText, paint } from "./labels";
import { AMBER, bottleGeometry, bottleLabelGeometry, capGeometry, Pack } from "./packs";
import { CAB, drawerSpot } from "./layout";
import { DRAWERS, type PackData } from "./store";

const WOOD = { color: "#00b06a", roughness: 0.24, metalness: 0, clearcoat: 0.9, clearcoatRoughness: 0.12, envMapIntensity: 0.9 } as const;
const TRIM = { ...WOOD, color: "#007a4b" } as const;
export const FRONTS = ["#ffb000", "#ff7a2f", "#ff6f9c", "#ff5a3d", "#2f7bff", "#0bb5b5"];
const INNER = "#fff8e6";
const { W, D, BASE, DRAWER_H, MID, TOP } = CAB;
export const SLOT_Y = MID + 0.09, SLOT_Z = D / 2 + 0.23;

const p = (kind: PackData["kind"], name: string, colour: string, pack = "Demo pack"): PackData => ({ kind, name, colour, composition: null, pack });
type Item = { data: PackData; at: [number, number, number]; rot?: number; lie?: boolean; scale?: number };
/** What each drawer holds. Invented labels only. */
const CONTENTS: Item[][] = [
  [{ data: p("strip", "Zelvora Paracetamol", "#0084D6"), at: [-0.26, 0, 0.06], lie: true, rot: 0.15 }, { data: p("bottle", "Kivanta Antacid", "#00A562"), at: [0.3, 0, -0.12], rot: -0.2 }, { data: p("box", "Zelvora ORS", "#FF7A1A"), at: [-0.1, 0, -0.3], rot: 0.1 }],
  [{ data: p("bottle", "Kivanta Vitamin C", "#FFB000"), at: [-0.32, 0, -0.1], rot: 0.15 }, { data: p("bottle", "Tulwick Multivitamin", "#4CAF2E"), at: [0.04, 0, -0.24], rot: -0.1 }, { data: p("bottle", "Praxeta Omega 3", "#1166D8"), at: [0.36, 0, 0.02], rot: -0.25 }],
  [{ data: { ...p("bottle", "Ombrixa Lotion", "#4DB8E8"), form: "lotion" }, at: [-0.3, 0, -0.16], rot: 0.2 }, { data: p("tube", "Ombrixa Cream", "#FF7FA3"), at: [0.06, 0, 0], rot: -0.1 }, { data: p("box", "Tulwick Wipes", "#2FA9D9"), at: [0.32, 0, -0.24], rot: -0.2 }],
  [{ data: p("tube", "Ombrixa Sunscreen", "#FFA91F"), at: [-0.32, 0, -0.04], rot: 0.2 }, { data: p("tube", "Kivanta Urea", "#009E8E"), at: [0.02, 0, -0.2], rot: 0 }, { data: { ...p("bottle", "Ombrixa Cleanser", "#12B39A"), form: "cleanser" }, at: [0.34, 0, -0.06], rot: -0.2 }],
  [{ data: p("device", "Praxeta Meter", "#F04E2C"), at: [-0.24, 0, -0.1], rot: 0.22 }, { data: p("device", "Praxeta Thermometer", "#00A562"), at: [0.22, 0, -0.16], rot: -0.18 }],
  [{ data: p("box", "Tulwick Bandages", "#FF9A3D"), at: [-0.28, 0, -0.2], rot: 0.18 }, { data: p("tube", "Marunex Povidone", "#D93A12"), at: [0.06, 0, 0.04], rot: 0 }, { data: p("bottle", "Zelvora Antiseptic", "#D97A00"), at: [0.35, 0, -0.18], rot: -0.2 }],
];

function Knob({ position }: { position: [number, number, number] }) {
  return <mesh position={position} castShadow><sphereGeometry args={[0.062, 24, 18]} /><meshPhysicalMaterial color="#ffffff" roughness={0.15} clearcoat={1} /></mesh>;
}

export function Drawer({ index, label, onOpen }: { index: number; label: string; onOpen: (slug: string) => void }) {
  const group = useRef<Group>(null), inside = useRef<Group>(null);
  const { x, y } = drawerSpot(index);
  const map = useMemo(() => paint(512, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = "#ffffff"; c.beginPath(); c.roundRect(0, 0, w, h, 60); c.fill(); c.fillStyle = "#0a2a1f"; c.textAlign = "center"; c.textBaseline = "middle"; fitText(c, label, w / 2, h / 2 + 4, w * 0.86, 62); }), [label]);
  useEffect(() => () => map.dispose(), [map]);
  // Contents (and their printed labels) are only made when the drawer first opens.
  const [filled, setFilled] = useState(false);
  useFrame(() => {
    const open = now.drawer[index];
    if (!filled && open > 0.001) setFilled(true);
    group.current!.position.z = open * 0.86;
    inside.current!.visible = open > 0.02;
  });
  const h = DRAWER_H - 0.05, w = 1.03;
  const click = (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); if (e.delta < 6) onOpen(DRAWERS[index]); };
  return (
    <group position={[x, y, 0]}>
      <group ref={group} onClick={click} onPointerOver={() => { document.body.style.cursor = "pointer"; }} onPointerOut={() => { document.body.style.cursor = ""; }}>
        <RoundedBox args={[w, h, 0.1]} radius={0.05} smoothness={5} position-z={D / 2 + 0.01} castShadow><meshPhysicalMaterial color={FRONTS[index]} roughness={0.25} clearcoat={0.9} clearcoatRoughness={0.1} /></RoundedBox>
        <mesh position={[0, 0.11, D / 2 + 0.0615]}><planeGeometry args={[0.8, 0.2]} /><meshStandardMaterial map={map} transparent roughness={0.6} /></mesh>
        <Knob position={[0, -0.13, D / 2 + 0.1]} />
        <group ref={inside}>
          <mesh position={[0, -h / 2 + 0.02, 0.04]} receiveShadow><boxGeometry args={[w - 0.06, 0.03, D - 0.1]} /><meshStandardMaterial color={INNER} roughness={0.8} /></mesh>
          {[-1, 1].map((s) => <mesh key={s} position={[(s * (w - 0.06)) / 2, -0.1, 0.04]}><boxGeometry args={[0.03, h - 0.22, D - 0.1]} /><meshStandardMaterial color="#f3ead2" roughness={0.8} /></mesh>)}
          <mesh position={[0, -0.04, -D / 2 + 0.09]}><boxGeometry args={[w - 0.06, h - 0.1, 0.03]} /><meshStandardMaterial color="#f3ead2" roughness={0.8} /></mesh>
          {filled && CONTENTS[index].map((it) => (
            <group key={it.data.name} position={[it.at[0], -h / 2 + 0.04 + (it.lie ? 0.12 : 0), it.at[2] + 0.12]} rotation={[it.lie ? -1.15 : -0.12, it.rot ?? 0, 0]} scale={it.lie ? 0.4 : 0.36}><Pack data={it.data} /></group>
          ))}
        </group>
      </group>
    </group>
  );
}

/** Shelf stock is instanced: three draw calls for every bottle, two for every carton. */
function ShelfStock({ rows }: { rows: number[] }) {
  const glass = useRef<InstancedMesh>(null), caps = useRef<InstancedMesh>(null), labels = useRef<InstancedMesh>(null), boxes = useRef<InstancedMesh>(null);
  const { bottles, cartons } = useMemo(() => {
    const rand = MathUtils.seededRandom;
    rand(7);
    const colours = ["#ffffff", "#ffb000", "#00a562", "#2f7bff", "#ff6f9c", "#ff5a3d", "#ffffff", "#0bb5b5"];
    const glassColours = ["#a34205", "#a34205", "#ffffff", "#a34205", "#0a9d8f", "#ffffff"];
    const bottles: { x: number; y: number; z: number; s: number; c: string; g: string }[] = [], cartons: typeof bottles = [];
    rows.forEach((y, r) => {
      for (let i = 0; i < 9; i++) {
        const x = -1.36 + i * 0.34;
        const carton = (i + r * 2) % 4 === 3;
        (carton ? cartons : bottles).push({ x, y, z: -0.08 + rand() * 0.1, s: (carton ? 0.42 : 0.31) + rand() * 0.07, c: colours[Math.floor(rand() * colours.length)], g: glassColours[Math.floor(rand() * glassColours.length)] });
      }
    });
    return { bottles, cartons };
  }, [rows]);
  // One print, tinted per item, is enough detail at shelf distance.
  const print = useMemo(() => paint(512, 256, (c, w, h) => {
    c.fillStyle = "#fff"; c.fillRect(0, 0, w, h);
    c.fillStyle = "rgba(10,34,28,.62)"; c.fillRect(w * 0.4, h * 0.2, w * 0.2, h * 0.1); 
    c.fillStyle = "rgba(10,34,28,.28)"; c.fillRect(w * 0.4, h * 0.38, w * 0.15, h * 0.05); c.fillRect(w * 0.4, h * 0.48, w * 0.18, h * 0.05);
    c.fillStyle = "rgba(10,34,28,.5)"; c.fillRect(0, h * 0.78, w, h * 0.05);
  }), []);
  useEffect(() => () => print.dispose(), [print]);
  useLayoutEffect(() => {
    const o = new Object3D(), c = new Color();
    bottles.forEach((b, i) => {
      o.position.set(b.x, b.y, b.z); o.scale.setScalar(b.s); o.updateMatrix();
      glass.current!.setMatrixAt(i, o.matrix); caps.current!.setMatrixAt(i, o.matrix); glass.current!.setColorAt(i, c.set(b.g)); caps.current!.setColorAt(i, c.set(b.g === "#ffffff" ? b.c === "#ffffff" ? "#ff5a3d" : b.c : "#ffffff"));
      o.position.y += 0.57 * b.s; o.updateMatrix();
      labels.current!.setMatrixAt(i, o.matrix); labels.current!.setColorAt(i, c.set(b.c));
    });
    cartons.forEach((b, i) => { o.position.set(b.x, b.y + b.s * 0.75, b.z); o.scale.set(b.s * 0.62, b.s * 1.5, b.s * 0.7); o.updateMatrix(); boxes.current!.setMatrixAt(i, o.matrix); boxes.current!.setColorAt(i, c.set(b.c)); });
    for (const m of [glass, caps, labels, boxes]) { m.current!.instanceMatrix.needsUpdate = true; if (m.current!.instanceColor) m.current!.instanceColor.needsUpdate = true; m.current!.computeBoundingSphere(); }
  }, [bottles, cartons]);
  return (
    <>
      <instancedMesh ref={glass} args={[bottleGeometry, undefined, bottles.length]} castShadow><meshPhysicalMaterial {...AMBER} color="#ffffff" /></instancedMesh>
      <instancedMesh ref={caps} args={[capGeometry, undefined, bottles.length]}><meshStandardMaterial roughness={0.35} /></instancedMesh>
      <instancedMesh ref={labels} args={[bottleLabelGeometry, undefined, bottles.length]}><meshStandardMaterial map={print} roughness={0.6} /></instancedMesh>
      <instancedMesh ref={boxes} args={[undefined, undefined, cartons.length]} castShadow><boxGeometry /><meshStandardMaterial map={print} roughness={0.6} /></instancedMesh>
    </>
  );
}

function Door({ side }: { side: -1 | 1 }) {
  const hinge = useRef<Group>(null);
  useFrame(() => { hinge.current!.rotation.y = side * now.doors * 1.95; });
  const w = W / 2 - 0.05, h = TOP - MID - 0.36, cx = (-side * w) / 2;
  const bar = 0.085;
  return (
    <group ref={hinge} position={[side * (W / 2 - 0.05), MID + 0.21 + h / 2, D / 2 + 0.01]}>
      {[-1, 1].map((s) => <mesh key={`v${s}`} position={[cx + (s * (w - bar)) / 2, 0, 0]} castShadow><boxGeometry args={[bar, h, 0.06]} /><meshPhysicalMaterial {...WOOD} /></mesh>)}
      {[-1, 0.18, 1].map((s) => <mesh key={`h${s}`} position={[cx, (s * (h - bar)) / 2, 0]} castShadow><boxGeometry args={[w - bar, s === 0.18 ? 0.04 : bar, 0.055]} /><meshPhysicalMaterial {...WOOD} /></mesh>)}
      <mesh position={[cx, 0, 0]}><planeGeometry args={[w - bar, h - bar]} /><meshPhysicalMaterial color="#dfeeea" transparent opacity={0.16} roughness={0.04} envMapIntensity={2.2} clearcoat={1} depthWrite={false} side={2} /></mesh>
      <Knob position={[-side * (w - 0.05), -0.12, 0.07]} />
    </group>
  );
}

/** Damped copies of the story values, updated once per frame before anything reads them. */
export const now = { doors: 0, drawer: [0, 0, 0, 0, 0, 0] };

export function Cabinet({ labels, onOpen }: { labels: string[]; onOpen: (slug: string) => void }) {
  const shelves = useMemo(() => [MID + 0.24, MID + 1.08, MID + 1.86], []);
  const wood = <meshPhysicalMaterial {...WOOD} />, trim = <meshPhysicalMaterial {...TRIM} />;
  const sign = useMemo(() => paint(512, 512, (c, w, h) => { c.fillStyle = "#ffb61e"; c.fillRect(0, 0, w, h); c.lineCap = "round"; c.lineJoin = "round"; c.lineWidth = 82; c.strokeStyle = "#ffffff"; c.beginPath(); c.moveTo(376, 142); c.lineTo(276, 372); c.stroke(); c.strokeStyle = "#007a4b"; c.beginPath(); c.moveTo(138, 158); c.lineTo(236, 372); c.lineTo(276, 372); c.stroke(); }), []);
  useEffect(() => () => sign.dispose(), [sign]);
  const upper = TOP - MID;
  return (
    <group>
      <RoundedBox args={[W + 0.2, BASE, D + 0.16]} radius={0.06} smoothness={5} position={[0, BASE / 2, 0]} castShadow receiveShadow>{trim}</RoundedBox>
      <RoundedBox args={[W + 0.34, 0.22, D + 0.28]} radius={0.1} smoothness={6} position={[0, TOP + 0.05, 0]} castShadow>{trim}</RoundedBox>
      {/* An arched crown with the store's mark, like an old chemist's sign. */}
      <mesh position={[0, TOP + 0.12, -0.1]} rotation-x={Math.PI / 2} castShadow><cylinderGeometry args={[0.82, 0.82, 0.3, 64, 1, false, Math.PI / 2, Math.PI]} />{wood}</mesh>
      <mesh position={[0, TOP + 0.5, 0.075]} rotation-x={Math.PI / 2} castShadow><cylinderGeometry args={[0.32, 0.32, 0.07, 48]} /><meshPhysicalMaterial color="#ffb61e" roughness={0.25} clearcoat={1} /></mesh>
      <mesh position={[0, TOP + 0.5, 0.112]}><circleGeometry args={[0.29, 48]} /><meshStandardMaterial map={sign} roughness={0.4} /></mesh>
      <RoundedBox args={[W + 0.1, 0.09, D + 0.1]} radius={0.02} position={[0, TOP - 0.1, 0]}>{trim}</RoundedBox>
      {[-1, 1].map((s) => <mesh key={s} position={[s * (W / 2), TOP / 2, 0]} castShadow><boxGeometry args={[0.09, TOP - BASE, D]} />{wood}</mesh>)}
      <mesh position={[0, TOP / 2, -D / 2]}><boxGeometry args={[W, TOP - BASE, 0.05]} />{wood}</mesh>
      <mesh position={[0, MID + upper / 2, -D / 2 + 0.03]} receiveShadow><planeGeometry args={[W - 0.09, upper]} /><meshStandardMaterial color={INNER} roughness={0.9} emissive="#ffe9b8" emissiveIntensity={0.34} /></mesh>
      {shelves.map((y, i) => <mesh key={y} position={[0, y - 0.03, i ? -0.06 : 0]} receiveShadow castShadow><boxGeometry args={[W - 0.09, 0.05, i ? D - 0.18 : D - 0.04]} /><meshStandardMaterial color={i ? "#ffffff" : "#007a4b"} roughness={0.6} /></mesh>)}
      <ShelfStock rows={shelves} />
      {/* The rail between shelves and drawers carries the prescription slot. */}
      <RoundedBox args={[W + 0.04, 0.2, D + 0.06]} radius={0.02} position={[0, SLOT_Y, 0]} castShadow>{trim}</RoundedBox>
      <RoundedBox args={[1.3, 0.17, 0.36]} radius={0.04} position={[0, SLOT_Y, D / 2 + 0.17]} castShadow>{trim}</RoundedBox>
      <mesh position={[0, SLOT_Y + 0.0855, SLOT_Z]} rotation-x={-Math.PI / 2}><planeGeometry args={[1.08, 0.05]} /><meshBasicMaterial color="#04110e" /></mesh>
      <mesh position={[0, BASE + DRAWER_H + 0.05, 0]}><boxGeometry args={[W - 0.05, DRAWER_H * 2 + 0.08, D - 0.12]} /><meshStandardMaterial color="#005c39" roughness={0.9} /></mesh>
      <Door side={-1} /><Door side={1} />
      {labels.map((l, i) => <Drawer key={i} index={i} label={l} onOpen={onOpen} />)}
    </group>
  );
}

export function dampCabinet(dt: number, doors: number, open: number[]) {
  let moving = false;
  const step = (from: number, to: number) => { const v = MathUtils.damp(from, to, 6, dt); if (Math.abs(v - to) > 0.0008) { moving = true; return v; } return to; };
  now.doors = step(now.doors, doors);
  now.drawer = now.drawer.map((d, i) => step(d, open[i]));
  return moving;
}
