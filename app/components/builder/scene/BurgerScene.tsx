"use client";

import { ContactShadows, Outlines, PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  DataTexture,
  DoubleSide,
  FrontSide,
  type Group,
  NearestFilter,
  PlaneGeometry,
  RedFormat,
  RepeatWrapping,
  RGBAFormat,
  SRGBColorSpace,
} from "three";
import type { Layer } from "@/app/lib/builder";
import { bunModels, ingredientModel, type IngredientModel } from "./geometries";

const GRAVITY = 30;
const LID_GAP = 0.55;
const LAYER_GAP = 0.035;
const OUTLINE = "#1c1a17";

function toonGradient() {
  const texture = new DataTexture(new Uint8Array([110, 190, 255]), 3, 1, RedFormat);
  texture.minFilter = NearestFilter;
  texture.magFilter = NearestFilter;
  texture.needsUpdate = true;
  return texture;
}

function ginghamTexture() {
  const red = [217, 59, 31, 255];
  const cream = [244, 237, 225, 255];
  const pink = [235, 160, 140, 255];
  const texture = new DataTexture(new Uint8Array([...pink, ...cream, ...red, ...pink]), 2, 2, RGBAFormat);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.repeat.set(6, 6);
  texture.magFilter = NearestFilter;
  texture.colorSpace = SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function paperGeometry() {
  const geometry = new PlaneGeometry(3.7, 3.7, 24, 24);
  geometry.rotateX(-Math.PI / 2);
  const position = geometry.attributes.position;
  for (let index = 0; index < position.count; index++) {
    const x = position.getX(index);
    const z = position.getZ(index);
    const edge = Math.max(Math.abs(x), Math.abs(z));
    const curl = edge > 1.45 ? (edge - 1.45) ** 2 * 0.5 : 0;
    position.setY(index, curl + Math.sin(x * 3.1) * Math.cos(z * 2.7) * 0.012);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function once<T>(make: () => T) {
  let value: T | undefined;
  return () => (value ??= make());
}

const gradient = once(toonGradient);
const gingham = once(ginghamTexture);
const paper = once(paperGeometry);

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
      <ambientLight intensity={1.4} color="#fff1dc" />
      <directionalLight position={[3, 6, 4]} intensity={2.4} color="#ffd9a0" />
      <directionalLight position={[-4, 2, -3]} intensity={0.8} color="#ffb070" />
      <Burger bread={bread} layers={layers} reduced={reduced} />
      <ContactShadows position={[0, 0.001, 0]} opacity={0.5} scale={4} blur={2.2} far={3} resolution={256} color={OUTLINE} />
    </Canvas>
  );
}

function Burger({ bread, layers, reduced }: { bread: string; layers: Layer[]; reduced: boolean }) {
  const buns = bunModels(bread);

  const stack = useMemo(() => {
    const copies = layers.flatMap((layer) => Array.from({ length: layer.quantity }, (_, copy) => ({ key: `${layer.uid}:${copy}`, id: layer.id })));
    const placed = copies.reduce<{ key: string; model: IngredientModel; target: number }[]>((list, copy) => {
      const previous = list.at(-1);
      const target = previous ? previous.target + previous.model.height + LAYER_GAP : buns.bottom.height;
      return [...list, { key: copy.key, model: ingredientModel(copy.id), target }];
    }, []);
    const last = placed.at(-1);
    return { placed, lid: (last ? last.target + last.model.height : buns.bottom.height) + LID_GAP };
  }, [buns.bottom.height, layers]);

  return (
    <>
      <CameraRig height={stack.lid + buns.top.height} />
      <Turntable reduced={reduced}>
        <Paper />
        <Model model={buns.bottom} />
        {stack.placed.map(({ key, model, target }, index) => (
          <Falling key={key} target={target} order={index} reduced={reduced}>
            <Model model={model} />
          </Falling>
        ))}
        <Falling target={stack.lid} order={stack.placed.length + 1} reduced={reduced}>
          <Bob reduced={reduced}>
            <Model model={buns.top} />
          </Bob>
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

function Paper() {
  return (
    <mesh geometry={paper()} position={[0, -0.03, 0]} rotation={[0, 0.35, 0]}>
      <meshToonMaterial map={gingham()} gradientMap={gradient()} />
    </mesh>
  );
}

interface FallingProps {
  target: number;
  order: number;
  reduced: boolean;
  children: React.ReactNode;
}

function Falling({ target, order, reduced, children }: FallingProps) {
  const ref = useRef<Group>(null);
  const motion = useRef<{ y: number; v: number; squash: number } | null>(null);

  useFrame(({ clock }, delta) => {
    const group = ref.current;
    if (!group) return;
    const dt = Math.min(delta, 1 / 30);

    if (!motion.current) {
      const intro = clock.elapsedTime < 0.4;
      const spawn = reduced ? 0 : intro ? 3 + order * 0.7 : 0.7;
      motion.current = { y: target + spawn, v: 0, squash: 0 };
    }
    const m = motion.current;

    if (reduced) {
      m.y = target;
    } else if (m.y > target + 0.0005 || m.v > 0) {
      m.v -= GRAVITY * dt;
      m.y += m.v * dt;
      if (m.y <= target) {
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

  return <group ref={ref}>{children}</group>;
}

function Bob({ reduced, children }: { reduced: boolean; children: React.ReactNode }) {
  const ref = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (ref.current && !reduced) ref.current.position.y = Math.sin(clock.elapsedTime * 2.2) * 0.035;
  });
  return <group ref={ref}>{children}</group>;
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
