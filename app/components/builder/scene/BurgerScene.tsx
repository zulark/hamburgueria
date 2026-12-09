"use client";

import { Outlines, PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  CircleGeometry,
  CylinderGeometry,
  DataTexture,
  DodecahedronGeometry,
  DoubleSide,
  FrontSide,
  type Group,
  type MeshToonMaterial,
  NearestFilter,
  type PointLight,
  RedFormat,
  TorusGeometry,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Layer } from "@/app/lib/builder";
import { bunModels, ingredientModel, random, type IngredientModel } from "./geometries";

const GRAVITY = 30;
const LID_HOP = 1.1;
const LID_CLEARANCE = 0.16;
const OUTLINE = "#1c1a17";

function toonGradient() {
  const texture = new DataTexture(new Uint8Array([110, 190, 255]), 3, 1, RedFormat);
  texture.minFilter = NearestFilter;
  texture.magFilter = NearestFilter;
  texture.needsUpdate = true;
  return texture;
}

const GRATE_RADIUS = 1.6;
const COAL_DEPTH = -0.38;

function grateGeometry() {
  const ring = new TorusGeometry(GRATE_RADIUS, 0.05, 8, 64).rotateX(Math.PI / 2);
  const bars = Array.from({ length: 11 }, (_, index) => {
    const z = (index - 5) * 0.28;
    const length = 2 * Math.sqrt(GRATE_RADIUS ** 2 - z ** 2);
    return new CylinderGeometry(0.028, 0.028, length, 8).rotateZ(Math.PI / 2).translate(0, 0, z);
  });
  return mergeGeometries([ring, ...bars]).translate(0, -0.03, 0);
}

function coalGeometry() {
  const rand = random(41);
  const lumps = Array.from({ length: 46 }, () => {
    const angle = rand() * Math.PI * 2;
    const distance = Math.sqrt(rand()) * (GRATE_RADIUS - 0.25);
    const size = 0.13 + rand() * 0.11;
    return new DodecahedronGeometry(size)
      .scale(1, 0.6, 1)
      .rotateY(rand() * Math.PI)
      .translate(Math.cos(angle) * distance, COAL_DEPTH + rand() * 0.05, Math.sin(angle) * distance);
  });
  return mergeGeometries(lumps);
}

function bedGeometry() {
  return new CircleGeometry(GRATE_RADIUS - 0.05, 48).rotateX(-Math.PI / 2).translate(0, COAL_DEPTH - 0.06, 0);
}

function once<T>(make: () => T) {
  let value: T | undefined;
  return () => (value ??= make());
}

const gradient = once(toonGradient);
const grate = once(grateGeometry);
const coals = once(coalGeometry);
const bed = once(bedGeometry);

function usePrefersReducedMotion() {
  const [reduced] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  return reduced;
}

interface SceneProps {
  bread: string;
  layers: Layer[];
  active: boolean;
}

export default function BurgerScene({ bread, layers, active }: SceneProps) {
  const [dpr, setDpr] = useState(1.75);
  const reduced = usePrefersReducedMotion();

  return (
    <Canvas
      dpr={[1, dpr]}
      frameloop={active ? "always" : "never"}
      camera={{ position: [0, 3, 8], fov: 30 }}
      gl={{ antialias: true, alpha: true }}
      className="cursor-grab active:cursor-grabbing"
      style={{ touchAction: "pan-y" }}
      aria-hidden
    >
      <PerformanceMonitor onDecline={() => setDpr(1)} />
      <ambientLight intensity={1.1} color="#ffe6c8" />
      <directionalLight position={[3, 6, 4]} intensity={2.2} color="#ffd9a0" />
      <directionalLight position={[-4, 2, -3]} intensity={1} color="#ff8a3d" />
      <Burger bread={bread} layers={layers} reduced={reduced} />
    </Canvas>
  );
}

function Burger({ bread, layers, reduced }: { bread: string; layers: Layer[]; reduced: boolean }) {
  const buns = bunModels(bread);

  const stack = useMemo(() => {
    const placed = layers.reduce<{ key: string; model: IngredientModel; target: number }[]>((list, layer) => {
      const previous = list.at(-1);
      const target = previous ? previous.target + previous.model.height : buns.bottom.height;
      return [...list, { key: String(layer.uid), model: ingredientModel(layer.id), target }];
    }, []);
    const last = placed.at(-1);
    return { placed, lid: last ? last.target + last.model.height : buns.bottom.height };
  }, [buns.bottom.height, layers]);

  return (
    <>
      <CameraRig height={stack.lid + buns.top.height} />
      <Turntable reduced={reduced}>
        <Grill reduced={reduced} />
        <Model model={buns.bottom} />
        {stack.placed.map(({ key, model, target }, index) => (
          <Falling key={key} target={target} order={index} reduced={reduced}>
            <Model model={model} />
          </Falling>
        ))}
        <Falling target={stack.lid} order={stack.placed.length + 1} reduced={reduced} hop={LID_HOP}>
          <Model model={buns.top} />
        </Falling>
      </Turntable>
    </>
  );
}

function Model({ model }: { model: IngredientModel }) {
  return model.parts.map((part, index) => (
    <mesh key={index} geometry={part.geometry}>
      <meshToonMaterial color={part.color} gradientMap={gradient()} side={part.doubleSided ? DoubleSide : FrontSide} />
      <Outlines thickness={0.03} color={OUTLINE} />
    </mesh>
  ));
}

function Grill({ reduced }: { reduced: boolean }) {
  const light = useRef<PointLight>(null);
  const ember = useRef<MeshToonMaterial>(null);

  useFrame(({ clock }) => {
    if (reduced || !light.current || !ember.current) return;
    const t = clock.elapsedTime;
    const flicker = 1 + Math.sin(t * 7.3) * 0.12 + Math.sin(t * 13.1 + 1.7) * 0.08 + Math.sin(t * 2.1) * 0.1;
    light.current.intensity = 5 * flicker;
    ember.current.emissiveIntensity = 0.75 * flicker;
  });

  return (
    <group rotation={[0, 0.35, 0]}>
      <pointLight ref={light} position={[0, COAL_DEPTH + 0.25, 0]} intensity={5} distance={4} decay={1.6} color="#ff6a1a" />
      <mesh geometry={bed()}>
        <meshBasicMaterial color="#2e0f08" />
      </mesh>
      <mesh geometry={coals()}>
        <meshToonMaterial ref={ember} color="#2a1c16" emissive="#ff6a1a" emissiveIntensity={0.75} gradientMap={gradient()} />
        <Outlines thickness={0.02} color={OUTLINE} />
      </mesh>
      <mesh geometry={grate()}>
        <meshToonMaterial color="#3a332e" gradientMap={gradient()} />
        <Outlines thickness={0.015} color={OUTLINE} />
      </mesh>
    </group>
  );
}

interface FallingProps {
  target: number;
  order: number;
  reduced: boolean;
  hop?: number;
  children: React.ReactNode;
}

function Falling({ target, order, reduced, hop, children }: FallingProps) {
  const ref = useRef<Group>(null);
  const motion = useRef<{ y: number; v: number; squash: number; target: number; wait: number } | null>(null);

  useFrame(({ clock }, delta) => {
    const group = ref.current;
    if (!group) return;
    const dt = Math.min(delta, 1 / 30);

    if (!motion.current) {
      const intro = clock.elapsedTime < 0.4;
      const spawn = reduced ? 0 : intro ? 3 + order * 0.7 : 0.5;
      const wait = reduced || intro || hop ? 0 : LID_CLEARANCE;
      motion.current = { y: target + spawn, v: 0, squash: 0, target, wait };
    }
    const m = motion.current;
    if (m.wait > 0) {
      m.wait -= dt;
      return;
    }
    group.visible = true;
    if (hop && !reduced && target > m.target + 0.001) {
      m.v = Math.max(m.v, Math.sqrt(2 * GRAVITY * Math.max(0, target - m.y + hop)));
    }
    m.target = target;

    if (reduced) {
      m.y = target;
    } else if (m.y > target + 0.0005 || m.v > 0) {
      m.v -= GRAVITY * dt;
      m.y += m.v * dt;
      if (m.y <= target && m.v <= 0) {
        const impact = -m.v;
        m.y = target;
        m.v = impact > 1.5 ? impact * 0.3 : 0;
        m.squash = Math.max(m.squash, Math.min(0.22, impact * 0.025));
      }
    } else {
      m.y += (target - m.y) * Math.min(1, dt * 14);
    }

    m.squash *= Math.exp(-dt * 9);
    group.position.y = m.y;
    group.scale.set(1 + m.squash * 0.4, 1 - m.squash, 1 + m.squash * 0.4);
  });

  return (
    <group ref={ref} visible={false}>
      {children}
    </group>
  );
}

function Turntable({ reduced, children }: { reduced: boolean; children: React.ReactNode }) {
  const ref = useRef<Group>(null);
  const element = useThree((state) => state.gl.domElement);
  const drag = useRef({ active: false, mouse: false, x: 0, y: 0, yaw: -0.4, tilt: 0, idleSince: 0 });

  useEffect(() => {
    const state = drag.current;
    const down = (event: PointerEvent) => {
      state.active = true;
      state.mouse = event.pointerType === "mouse";
      state.x = event.clientX;
      state.y = event.clientY;
    };
    const move = (event: PointerEvent) => {
      if (!state.active) return;
      state.yaw += (event.clientX - state.x) * 0.012;
      if (state.mouse) state.tilt = Math.min(0.28, Math.max(-0.12, state.tilt + (event.clientY - state.y) * 0.004));
      state.x = event.clientX;
      state.y = event.clientY;
    };
    const up = () => {
      state.active = false;
      state.idleSince = performance.now();
    };
    element.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      element.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [element]);

  useFrame((_, delta) => {
    const group = ref.current;
    if (!group) return;
    const state = drag.current;
    if (!reduced && !state.active && performance.now() - state.idleSince > 1500) state.yaw += delta * 0.45;
    const ease = Math.min(1, delta * 10);
    group.rotation.y += (state.yaw - group.rotation.y) * ease;
    group.rotation.x += (state.tilt - group.rotation.x) * ease;
  });

  return <group ref={ref}>{children}</group>;
}

function CameraRig({ height }: { height: number }) {
  const look = useRef(height * 0.42);
  const elevation = 0.27;
  const fovFactor = 2 * Math.tan((30 * Math.PI) / 360);

  useFrame(({ camera, size }, delta) => {
    const aspect = size.width / size.height;
    const distance = Math.max((height + 1.4) / fovFactor, 5.4 / (fovFactor * aspect));
    const ease = Math.min(1, delta * 4);
    look.current += (height * 0.42 - look.current) * ease;
    camera.position.x += (0 - camera.position.x) * ease;
    camera.position.y += (look.current + Math.sin(elevation) * distance - camera.position.y) * ease;
    camera.position.z += (Math.cos(elevation) * distance - camera.position.z) * ease;
    camera.lookAt(0, look.current, 0);
  });

  return null;
}
