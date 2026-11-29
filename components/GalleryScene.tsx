"use client";

import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { useEffect, useMemo, useRef } from "react";
import type { MotionValue } from "framer-motion";
import { PROJECTS, type Project } from "@/lib/portfolio";
import {
  ART_Y,
  END_Z,
  FRONT_Z,
  HALL_H,
  HALL_W,
  N,
  SEGMENTS,
  SPACING,
  activeFromProgress,
  sideOf,
  zOf,
} from "@/lib/layout";
import { paintArtwork, paintContact, paintFloor } from "@/lib/paint";

const TAU = Math.PI * 2;
const BG = "#0d0c0b";

type SceneProps = {
  progress: MotionValue<number>;
  inspect: number | null;
  onInspect: (i: number | null) => void;
  onActive: (i: number) => void;
};

export default function GalleryScene(props: SceneProps) {
  return (
    <Canvas
      camera={{ fov: 50, near: 0.1, far: 90, position: [0, 1.7, 9.5] }}
      dpr={[1, 1.75]}
      gl={{ antialias: true }}
      style={{ touchAction: props.inspect === null ? "pan-y" : "none" }}
      onPointerMissed={() => props.inspect !== null && props.onInspect(null)}
    >
      <Scene {...props} />
    </Canvas>
  );
}

/* ═══════════════════════════ camera path ═══════════════════════════ */
/*
 * First-person walk. Position and heading are driven separately (no look-at
 * lerp), so the camera really *walks* to every artwork:
 *
 *   per artwork i, scroll units k in [3i, 3i+3):
 *     [0 .. 0.3]  turn head from the previous wall back to "forward"
 *     [0 .. 1.0]  walk down the hall (one smooth, non-stopping stride)
 *     [0.65 .. 1] turn head to face this artwork while slowing to a stop
 *     hold        stand in front of it
 */

const ss = (a: number, b: number, x: number) => {
  const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const ease = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * t);
const mix = THREE.MathUtils.lerp;

const EYE = 1.7;
const PITCH = 0.05;

function cameraAt(k: number, portrait: boolean) {
  const off = portrait ? 2.3 : 0; // step back a bit on narrow screens
  const standX = (i: number) => -sideOf(i) * off;
  const yawOf = (i: number) => -sideOf(i) * (Math.PI / 2); // face the wall the art hangs on

  // outro: leave the last artwork and walk to the contact wall
  if (k >= 3 * N) {
    const u = THREE.MathUtils.clamp(k - 3 * N, 0, 1);
    const l = N - 1;
    return {
      x: mix(standX(l), 0, ss(0, 0.5, u)),
      y: mix(EYE, 1.8, ease(u)),
      z: mix(zOf(l), END_Z + 5.6, ease(u)),
      yaw: mix(yawOf(l), 0, ss(0, 0.55, u)),
      pitch: mix(PITCH, 0.03, u),
    };
  }

  const i = Math.min(N - 1, Math.floor(k / 3));
  const u = THREE.MathUtils.clamp((k - 3 * i) / 2, 0, 1); // 0..1 over the walk, then holds at 1
  const zs = i === 0 ? 9.5 : zOf(i - 1);
  const xs = i === 0 ? 0 : standX(i - 1);
  const ys = i === 0 ? 0 : yawOf(i - 1);

  return {
    x: mix(mix(xs, 0, ss(0, 0.3, u)), standX(i), ss(0.65, 1, u)),
    y: EYE,
    z: mix(zs, zOf(i), ease(u)),
    yaw: mix(mix(ys, 0, ss(0, 0.3, u)), yawOf(i), ss(0.65, 1, u)),
    pitch: PITCH,
  };
}

/* ═══════════════════════════════ scene ═══════════════════════════════ */

function Scene({ progress, inspect, onInspect, onActive }: SceneProps) {
  const { camera, size, scene } = useThree();
  const textures = useMemo(() => PROJECTS.map((p) => paintArtwork(p)), []);
  const aspect = size.width / size.height;

  const smooth = useRef(0);
  const lastActive = useRef(-2);

  useEffect(() => {
    scene.background = new THREE.Color(BG);
    scene.fog = new THREE.Fog(BG, 18, 50);
  }, [scene]);

  useFrame((state, dt) => {
    const cam = camera as THREE.PerspectiveCamera;
    smooth.current = THREE.MathUtils.damp(smooth.current, progress.get(), 4.5, dt);
    const p = THREE.MathUtils.clamp(smooth.current, 0, 1);

    const c = cameraAt(p * SEGMENTS, aspect < 0.9);
    cam.position.set(c.x + state.pointer.x * 0.1, c.y + state.pointer.y * 0.05, c.z);
    cam.rotation.set(c.pitch + state.pointer.y * 0.015, c.yaw - state.pointer.x * 0.03, 0, "YXZ");

    const fov = aspect < 0.9 ? 64 : 50;
    if (cam.fov !== fov) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }

    const act = activeFromProgress(p);
    if (act !== lastActive.current) {
      lastActive.current = act;
      onActive(act);
    }
  });

  return (
    <>
      <ambientLight intensity={0.8} />
      <hemisphereLight args={["#fff4e0", "#3a2f27", 0.7]} />
      <directionalLight position={[0, 6, 8]} intensity={0.5} />

      <Hall />

      {PROJECTS.map((project, i) => (
        <Frame
          key={project.id}
          project={project}
          index={i}
          texture={textures[i]}
          inspected={inspect === i}
          anyInspected={inspect !== null}
          onInspect={onInspect}
          currentActive={lastActive}
        />
      ))}
    </>
  );
}

/* ═══════════════════════════════ hall ═══════════════════════════════ */

function Hall() {
  const len = FRONT_Z - END_Z;
  const cz = (FRONT_Z + END_Z) / 2;

  const floorTex = useMemo(() => {
    const t = paintFloor();
    t.repeat.set(HALL_W / 2.2, len / 2.2);
    return t;
  }, [len]);
  const contactTex = useMemo(() => paintContact(), []);

  const lights = useMemo(() => {
    const out: number[] = [];
    for (let z = FRONT_Z - 2; z > END_Z + 1; z -= SPACING / 2) out.push(z);
    return out;
  }, []);

  const benches = useMemo(() => {
    const out: number[] = [];
    for (let i = 0; i < N - 1; i++) out.push((zOf(i) + zOf(i + 1)) / 2);
    return out;
  }, []);

  return (
    <group>
      {/* floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, cz]}>
        <planeGeometry args={[HALL_W, len]} />
        <meshStandardMaterial map={floorTex} roughness={0.35} metalness={0.05} />
      </mesh>
      {/* ceiling */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, HALL_H, cz]}>
        <planeGeometry args={[HALL_W, len]} />
        <meshStandardMaterial color="#cfc8ba" roughness={1} />
      </mesh>
      {/* walls */}
      <mesh rotation={[0, Math.PI / 2, 0]} position={[-HALL_W / 2, HALL_H / 2, cz]}>
        <planeGeometry args={[len, HALL_H]} />
        <meshStandardMaterial color="#ddd6c8" roughness={0.95} />
      </mesh>
      <mesh rotation={[0, -Math.PI / 2, 0]} position={[HALL_W / 2, HALL_H / 2, cz]}>
        <planeGeometry args={[len, HALL_H]} />
        <meshStandardMaterial color="#ddd6c8" roughness={0.95} />
      </mesh>
      {/* end wall = contact */}
      <mesh position={[0, HALL_H / 2, END_Z]}>
        <planeGeometry args={[HALL_W, HALL_H]} />
        <meshStandardMaterial
          map={contactTex}
          emissiveMap={contactTex}
          emissive="#ffffff"
          emissiveIntensity={0.55}
          roughness={1}
        />
      </mesh>

      {/* baseboards */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (HALL_W / 2 - 0.03), 0.1, cz]}>
          <boxGeometry args={[0.06, 0.2, len]} />
          <meshStandardMaterial color="#1a1816" roughness={0.6} />
        </mesh>
      ))}

      {/* ceiling light strips */}
      {lights.map((z) => (
        <mesh key={z} position={[0, HALL_H - 0.03, z]}>
          <boxGeometry args={[1.6, 0.04, 0.45]} />
          <meshStandardMaterial color="#fff6e0" emissive="#fff0d0" emissiveIntensity={2.2} />
        </mesh>
      ))}

      {/* benches */}
      {benches.map((z) => (
        <group key={z} position={[0, 0, z]}>
          <mesh position={[0, 0.42, 0]}>
            <boxGeometry args={[2.4, 0.1, 0.7]} />
            <meshStandardMaterial color="#8a5a3a" roughness={0.5} />
          </mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 1.0, 0.2, 0]}>
              <boxGeometry args={[0.1, 0.4, 0.6]} />
              <meshStandardMaterial color="#1a1816" roughness={0.6} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

/* ═══════════════════════════════ frame ═══════════════════════════════ */

type FrameProps = {
  project: Project;
  index: number;
  texture: THREE.Texture;
  inspected: boolean;
  anyInspected: boolean;
  onInspect: (i: number | null) => void;
  currentActive: React.MutableRefObject<number>;
};

function Frame({ project, index, texture, inspected, onInspect, currentActive }: FrameProps) {
  const { camera } = useThree();
  const group = useRef<THREE.Group>(null);
  const light = useRef<THREE.PointLight>(null);
  const inspectT = useRef(0);

  const side = sideOf(index);
  const base = useMemo(
    () => ({
      x: side * (HALL_W / 2 - 0.12),
      y: ART_Y,
      z: zOf(index),
      rotY: side > 0 ? -Math.PI / 2 : Math.PI / 2,
    }),
    [side, index],
  );

  const d = useRef({ down: false, lx: 0, ly: 0, moved: 0, ry: 0, rx: 0, vy: 0 });
  const tmp = useMemo(() => ({ fwd: new THREE.Vector3(), target: new THREE.Vector3() }), []);

  const { w, h } = project;

  useFrame((_, dt) => {
    const g = group.current;
    if (!g) return;
    const cam = camera as THREE.PerspectiveCamera;
    const s = d.current;

    inspectT.current = THREE.MathUtils.damp(inspectT.current, inspected ? 1 : 0, 5, dt);
    const t = inspectT.current;

    // where the art flies to when inspected: in front of the camera
    const dist = 3;
    cam.getWorldDirection(tmp.fwd);
    tmp.target.copy(cam.position).addScaledVector(tmp.fwd, dist);
    tmp.target.y += 0.05;

    g.position.set(
      THREE.MathUtils.lerp(base.x, tmp.target.x, t),
      THREE.MathUtils.lerp(base.y, tmp.target.y, t),
      THREE.MathUtils.lerp(base.z, tmp.target.z, t),
    );

    // free rotation: drag + inertia, then it settles back to face front
    if (!s.down) {
      s.ry += s.vy * dt;
      s.vy *= Math.exp(-dt * 3.5);
      if (Math.abs(s.vy) < 0.4) {
        const target = Math.round(s.ry / TAU) * TAU;
        s.ry = THREE.MathUtils.damp(s.ry, target, 1.6, dt);
      }
      s.rx = THREE.MathUtils.damp(s.rx, 0, 3, dt);
    }

    const face = Math.atan2(cam.position.x - g.position.x, cam.position.z - g.position.z);
    g.rotation.y = base.rotY * (1 - t) + face * t + s.ry;
    g.rotation.x = s.rx;

    const visH = 2 * dist * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2);
    const visW = visH * cam.aspect;
    const fit = Math.min((visH * 0.7) / (h + 0.3), (visW * 0.82) / (w + 0.3));
    g.scale.setScalar(1 + (fit - 1) * t);

    if (light.current) {
      const hot = inspected || currentActive.current === index;
      light.current.intensity = THREE.MathUtils.damp(light.current.intensity, hot ? 14 : 4, 4, dt);
    }
  });

  const down = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    (e.target as unknown as { setPointerCapture?: (id: number) => void }).setPointerCapture?.(e.pointerId);
    const s = d.current;
    s.down = true;
    s.lx = e.clientX;
    s.ly = e.clientY;
    s.moved = 0;
    s.vy = 0;
    document.body.style.cursor = "grabbing";
  };

  const move = (e: ThreeEvent<PointerEvent>) => {
    const s = d.current;
    if (!s.down) return;
    e.stopPropagation();
    const dx = e.clientX - s.lx;
    const dy = e.clientY - s.ly;
    s.lx = e.clientX;
    s.ly = e.clientY;
    s.moved += Math.abs(dx) + Math.abs(dy);
    s.ry += dx * 0.011;
    s.rx = THREE.MathUtils.clamp(s.rx + dy * 0.006, -0.5, 0.5);
    s.vy = THREE.MathUtils.lerp(s.vy, dx * 0.011 * 60, 0.5);
  };

  const up = (e: ThreeEvent<PointerEvent>) => {
    const s = d.current;
    if (!s.down) return;
    e.stopPropagation();
    s.down = false;
    document.body.style.cursor = "grab";
    // a tap (barely any movement) toggles inspect mode
    if (s.moved < 6) onInspect(inspected ? null : index);
  };

  return (
    <group
      ref={group}
      position={[base.x, base.y, base.z]}
      rotation={[0, base.rotY, 0]}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={() => {
        d.current.down = false;
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = "grab";
      }}
      onPointerOut={() => {
        if (!d.current.down) document.body.style.cursor = "auto";
      }}
    >
      {/* frame */}
      <mesh>
        <boxGeometry args={[w + 0.3, h + 0.3, 0.14]} />
        <meshStandardMaterial color="#141311" roughness={0.45} />
      </mesh>
      {/* mat */}
      <mesh position={[0, 0, 0.075]}>
        <planeGeometry args={[w + 0.14, h + 0.14]} />
        <meshStandardMaterial color="#f3efe6" roughness={0.9} />
      </mesh>
      {/* artwork */}
      <mesh position={[0, 0, 0.08]}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial
          map={texture}
          emissiveMap={texture}
          emissive="#ffffff"
          emissiveIntensity={0.42}
          roughness={0.65}
        />
      </mesh>
      {/* plaque */}
      <mesh position={[0, -(h / 2 + 0.52), 0.01]}>
        <boxGeometry args={[0.55, 0.14, 0.02]} />
        <meshStandardMaterial color="#d8d2c4" roughness={0.6} />
      </mesh>
      {/* picture light */}
      <pointLight ref={light} position={[0, h / 2 + 0.9, 1.6]} intensity={4} distance={9} color="#fff1dc" />
    </group>
  );
}