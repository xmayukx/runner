"use client";

import { Environment, Lightformer, useTexture } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { MutableRefObject, Suspense, useMemo, useRef } from "react";
import * as THREE from "three";
import { Backdrop } from "./backdrop";
import { GlassSlab } from "./glass";

export type Progress = MutableRefObject<number>; // 0 (hero) to 4 (Notion)

const STATIONS = [
  { logo: "/googleDrive.png", pos: new THREE.Vector3(-6, 0, 0) },
  { logo: "/discord.png", pos: new THREE.Vector3(-2, 0.7, -1.4) },
  { logo: "/slack.png", pos: new THREE.Vector3(2, -0.4, 0.6) },
  { logo: "/notion.png", pos: new THREE.Vector3(6, 0.4, -0.6) },
];

const YELLOW = "#FFD43B";
const CHALK = "#F3F4FF";

const track = new THREE.CatmullRomCurve3(
  STATIONS.map((s) => s.pos.clone().add(new THREE.Vector3(0, -1.35, 0))),
  false,
  "centripetal",
);

// Where the baton is (0..1 along the track) for a given scroll step.
const batonAt = (p: number) => THREE.MathUtils.clamp((p - 1) / 3, 0, 1);

function Station({ index, progress, still }: { index: number; progress: Progress; still: boolean }) {
  const { logo, pos } = STATIONS[index];
  const texture = useTexture(logo);
  texture.colorSpace = THREE.SRGBColorSpace;
  const group = useRef<THREE.Group>(null);
  const born = useRef<number | null>(null);

  useFrame(({ clock }, dt) => {
    const g = group.current!;
    born.current ??= clock.elapsedTime;
    // one-off drop-in on load, staggered station by station
    const t = THREE.MathUtils.clamp(
      (clock.elapsedTime - born.current - 1 - index * 0.15) / 0.9,
      0,
      1,
    );
    const drop = still ? 0 : (1 - t) ** 3 * 9;
    const time = still ? 0 : clock.elapsedTime;
    const active = Math.round(progress.current) === index + 1;
    g.position.y = pos.y + drop + Math.sin(time + index * 1.7) * 0.08;
    const s = THREE.MathUtils.damp(g.scale.x, active ? 1.18 : 1, 6, dt);
    g.scale.setScalar(s);
    g.rotation.y = THREE.MathUtils.damp(
      g.rotation.y,
      active ? -0.22 : Math.sin(time * 0.5 + index) * 0.18,
      4,
      dt,
    );
  });

  return (
    <group ref={group} position={[pos.x, pos.y + 9, pos.z]}>
      <GlassSlab width={2.05} height={2.05} radius={0.62} />
      <mesh position={[0, 0, 0.3]}>
        <planeGeometry args={[1.22, 1.22]} />
        <meshBasicMaterial map={texture} transparent toneMapped={false} />
      </mesh>
    </group>
  );
}

// The notification that pops out of a destination once the baton reaches it.
function Message({ index, progress }: { index: number; progress: Progress }) {
  const group = useRef<THREE.Group>(null);
  const { pos } = STATIONS[index];
  useFrame((_, dt) => {
    const g = group.current!;
    const on = batonAt(progress.current) >= index / 3 - 0.02 && progress.current > 1.5;
    g.scale.setScalar(THREE.MathUtils.damp(g.scale.x, on ? 1 : 0, 9, dt));
  });
  return (
    <group ref={group} position={[pos.x + 0.55, pos.y + 1.7, pos.z + 0.3]} scale={0}>
      <GlassSlab width={1.95} height={0.82} radius={0.3} depth={0.24} />
      <mesh position={[-0.62, 0, 0.14]}>
        <circleGeometry args={[0.17, 32]} />
        <meshBasicMaterial color={YELLOW} transparent toneMapped={false} />
      </mesh>
      {[0.14, -0.14].map((y, i) => (
        <mesh key={y} position={[0.2 - i * 0.17, y, 0.14]}>
          <planeGeometry args={[1.05 - i * 0.34, 0.11]} />
          <meshBasicMaterial color="#ffffff" transparent />
        </mesh>
      ))}
    </group>
  );
}

// A page with a folded corner: the file that starts the run.
function FileModel({ progress, still }: { progress: Progress; still: boolean }) {
  const group = useRef<THREE.Group>(null);
  const page = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.55, -0.7);
    s.lineTo(0.55, -0.7);
    s.lineTo(0.55, 0.35);
    s.lineTo(0.2, 0.7);
    s.lineTo(-0.55, 0.7);
    s.closePath();
    return new THREE.ExtrudeGeometry(s, {
      depth: 0.12,
      bevelThickness: 0.03,
      bevelSize: 0.03,
      bevelSegments: 3,
    });
  }, []);

  useFrame(({ clock }, dt) => {
    const g = group.current!;
    const p = progress.current;
    const drive = STATIONS[0].pos;
    // hovers above Drive, then falls into it during the first step
    const fall = THREE.MathUtils.smoothstep(p, 0.2, 0.8);
    g.position.set(
      drive.x - 0.5 * (1 - fall),
      drive.y + THREE.MathUtils.lerp(2.3, 0.2, fall) + Math.sin(still ? 0 : clock.elapsedTime * 1.4) * 0.1 * (1 - fall),
      drive.z + 0.5,
    );
    g.rotation.z = THREE.MathUtils.lerp(0.28, 0, fall);
    if (!still) g.rotation.y += dt * 0.6 * (1 - fall);
    if (fall > 0.99) g.rotation.y = 0;
    g.scale.setScalar(Math.max(0, 1 - THREE.MathUtils.smoothstep(p, 0.65, 0.95)));
  });

  return (
    <group ref={group}>
      <mesh geometry={page}>
        <meshPhysicalMaterial color="#fff" roughness={0.35} clearcoat={0.6} />
      </mesh>
      {[0.2, -0.05, -0.3].map((y) => (
        <mesh key={y} position={[-0.05, y, 0.16]}>
          <planeGeometry args={[0.7, 0.09]} />
          <meshBasicMaterial color="#2432D9" />
        </mesh>
      ))}
    </group>
  );
}

function Track({ progress }: { progress: Progress }) {
  const baton = useRef<THREE.Group>(null);
  const run = useRef<THREE.Mesh>(null);
  const rail = useMemo(() => new THREE.TubeGeometry(track, 240, 0.07, 12), []);
  const lit = useMemo(() => new THREE.TubeGeometry(track, 240, 0.11, 12), []);
  const shown = useRef(0);
  const up = useMemo(() => new THREE.Vector3(0, 1, 0), []);

  useFrame((_, dt) => {
    shown.current = THREE.MathUtils.damp(shown.current, batonAt(progress.current), 5, dt);
    const u = shown.current;
    // reveal the yellow tube up to the baton: 12 sides * 6 indices per segment
    run.current!.geometry.setDrawRange(0, Math.floor(u * 240) * 72);
    const b = baton.current!;
    b.position.copy(track.getPointAt(u));
    b.position.z += 0.2;
    b.quaternion.setFromUnitVectors(up, track.getTangentAt(u));
    b.scale.setScalar(THREE.MathUtils.damp(b.scale.x, progress.current > 0.75 ? 1 : 0, 8, dt));
  });

  return (
    <>
      <mesh geometry={rail}>
        <meshStandardMaterial color={CHALK} transparent opacity={0.45} />
      </mesh>
      <mesh ref={run} geometry={lit}>
        <meshBasicMaterial color={YELLOW} toneMapped={false} />
      </mesh>
      <group ref={baton} scale={0}>
        <mesh>
          <capsuleGeometry args={[0.19, 0.8, 8, 24]} />
          <meshPhysicalMaterial color={YELLOW} emissive={YELLOW} emissiveIntensity={0.25} roughness={0.2} clearcoat={1} />
        </mesh>
      </group>
    </>
  );
}

function Rig({ progress, still }: { progress: Progress; still: boolean }) {
  const { camera, size } = useThree();
  const look = useRef(new THREE.Vector3(0, 3, 0));
  const goal = useMemo(() => ({ pos: new THREE.Vector3(), look: new THREE.Vector3() }), []);

  useFrame(({ pointer }, dt) => {
    const aspect = size.width / size.height;
    const narrow = aspect < 0.9;
    const shot = (i: number) => {
      if (i === 0) {
        // whole track, sitting low so the wordmark reads above it
        const d = Math.max(19, 17 / (0.63 * aspect));
        const y = d * (narrow ? 0.02 : 0.035);
        return { x: 0, y, z: 0, d };
      }
      const s = STATIONS[i - 1].pos;
      // leave room for the copy: left of the model on desktop, below it on phones
      return narrow
        ? { x: s.x, y: s.y - 0.7, z: s.z, d: 14 }
        : { x: s.x - 2.2, y: s.y + 0.6, z: s.z, d: 10 };
    };
    const p = THREE.MathUtils.clamp(progress.current, 0, 4);
    const i = Math.min(3, Math.floor(p));
    const t = THREE.MathUtils.smootherstep(p - i, 0, 1);
    const a = shot(i);
    const b = shot(i + 1);
    const mix = (k: "x" | "y" | "z" | "d") => THREE.MathUtils.lerp(a[k], b[k], t);
    const tilt = still ? 0 : 1;
    goal.look.set(mix("x"), mix("y"), mix("z"));
    goal.pos.set(mix("x") + pointer.x * 0.9 * tilt, mix("y") + 1 + pointer.y * 0.6 * tilt, mix("z") + mix("d"));
    const speed = still ? 100 : 4;
    camera.position.lerp(goal.pos, 1 - Math.exp(-speed * dt));
    look.current.lerp(goal.look, 1 - Math.exp(-speed * dt));
    camera.lookAt(look.current);
  });
  return null;
}

export default function Scene({
  progress,
  still,
  active,
}: {
  progress: Progress;
  still: boolean;
  active: boolean;
}) {
  return (
    <Canvas
      flat
      camera={{ position: [0, 4, 24], fov: 35 }}
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: true }}
      className="animate-in fade-in fill-mode-both delay-700 duration-500"
      frameloop={active ? "always" : "never"}
      // the canvas ignores the pointer so the page scrolls; read it from the body
      eventSource={typeof document === "undefined" ? undefined : document.body}
      eventPrefix="client"
    >
      <Suspense fallback={null}>
        <Backdrop progress={progress} />
        <ambientLight intensity={0.55} />
        <directionalLight position={[-5, 7, 6]} intensity={0.9} />
        <Environment resolution={256}>
          <Lightformer intensity={3} position={[-4, 5, 4]} scale={[7, 0.6, 1]} />
          <Lightformer intensity={1.6} position={[5, -4, 3]} scale={[6, 0.4, 1]} />
          <Lightformer intensity={0.7} color="#aab4ff" position={[-7, 0, 2]} scale={[2, 7, 1]} />
        </Environment>
        <Track progress={progress} />
        {STATIONS.map((s, i) => (
          <Station key={s.logo} index={i} progress={progress} still={still} />
        ))}
        {[1, 2, 3].map((i) => (
          <Message key={i} index={i} progress={progress} />
        ))}
        <FileModel progress={progress} still={still} />
        <Rig progress={progress} still={still} />
      </Suspense>
    </Canvas>
  );
}
