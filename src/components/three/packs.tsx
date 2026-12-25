import { RoundedBox } from "@react-three/drei";
import { useEffect, useMemo } from "react";
import { Color, CylinderGeometry, DoubleSide, LatheGeometry, Vector2, type Texture } from "three";
import { packLabel, paint } from "./labels";
import type { PackData } from "./store";

export const AMBER = { color: "#a34205", roughness: 0.12, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.15 };
/** Lotions, washes and drops come in white plastic, not amber glass. */
const PLASTIC = new Set(["lotion", "wash", "cleanser", "gel", "drops"]);
const profile = (pts: [number, number][]) => pts.map(([x, y]) => new Vector2(x, y));
/** One shared shape for every bottle, on the shelves and in the hand. */
export const bottleGeometry = new LatheGeometry(profile([[0, 0], [0.4, 0], [0.46, 0.03], [0.48, 0.09], [0.48, 1.02], [0.46, 1.12], [0.38, 1.24], [0.27, 1.32], [0.24, 1.37], [0.24, 1.5], [0, 1.5]]), 40);
export const capGeometry = new LatheGeometry(profile([[0, 1.42], [0.3, 1.42], [0.31, 1.45], [0.31, 1.7], [0.29, 1.74], [0, 1.74]]), 32);
export const bottleLabelGeometry = new CylinderGeometry(0.486, 0.486, 0.74, 40, 1, true, Math.PI);

function useTexture(make: () => Texture, deps: unknown[]) {
  // eslint-disable-next-line react-hooks/exhaustive-deps, react-hooks/use-memo
  const t = useMemo(make, deps);
  useEffect(() => () => t.dispose(), [t]);
  return t;
}
const tintPill = (hex: string) => `#${new Color(hex).lerp(new Color("#ffffff"), 0.42).getHexString()}`;
const key = (p: PackData) => [p.kind, p.name, p.composition, p.pack, p.colour];

export function Bottle({ data }: { data: PackData }) {
  const map = useTexture(() => packLabel(data, 1536, 420, 0.42), key(data));
  const plastic = PLASTIC.has(data.form ?? "");
  return (
    <group>
      <mesh geometry={bottleGeometry} castShadow>{plastic ? <meshPhysicalMaterial color="#ffffff" roughness={0.28} clearcoat={0.6} /> : <meshPhysicalMaterial {...AMBER} />}</mesh>
      <mesh geometry={capGeometry} castShadow><meshPhysicalMaterial color={plastic ? data.colour : "#ffffff"} roughness={0.35} clearcoat={0.4} /></mesh>
      <mesh name="label" geometry={bottleLabelGeometry} position-y={0.57}><meshStandardMaterial map={map} roughness={0.55} /></mesh>
    </group>
  );
}
export function Box({ data }: { data: PackData }) {
  const map = useTexture(() => packLabel(data, 768, 960), key(data));
  return (
    <group position-y={0.7}>
      <RoundedBox args={[1.12, 1.4, 0.5]} radius={0.05} smoothness={4} castShadow name="label"><meshPhysicalMaterial color={data.colour} roughness={0.4} clearcoat={0.35} /></RoundedBox>
      <mesh name="label" position-z={0.2515}><planeGeometry args={[1.02, 1.3]} /><meshStandardMaterial map={map} roughness={0.55} /></mesh>
      <mesh position-z={-0.2515} rotation-y={Math.PI}><planeGeometry args={[1.02, 1.3]} /><meshStandardMaterial map={map} roughness={0.55} /></mesh>
    </group>
  );
}
/** A cylinder pressed flat towards one end, like a real crimped tube. */
const tubeGeometry = (() => {
  const g = new CylinderGeometry(0.34, 0.34, 1.35, 48, 24, true, Math.PI);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = (p.getY(i) + 0.675) / 1.35, e = t * t * (3 - 2 * t);
    p.setX(i, p.getX(i) * (1 + 0.42 * e));
    p.setZ(i, p.getZ(i) * (1 - 0.97 * e));
  }
  g.computeVertexNormals();
  return g;
})();
export function Tube({ data }: { data: PackData }) {
  const map = useTexture(() => packLabel(data, 1536, 900, 0.44), key(data));
  return (
    <group>
      <mesh position-y={0.16} castShadow><cylinderGeometry args={[0.27, 0.3, 0.32, 40]} /><meshStandardMaterial color="#ffffff" roughness={0.35} /></mesh>
      <mesh name="label" geometry={tubeGeometry} position-y={0.99} castShadow><meshPhysicalMaterial map={map} roughness={0.38} clearcoat={0.4} side={DoubleSide} /></mesh>
      <mesh name="label" position-y={1.7} castShadow><boxGeometry args={[0.98, 0.11, 0.035]} /><meshStandardMaterial color={data.colour} roughness={0.5} /></mesh>
    </group>
  );
}
export function Strip({ data }: { data: PackData }) {
  const map = useTexture(() => packLabel(data, 1280, 400), key(data));
  const spots = [-0.6, -0.3, 0, 0.3, 0.6].flatMap((x) => [0.36, -0.36].map((y) => [x, y] as const));
  return (
    <group position-y={0.62}>
      <RoundedBox args={[1.7, 1.2, 0.035]} radius={0.016} smoothness={2} castShadow><meshStandardMaterial color="#e6eef0" metalness={0.55} roughness={0.28} /></RoundedBox>
      <mesh name="label" position-z={0.0215}><planeGeometry args={[1.68, 0.36]} /><meshStandardMaterial map={map} roughness={0.5} /></mesh>
      {spots.map(([x, y]) => (
        <mesh name="pill" key={`${x}${y}`} position={[x, y, 0.016]} rotation-x={Math.PI / 2} scale={[1, 0.62, 1]} castShadow>
          <sphereGeometry args={[0.112, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshPhysicalMaterial color={data.name ? tintPill(data.colour) : "#ffffff"} roughness={0.15} clearcoat={1} />
        </mesh>
      ))}
    </group>
  );
}
export function Device({ data }: { data: PackData }) {
  const screen = useTexture(() => paint(512, 320, (c, w, h) => {
    c.fillStyle = "#06352a"; c.fillRect(0, 0, w, h);
    c.strokeStyle = "#5df2b0"; c.lineWidth = 7; c.lineJoin = "round"; c.beginPath();
    [[50, 190], [150, 190], [185, 110], [235, 250], [275, 170], [320, 190], [462, 190]].forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.stroke();
    c.fillStyle = "#5df2b0"; c.font = `500 34px ${getComputedStyle(document.documentElement).getPropertyValue("--font-bricolage")}`; c.fillText("Ready", 50, 70);
  }), []);
  const label = useTexture(() => packLabel(data, 768, 420), key(data));
  return (
    <group position-y={0.78}>
      <RoundedBox args={[1.02, 1.56, 0.3]} radius={0.13} smoothness={5} castShadow><meshPhysicalMaterial color="#f4f7f5" roughness={0.35} clearcoat={0.5} /></RoundedBox>
      <mesh position={[0, 0.36, 0.152]}><planeGeometry args={[0.78, 0.49]} /><meshStandardMaterial map={screen} roughness={0.25} /></mesh>
      <mesh name="label" position={[0, -0.12, 0.15]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.13, 0.14, 0.05, 32]} /><meshStandardMaterial color={data.colour} roughness={0.4} /></mesh>
      <mesh name="label" position={[0, -0.5, 0.152]}><planeGeometry args={[0.72, 0.36]} /><meshStandardMaterial map={label} roughness={0.5} /></mesh>
    </group>
  );
}
export function Pack({ data }: { data: PackData }) {
  switch (data.kind) {
    case "bottle": return <Bottle data={data} />;
    case "box": return <Box data={data} />;
    case "tube": return <Tube data={data} />;
    case "strip": return <Strip data={data} />;
    case "device": return <Device data={data} />;
  }
}
