"use client";

import { Environment, Lightformer } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { gsap } from "gsap";
import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { MathUtils, NeutralToneMapping, PerspectiveCamera, Vector3, type Group } from "three";
import { Cabinet, dampCabinet } from "./cabinet";
import { paint } from "./labels";
import { drawerView } from "./layout";
import { AMBER, Pack } from "./packs";
import { Basket, Floaters, Parcel, PrescriptionScene } from "./props";
import { TrackScene } from "./street";
import { DRAWERS, live, type PackData, type SceneData } from "./store";

type Props = { data: SceneData; active: boolean; low: boolean; labels: string[]; onOpen: (slug: string) => void; onReady: () => void };

export default function StageCanvas({ active, low, onReady, ...rest }: Props) {
  const [warm, setWarm] = useState(false);
  // Simpler glass on phones: the second reflective layer doubles the shader's work.
  if (low) AMBER.clearcoat = 0;
  return (
    <Canvas frameloop={active && warm ? "demand" : "never"} dpr={low ? 1 : [1, 1.5]} shadows={low ? false : "percentage"}
      camera={{ fov: 32, near: 0.1, far: 60 }} gl={{ antialias: true, alpha: true, powerPreference: low ? "low-power" : "default", toneMapping: NeutralToneMapping, toneMappingExposure: 1.2 }}
      onCreated={({ gl }) => { gl.localClippingEnabled = true; }} style={{ touchAction: "pan-y" }} aria-hidden="true" tabIndex={-1}>
      <Warm onDone={() => setWarm(true)} />
      <Wake active={active && warm} data={rest.data} />
      <Lights low={low} />
      <World {...rest} low={low} />
      <Ready onReady={onReady} />
    </Canvas>
  );
}

/** Lets the driver build shaders in the background, so the first frame doesn't freeze the page. */
function Warm({ onDone }: { onDone: () => void }) {
  const { gl, scene, camera } = useThree();
  const done = useEffectEvent(onDone);
  useEffect(() => {
    let live = true;
    const finish = () => { if (live) { live = false; done(); } };
    const timer = setTimeout(finish, 4000);
    gl.compileAsync(scene, camera).then(finish, finish);
    return () => { live = false; clearTimeout(timer); };
  }, [gl, scene, camera]);
  return null;
}
function Wake({ active, data }: { active: boolean; data: SceneData }) {
  const scene = useThree((s) => s.scene);
  useEffect(() => { if (location.search.includes("force3d")) Object.assign(live, { scene3d: scene }); }, [scene]);
  const invalidate = useThree((s) => s.invalidate), size = useThree((s) => s.size);
  useEffect(() => { live.wake = () => invalidate(); return () => { live.wake = () => {}; }; }, [invalidate]);
  useEffect(() => { if (active) invalidate(); }, [active, data, size, invalidate]);
  return null;
}
/** Reports in once a frame has actually been drawn, so the still picture never gives way to a blank. */
function Ready({ onReady }: { onReady: () => void }) {
  const frames = useRef(0);
  useFrame(() => { if (frames.current < 3) { frames.current++; live.wake(); if (frames.current === 3) onReady(); } });
  return null;
}

function Lights({ low }: { low: boolean }) {
  return (
    <>
      <hemisphereLight args={["#ffffff", "#dcefe5", 0.55]} />
      <directionalLight position={[-3.6, 7.5, 6.5]} intensity={1.75} color="#fff4e6" castShadow={!low} shadow-mapSize={[1536, 1536]} shadow-bias={-0.0004} shadow-normalBias={0.03} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={6} shadow-camera-bottom={-3} shadow-camera-far={22} />
      {/* A studio built from soft boxes and rendered once. No image has to be downloaded. */}
      <Environment frames={1} resolution={low ? 64 : 256} environmentIntensity={0.62}>
        <color attach="background" args={["#c9dcd3"]} />
        <Lightformer intensity={3.2} position={[-4, 5, 4]} scale={[5, 5, 1]} target={[0, 1, 0]} />
        <Lightformer intensity={1.8} position={[5, 3, 3]} scale={[2, 6, 1]} target={[0, 1, 0]} color="#fff1dd" />
        <Lightformer intensity={1.2} position={[0, 7, -2]} scale={[8, 3, 1]} target={[0, 0, 0]} />
        <Lightformer intensity={0.7} position={[0, 1, 8]} scale={[8, 2, 1]} target={[0, 1, 0]} />
      </Environment>
    </>
  );
}

function Floor({ low, wide = 7, deep = 3.4 }: { low: boolean; wide?: number; deep?: number }) {
  const blob = useMemo(() => paint(256, 256, (c, w, h) => { const g = c.createRadialGradient(w / 2, h / 2, 8, w / 2, h / 2, w / 2); g.addColorStop(0, "rgba(10,42,31,.4)"); g.addColorStop(0.55, "rgba(10,42,31,.14)"); g.addColorStop(1, "rgba(10,42,31,0)"); c.fillStyle = g; c.fillRect(0, 0, w, h); }), []);
  return (
    <>
      <mesh rotation-x={-Math.PI / 2} position-y={-0.004} scale={[wide, deep, 1]}><planeGeometry /><meshBasicMaterial map={blob} transparent depthWrite={false} toneMapped={false} /></mesh>
      {!low && <mesh rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[30, 20]} /><shadowMaterial opacity={0.17} color="#0a2a1f" /></mesh>}
    </>
  );
}

const target = { eye: new Vector3(), look: new Vector3(), shiftX: 0, shiftY: 0 };
const view = { eye: new Vector3(0, 2.35, 9.4), look: new Vector3(0, 2.15, 0), shiftX: 0, shiftY: 0 };

function World({ data, low, labels, onOpen }: Omit<Props, "active" | "onReady">) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera, size = useThree((s) => s.size);
  const last = useRef("");
  const key = data.scene === "drawer" ? `drawer:${data.slug}` : data.scene;
  useFrame((_, delta) => {
    const dt = Math.min(delta, 1 / 24), s = live.story;
    const wide = size.width / size.height;
    target.shiftX = target.shiftY = 0;
    let doors = 0, open = [0, 0, 0, 0, 0, 0], zoom = 1;
    if (data.scene === "home") {
      const side = size.width >= 900;
      // Text sits on the left on wide screens and below on narrow ones, so the subject moves out of its way.
      target.shiftX = side && !live.centred ? -0.25 : 0;
      target.shiftY = side || live.centred ? 0 : 0.235;
      const back = side ? 1 : MathUtils.clamp(1.12 / Math.max(wide, 0.42), 1, 2.3);
      target.look.set(s.lookX, s.lookY, s.lookZ);
      target.eye.set(s.camX + live.pointerX * 0.42, s.camY - live.pointerY * 0.24, s.camZ).sub(target.look).multiplyScalar(back).add(target.look);
      doors = s.doors;
      open = s.drawer;
    } else if (data.scene === "drawer") {
      const i = Math.max(0, DRAWERS.indexOf(data.slug)), v = drawerView(i);
      target.look.set(...v.look);
      target.eye.set(...v.eye);
      open = open.map((_v, n) => (n === i ? 1 : 0));
    } else if (data.scene === "product") {
      target.look.set(0, 0.84, 0);
      target.eye.set(0, 1.3, wide < 1 ? 4.7 / wide : 4.7);
    } else {
      // Seen from far away through a long lens, so buildings stand straight instead of leaning outwards.
      const across = wide > 2.6 ? 13.6 : 7.6, x = wide > 2.6 ? 0 : MathUtils.clamp(live.truckX + 0.5, -3, 3);
      zoom = (2 * 34 * Math.tan(MathUtils.degToRad(16)) * wide) / across;
      const tall = (across / wide) * 0.5;
      target.look.set(x, tall - 0.62, 0);
      target.eye.set(x, target.look.y + 8.4, 33);
    }
    // Travel smoothly between views of the cabinet; cut when the subject itself changes.
    const cabinet = (k: string) => k === "home" || k.startsWith("drawer");
    const cut = last.current === "" || cabinet(last.current) !== cabinet(key) || (!cabinet(key) && last.current !== key);
    last.current = key;
    const k = cut ? 1 : 1 - Math.exp(-7 * dt);
    view.eye.lerp(target.eye, k); view.look.lerp(target.look, k);
    view.shiftX += (target.shiftX - view.shiftX) * k; view.shiftY += (target.shiftY - view.shiftY) * k;
    camera.zoom = zoom;
    camera.position.copy(view.eye);
    camera.lookAt(view.look);
    camera.setViewOffset(size.width, size.height, view.shiftX * size.width, view.shiftY * size.height, size.width, size.height);
    const moving = dampCabinet(dt, doors, open);
    if (moving || Math.abs(view.shiftX - target.shiftX) + Math.abs(view.shiftY - target.shiftY) > 5e-4 || view.eye.distanceToSquared(target.eye) + view.look.distanceToSquared(target.look) > 1e-6) live.wake();
  }, -1);
  const cabinet = data.scene === "home" || data.scene === "drawer";
  return (
    <>
      <group visible={cabinet}><Cabinet labels={labels} onOpen={onOpen} /></group>
      {data.scene === "home" && <><PrescriptionScene /><Delivery /><Floaters still={low} /></>}
      {data.scene === "product" && <ProductScene pack={data.pack} />}
      {data.scene === "track" && <TrackScene step={data.step} total={data.total} pickup={data.pickup} />}
      {data.scene !== "track" && <Floor low={low} key={data.scene} {...(data.scene === "product" ? { wide: 3, deep: 1.7 } : {})} />}
    </>
  );
}

function Delivery() {
  const group = useRef<Group>(null);
  useFrame(() => { const s = live.story; group.current!.visible = s.parcel > 0.01; const wait = Math.min(s.parcel, 1), away = Math.max(0, s.parcel - 1); group.current!.position.set((1 - wait) * -4.5 + away * 2.75, 0, 2.7 - away * 1.9); });
  return <group ref={group} rotation-y={0.32}><Parcel lid={() => live.story.lid} items={() => live.story.pack} /></group>;
}

function ProductScene({ pack }: { pack: PackData }) {
  const holder = useRef<Group>(null), drop = useRef<Group>(null), basket = useRef<Group>(null);
  const anim = useRef({ fall: 0, basket: 0, back: 1 }), playing = useRef<gsap.core.Timeline>(null);
  useEffect(() => {
    const a = anim.current;
    const run = () => {
      playing.current?.kill();
      Object.assign(a, { fall: 0, basket: 0, back: 1 });
      playing.current = gsap.timeline({ onUpdate: () => live.wake() })
        .to(a, { basket: 1, duration: 0.35, ease: "power3.out" }).to(a, { fall: 1, duration: 0.55, ease: "power2.in" }, 0.15)
        .to(a, { basket: 0, duration: 0.4, ease: "power2.in" }, "+=0.25").set(a, { fall: 0, back: 0 }).to(a, { back: 1, duration: 0.45, ease: "power3.out" });
    };
    window.addEventListener("vaidora:drop", run);
    return () => { window.removeEventListener("vaidora:drop", run); playing.current?.kill(); };
  }, []);
  useFrame((_, delta) => {
    const h = holder.current!, a = anim.current, dt = Math.min(delta, 1 / 24);
    h.rotation.y = MathUtils.damp(h.rotation.y, live.turn, 9, dt);
    h.rotation.x = MathUtils.damp(h.rotation.x, live.tilt, 9, dt);
    if (Math.abs(h.rotation.y - live.turn) + Math.abs(h.rotation.x - live.tilt) > 0.001) live.wake();
    const s = MathUtils.lerp(1, 0.36, a.fall) * MathUtils.lerp(0.7, 1, a.back);
    drop.current!.scale.setScalar(s);
    drop.current!.position.set(a.fall * 0.98, Math.sin(a.fall * Math.PI) * 0.75 + a.fall * 0.06, a.fall * 0.7);
    basket.current!.visible = a.basket > 0.01;
    basket.current!.position.set(0.98 + (1 - a.basket) * 2.2, 0, 0.7);
  });
  return (
    <>
      <group ref={drop}><group ref={holder} rotation={[0, -1.4, 0]}><Pack data={pack} /></group></group>
      <group ref={basket} scale={0.52}><Basket /></group>
    </>
  );
}
