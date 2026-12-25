import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { MathUtils, Shape, type Group } from "three";
import { paint } from "./labels";
import { Parcel } from "./props";
import { live } from "./store";

const FROM = -3.7, TO = 3.55;
const Gloss = ({ color }: { color: string }) => <meshPhysicalMaterial color={color} roughness={0.32} clearcoat={0.5} />;
const Matt = ({ color }: { color: string }) => <meshStandardMaterial color={color} roughness={0.75} />;
type Spot = [number, number, number];

function Shop() {
  const sign = useMemo(() => paint(256, 256, (c, w, h) => { c.fillStyle = "#ffb61e"; c.fillRect(0, 0, w, h); c.lineCap = c.lineJoin = "round"; c.lineWidth = 40; c.strokeStyle = "#fff"; c.beginPath(); c.moveTo(186, 72); c.lineTo(138, 186); c.stroke(); c.strokeStyle = "#007a4b"; c.beginPath(); c.moveTo(70, 80); c.lineTo(118, 186); c.lineTo(138, 186); c.stroke(); }), []);
  useEffect(() => () => sign.dispose(), [sign]);
  return (
    <group>
      <RoundedBox args={[2.1, 1.7, 1.2]} radius={0.06} position-y={0.85} castShadow receiveShadow><Gloss color="#00a865" /></RoundedBox>
      <RoundedBox args={[2.3, 0.16, 1.36]} radius={0.06} position-y={1.74} castShadow><Gloss color="#007a4b" /></RoundedBox>
      <mesh position={[0, 1.98, 0.2]} rotation-x={Math.PI / 2} castShadow><cylinderGeometry args={[0.36, 0.36, 0.1, 40]} /><Gloss color="#007a4b" /></mesh>
      <mesh position={[0, 1.98, 0.256]}><circleGeometry args={[0.3, 40]} /><meshStandardMaterial map={sign} roughness={0.4} /></mesh>
      {/* Window full of stock */}
      <mesh position={[-0.38, 0.72, 0.605]}><planeGeometry args={[1.1, 0.8]} /><meshStandardMaterial color="#fff6da" emissive="#ffe9b0" emissiveIntensity={0.35} /></mesh>
      {["#ff5a3d", "#ffb000", "#2f7bff", "#ff6f9c"].map((col, i) => (
        <group key={col} position={[-0.77 + i * 0.26, 0.36, 0.66]}><mesh position-y={0.14}><cylinderGeometry args={[0.085, 0.085, 0.28, 20]} /><Gloss color={col} /></mesh><mesh position-y={0.32}><cylinderGeometry args={[0.055, 0.055, 0.09, 16]} /><Matt color="#ffffff" /></mesh></group>
      ))}
      <mesh position={[-0.38, 0.32, 0.68]} castShadow><boxGeometry args={[1.24, 0.07, 0.18]} /><Gloss color="#007a4b" /></mesh>
      <RoundedBox args={[0.46, 1, 0.06]} radius={0.025} position={[0.66, 0.5, 0.61]}><Gloss color="#ffffff" /></RoundedBox>
      <mesh position={[0.66, 0.62, 0.645]}><planeGeometry args={[0.32, 0.56]} /><Gloss color="#9fe3ff" /></mesh>
      {/* Striped awning */}
      <group position={[0, 1.36, 0.62]} rotation-x={0.5}>{Array.from({ length: 10 }, (_, i) => <mesh key={i} position={[-0.945 + i * 0.21, 0, 0.22]} castShadow><boxGeometry args={[0.21, 0.05, 0.52]} /><Matt color={i % 2 ? "#ffffff" : "#ff5a3d"} /></mesh>)}</group>
    </group>
  );
}

function House() {
  const roof = useMemo(() => { const s = new Shape(); s.moveTo(-1.08, 0); s.lineTo(0, 0.82); s.lineTo(1.08, 0); s.closePath(); return s; }, []);
  return (
    <group>
      <RoundedBox args={[1.8, 1.1, 1.15]} radius={0.04} position-y={0.55} castShadow receiveShadow><Gloss color="#fffaf0" /></RoundedBox>
      <mesh position={[0.52, 1.6, -0.1]} castShadow><boxGeometry args={[0.22, 0.6, 0.22]} /><Matt color="#ffb61e" /></mesh>
      <mesh position={[0, 1.08, -0.7]} castShadow><extrudeGeometry args={[roof, { depth: 1.4, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3 }]} /><Gloss color="#ff5a3d" /></mesh>
      <mesh position={[0, 1.42, 0.74]}><circleGeometry args={[0.15, 28]} /><meshStandardMaterial color="#ffe38a" emissive="#ffd449" emissiveIntensity={0.5} /></mesh>
      <RoundedBox args={[0.42, 0.78, 0.06]} radius={0.025} position={[0, 0.39, 0.59]}><Gloss color="#2f7bff" /></RoundedBox>
      <mesh position={[0.13, 0.4, 0.635]}><sphereGeometry args={[0.03, 14, 10]} /><Gloss color="#ffb61e" /></mesh>
      {[-0.58, 0.58].map((x) => <group key={x} position={[x, 0.6, 0.58]}><mesh><boxGeometry args={[0.4, 0.4, 0.05]} /><Matt color="#ffffff" /></mesh><mesh position-z={0.03}><planeGeometry args={[0.31, 0.31]} /><meshStandardMaterial color="#ffe38a" emissive="#ffd449" emissiveIntensity={0.5} /></mesh><mesh position={[0, -0.27, 0.07]}><boxGeometry args={[0.46, 0.1, 0.14]} /><Matt color="#ff6f9c" /></mesh></group>)}
      <mesh position={[0, 0.03, 0.78]} receiveShadow><boxGeometry args={[0.6, 0.06, 0.32]} /><Matt color="#e8dcc4" /></mesh>
    </group>
  );
}
/** Where a pickup order starts: the packing shelf at the back of the store. */
function PackingShelf() {
  return (
    <group>
      {[-1, 1].map((x) => <mesh key={x} position={[x * 0.85, 0.8, 0]} castShadow><boxGeometry args={[0.1, 1.6, 0.8]} /><Gloss color="#2f7bff" /></mesh>)}
      {[0.08, 0.82, 1.56].map((y) => <mesh key={y} position-y={y} castShadow><boxGeometry args={[1.8, 0.08, 0.84]} /><Gloss color="#ffffff" /></mesh>)}
      {([[-0.42, 0.12], [0.4, 0.12], [0, 0.86]] as const).map(([x, y]) => <group key={`${x}${y}`} position={[x, y, 0]} scale={0.46}><Parcel /></group>)}
    </group>
  );
}

function Tree({ at, s = 1, c = "#22c55e" }: { at: Spot; s?: number; c?: string }) {
  return (
    <group position={at} scale={s}>
      <mesh position-y={0.25} castShadow><cylinderGeometry args={[0.06, 0.09, 0.5, 12]} /><Matt color="#a5652f" /></mesh>
      <mesh position-y={0.82} castShadow><sphereGeometry args={[0.42, 28, 20]} /><Gloss color={c} /></mesh><mesh position={[0.2, 1.12, 0.05]} castShadow><sphereGeometry args={[0.28, 24, 18]} /><Gloss color={c} /></mesh>
    </group>
  );
}
const Cloud = ({ at, s = 1 }: { at: Spot; s?: number }) => <group position={at} scale={s}>{([[0, 0, 0.3], [0.32, -0.06, 0.22], [-0.32, -0.07, 0.2], [0.12, 0.15, 0.2]] as const).map(([x, y, r]) => <mesh key={`${x}`} position={[x, y, 0]}><sphereGeometry args={[r, 24, 18]} /><meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.45} roughness={1} /></mesh>)}</group>;

function Truck({ wheels }: { wheels: React.RefObject<(Group | null)[]> }) {
  return (
    <group>
      <RoundedBox args={[2, 0.14, 0.86]} radius={0.05} position={[0, 0.36, 0]} castShadow><Gloss color="#0a2a1f" /></RoundedBox>
      {/* Cab */}
      <RoundedBox args={[0.68, 0.86, 0.86]} radius={0.15} smoothness={5} position={[0.68, 0.82, 0]} castShadow><Gloss color="#ffb61e" /></RoundedBox>
      <mesh position={[0.72, 0.98, 0.436]}><planeGeometry args={[0.4, 0.34]} /><Gloss color="#bdeeff" /></mesh>
      <mesh position={[1.024, 0.98, 0]} rotation-y={Math.PI / 2}><planeGeometry args={[0.6, 0.34]} /><Gloss color="#bdeeff" /></mesh>
      <mesh position={[1.02, 0.56, 0.26]}><sphereGeometry args={[0.07, 18, 14]} /><meshStandardMaterial color="#fff" emissive="#fff3c4" emissiveIntensity={0.9} /></mesh>
      {/* Open bed, so the parcel is always in view */}
      <mesh position={[-0.36, 0.52, 0.41]} castShadow><boxGeometry args={[1.28, 0.2, 0.05]} /><Gloss color="#00a865" /></mesh><mesh position={[-0.36, 0.52, -0.41]}><boxGeometry args={[1.28, 0.2, 0.05]} /><Gloss color="#00a865" /></mesh><mesh position={[-0.98, 0.52, 0]}><boxGeometry args={[0.05, 0.2, 0.84]} /><Gloss color="#00a865" /></mesh>
      <group position={[-0.34, 0.44, 0]} scale={[0.72, 0.86, 0.72]}><Parcel /></group>
      {([[-0.58, 0.38], [0.62, 0.38], [-0.58, -0.38], [0.62, -0.38]] as const).map(([x, z], i) => (
        <group key={i} ref={(g) => { wheels.current[i] = g; }} position={[x, 0.24, z]}><mesh rotation-x={Math.PI / 2} castShadow><cylinderGeometry args={[0.24, 0.24, 0.17, 32]} /><Matt color="#1f2a30" /></mesh><mesh rotation-x={Math.PI / 2}><cylinderGeometry args={[0.12, 0.12, 0.19, 6]} /><Matt color="#ffffff" /></mesh></group>
      ))}
    </group>
  );
}

function Signpost({ x, state, n }: { x: number; state: "done" | "now" | "next"; n: number }) {
  const face = useMemo(() => paint(192, 192, (c, w) => {
    c.fillStyle = state === "done" ? "#00a865" : state === "now" ? "#ffb61e" : "#ffffff"; c.fillRect(0, 0, w, w);
    if (state === "next") { c.fillStyle = "#6b8f7e"; c.font = "700 104px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(String(n), 96, 104); }
    else { c.strokeStyle = state === "done" ? "#ffffff" : "#0a2a1f"; c.lineWidth = 24; c.lineCap = c.lineJoin = "round"; c.beginPath(); c.moveTo(50, 100); c.lineTo(84, 134); c.lineTo(142, 64); c.stroke(); }
  }), [state, n]);
  useEffect(() => () => face.dispose(), [face]);
  const s = state === "now" ? 1.25 : 1;
  return (
    <group position={[x, 0, -0.72]}>
      <mesh position-y={0.5} castShadow><cylinderGeometry args={[0.035, 0.035, 1, 12]} /><Matt color="#ffffff" /></mesh>
      <group position-y={1.12} scale={s}><mesh rotation-x={Math.PI / 2} castShadow><cylinderGeometry args={[0.25, 0.25, 0.09, 36]} /><Gloss color={state === "done" ? "#007a4b" : state === "now" ? "#e59a00" : "#d3ebdd"} /></mesh><mesh position-z={0.047}><circleGeometry args={[0.21, 36]} /><meshStandardMaterial map={face} roughness={0.5} /></mesh></group>
    </group>
  );
}

/** A little street: the truck drives from the store to the door, stopping at the order's current step. */
export function TrackScene({ step, total, pickup = false }: { step: number; total: number; pickup?: boolean }) {
  const truck = useRef<Group>(null), wheels = useRef<(Group | null)[]>([]);
  const stop = (i: number) => MathUtils.lerp(FROM, TO, total > 1 ? i / (total - 1) : 0);
  const goal = stop(step);
  const at = useRef(FROM - 0.5);
  useFrame((_, delta) => {
    const dt = Math.min(delta, 1 / 24), before = at.current;
    at.current = MathUtils.damp(before, goal, 1.7, dt);
    if (Math.abs(at.current - goal) < 0.002) at.current = goal; else live.wake();
    live.truckX = at.current;
    const moved = at.current - before;
    truck.current!.position.set(at.current, 0.03 + Math.abs(Math.sin(at.current * 9)) * Math.min(0.03, moved * 0.6), 0.36);
    for (const w of wheels.current) w?.rotateZ(-moved / 0.24);
  });
  return (
    <group>
      <mesh position={[0, -0.5, 0]} receiveShadow><boxGeometry args={[60, 1, 9]} /><Matt color="#7ee08a" /></mesh>
      <mesh position={[0, 0.006, 0.36]} rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[60, 1.34]} /><Matt color="#5c6f7a" /></mesh>
      {[-0.35, 1.07].map((z) => <mesh key={z} position={[0, 0.03, z]} receiveShadow><boxGeometry args={[60, 0.08, 0.1]} /><Matt color="#f6fbf8" /></mesh>)}
      {Array.from({ length: 27 }, (_, i) => <mesh key={i} position={[-10.4 + i * 0.8, 0.012, 0.36]} rotation-x={-Math.PI / 2}><planeGeometry args={[0.4, 0.06]} /><Matt color="#ffffff" /></mesh>)}
      <group position={[-5, 0, -1.35]} rotation-y={0.12}>{pickup ? <PackingShelf /> : <Shop />}</group>
      <group position={[5, 0, -1.35]} rotation-y={-0.14}>{pickup ? <Shop /> : <House />}</group>
      {Array.from({ length: total }, (_, i) => <Signpost key={i} n={i + 1} x={stop(i)} state={i < step ? "done" : i === step ? "now" : "next"} />)}
      <group ref={truck}><Truck wheels={wheels} /></group>
      <Tree at={[-2.9, 0, -2.3]} /><Tree at={[-1.1, 0, -2.7]} s={0.8} c="#16a34a" /><Tree at={[0.7, 0, -2.2]} s={1.05} /><Tree at={[2.6, 0, -2.6]} s={0.85} c="#16a34a" /><Tree at={[6.75, 0, -1.7]} s={0.95} /><Tree at={[-6.75, 0, -1.6]} s={0.9} c="#16a34a" />
      {([[-2, "#ff6f9c"], [-0.2, "#ffb61e"], [1.75, "#ff5a3d"], [3.35, "#ff6f9c"]] as const).map(([x, col]) => <group key={x} position={[x, 0, -1.5]}><mesh position-y={0.1} scale={[1.5, 0.8, 1]} castShadow><sphereGeometry args={[0.2, 22, 16]} /><Gloss color="#16a34a" /></mesh>{[-0.14, 0.02, 0.17].map((d) => <mesh key={d} position={[d, 0.22 + (d ? 0 : 0.04), 0.1]}><sphereGeometry args={[0.055, 14, 12]} /><Gloss color={col} /></mesh>)}</group>)}
      <Cloud at={[-2.2, 1.35, -4.2]} s={0.9} /><Cloud at={[2.1, 1.5, -4.2]} s={1.1} /><Cloud at={[3.1, 2.5, -4.2]} s={0.7} /><Cloud at={[-0.4, 2.4, -4.2]} s={0.7} />
    </group>
  );
}
