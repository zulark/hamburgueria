"use client";

import { PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  type DirectionalLight,
  type Group,
  MathUtils,
  Mesh,
  type MeshStandardMaterial,
  NeutralToneMapping,
  type Object3D,
  PMREMGenerator,
  type PointLight,
} from "three";
import { ingredients } from "@/app/data/builder";
import { findIngredient, type Layer } from "@/app/lib/builder";
import { GRILL, instantiate, type LayerInstance, modelHeight, preloadModel, useModel, useModels } from "./models";
import { BASE, type BodySpec, LID, Stack, substance } from "./physics";
import { studioScene } from "./studio";

const EMBER_LIGHT = 6;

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
      gl={{ antialias: true, alpha: true, toneMapping: NeutralToneMapping }}
      shadows="percentage"
      className="cursor-grab active:cursor-grabbing"
      style={{ touchAction: "pan-y" }}
      aria-hidden
    >
      <PerformanceMonitor onDecline={() => setDpr(1)} />
      <Suspense fallback={null}>
        <Burger bread={bread} layers={layers} reduced={reduced} />
        <Studio />
      </Suspense>
    </Canvas>
  );
}

/** Luz ambiente e reflexos: o estúdio é desenhado uma vez, vira mapa de ambiente e é descartado. */
function Studio() {
  const gl = useThree((state) => state.gl);
  const environment = useMemo(() => {
    const generator = new PMREMGenerator(gl);
    const studio = studioScene();
    const { texture } = generator.fromScene(studio.scene, 0.03);
    studio.dispose();
    generator.dispose();
    return texture;
  }, [gl]);

  return <primitive object={environment} attach="environment" />;
}

interface View {
  group: Group;
  instance: LayerInstance;
}

type Register = (key: string, view: View | null) => void;

function Burger({ bread, layers, reduced }: { bread: string; layers: Layer[]; reduced: boolean }) {
  const [stack] = useState(() => new Stack(reduced));
  const [views] = useState(() => new Map<string, View>());
  const [heights, setHeights] = useState<Record<string, number>>({});

  // o lanche inicial espera ficar completo; o que entra depois carrega sozinho
  const [initial] = useState(() => [...new Set([bread, ...layers.map((layer) => layer.id)])]);
  useModels(initial);

  const [actions] = useState(() => ({
    register: ((key, view) => {
      if (view) views.set(key, view);
      else views.delete(key);
    }) satisfies Register,
    measure: (key: string, height: number) =>
      setHeights((current) => (current[key] === height ? current : { ...current, [key]: height })),
  }));

  const specs = useMemo(() => {
    const spec = (key: string, id: string): BodySpec | null => {
      const height = heights[key];
      const group = findIngredient(id)?.group;
      if (!height || !group) return null;
      return { key, height, substance: substance(id, group), hot: group === "carne", melts: group === "queijo" };
    };
    const base = spec(BASE, bread);
    const lid = spec(LID, bread);
    if (!base || !lid) return null;
    return [base, ...layers.map((layer) => spec(String(layer.uid), layer.id)), lid].filter((entry) => entry !== null);
  }, [bread, heights, layers]);

  const previousBread = useRef(bread);
  useLayoutEffect(() => {
    if (!specs) return;
    stack.sync(specs);
    if (previousBread.current !== bread) stack.hop();
    previousBread.current = bread;
  }, [bread, specs, stack]);

  useEffect(() => {
    // os outros ingredientes vêm quando o navegador estiver à toa
    const queue = ingredients.map((ingredient) => ingredient.id).filter((id) => !initial.includes(id));
    let timer = 0;
    const next = () => {
      const id = queue.shift();
      if (!id) return;
      preloadModel(id);
      timer = window.setTimeout(next, 250);
    };
    timer = window.setTimeout(next, 1500);
    return () => window.clearTimeout(timer);
  }, [initial]);

  useFrame((_, delta) => {
    stack.update(delta);
    for (const body of stack.bodies) {
      const view = views.get(body.key);
      if (!view) continue;
      const { group, instance } = view;
      group.visible = body.delay <= 0;
      group.position.set(body.x, body.y, body.z);
      group.rotation.set(body.tiltX, 0, body.tiltZ);
      const squash = body.squash * 0.85;
      group.scale.set(1 + squash * 0.12, 1 - squash, 1 + squash * 0.12);
      instance.flop.value = body.flop;
      const melt = MathUtils.smoothstep(body.melt, 0, 1);
      for (const mesh of instance.meltable) if (mesh.morphTargetInfluences) mesh.morphTargetInfluences[0] = melt;
    }
  });

  const total = specs ? specs.reduce((sum, spec) => sum + spec.height, 0) : 2;

  return (
    <>
      <CameraRig height={total} />
      <KeyLight height={total} />
      <Turntable reduced={reduced} stack={stack}>
        <Grill reduced={reduced} />
        <LayerModel key={`${BASE}-${bread}`} bodyKey={BASE} id={bread} part="base" {...actions} />
        {layers.map((layer) => (
          <Suspense key={layer.uid} fallback={null}>
            <LayerModel bodyKey={String(layer.uid)} id={layer.id} {...actions} />
          </Suspense>
        ))}
        <LayerModel key={`${LID}-${bread}`} bodyKey={LID} id={bread} part="topo" {...actions} />
      </Turntable>
    </>
  );
}

interface LayerModelProps {
  bodyKey: string;
  id: string;
  part?: string;
  register: Register;
  measure: (key: string, height: number) => void;
}

function LayerModel({ bodyKey, id, part, register, measure }: LayerModelProps) {
  const ref = useRef<Group>(null);
  const scene = useModel(id);
  const source: Object3D = (part && scene.getObjectByName(part)) || scene;
  const instance = useMemo(() => instantiate(source, id), [id, source]);

  useLayoutEffect(() => {
    if (!ref.current) return;
    register(bodyKey, { group: ref.current, instance });
    measure(bodyKey, modelHeight(source));
    return () => {
      register(bodyKey, null);
      instance.dispose();
    };
  }, [bodyKey, instance, measure, register, source]);

  return (
    <group ref={ref} visible={false}>
      <primitive object={instance.object} />
    </group>
  );
}

function KeyLight({ height }: { height: number }) {
  const light = useRef<DirectionalLight>(null);

  useLayoutEffect(() => {
    const camera = light.current?.shadow.camera;
    if (!camera) return;
    const reach = Math.max(2.2, height * 0.75 + 0.6);
    Object.assign(camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 16 });
    camera.updateProjectionMatrix();
  }, [height]);

  return (
    <directionalLight
      ref={light}
      castShadow
      position={[-3.2, 7 + height * 0.5, 4.6]}
      intensity={1.45}
      color="#fff4e6"
      shadow-mapSize={[1024, 1024]}
      shadow-bias={-0.0006}
      shadow-normalBias={0.025}
      shadow-radius={5}
    />
  );
}

function Grill({ reduced }: { reduced: boolean }) {
  const light = useRef<PointLight>(null);
  const scene = useModel(GRILL);

  const { object, embers } = useMemo(() => {
    const object = scene.clone(true);
    const embers: MeshStandardMaterial[] = [];
    object.traverse((node) => {
      if (!(node instanceof Mesh)) return;
      node.receiveShadow = true;
      node.castShadow = node.name === "grade";
      const material = node.material as MeshStandardMaterial;
      if (!material.emissiveMap) return;
      node.material = material.clone();
      embers.push(node.material as MeshStandardMaterial);
    });
    return { object, embers };
  }, [scene]);

  useFrame(({ clock }) => {
    const t = reduced ? 0 : clock.elapsedTime;
    const flicker = 1 + Math.sin(t * 7.3) * 0.07 + Math.sin(t * 13.1 + 1.7) * 0.05 + Math.sin(t * 2.1) * 0.12;
    if (light.current) light.current.intensity = EMBER_LIGHT * flicker;
    embers.forEach((material) => {
      material.emissiveIntensity = 2.6 * flicker;
    });
  });

  return (
    <group rotation={[0, 0.35, 0]}>
      <pointLight ref={light} position={[0, -0.2, 0]} intensity={EMBER_LIGHT} distance={4.5} decay={1.7} color="#ff6a1a" />
      <primitive object={object} />
    </group>
  );
}

interface TurntableProps {
  reduced: boolean;
  stack: Stack;
  children: React.ReactNode;
}

function Turntable({ reduced, stack, children }: TurntableProps) {
  const ref = useRef<Group>(null);
  const element = useThree((state) => state.gl.domElement);
  const drag = useRef({ active: false, mouse: false, x: 0, y: 0, travel: 0, yaw: -0.4, tilt: 0, idleSince: 0 });

  useEffect(() => {
    const state = drag.current;
    const down = (event: PointerEvent) => {
      state.active = true;
      state.mouse = event.pointerType === "mouse";
      state.x = event.clientX;
      state.y = event.clientY;
      state.travel = 0;
    };
    const move = (event: PointerEvent) => {
      if (!state.active) return;
      const dx = event.clientX - state.x;
      const dy = event.clientY - state.y;
      state.travel += Math.abs(dx) + Math.abs(dy);
      state.yaw += dx * 0.012;
      if (state.mouse) state.tilt = MathUtils.clamp(state.tilt + dy * 0.004, -0.12, 0.28);
      state.x = event.clientX;
      state.y = event.clientY;
    };
    const release = (event: PointerEvent) => {
      if (state.active && event.type === "pointerup" && state.travel < 6) stack.press();
      state.active = false;
      state.idleSince = performance.now();
    };
    element.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    return () => {
      element.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
    };
  }, [element, stack]);

  useFrame((_, delta) => {
    const group = ref.current;
    if (!group) return;
    const state = drag.current;
    if (!reduced && !state.active && performance.now() - state.idleSince > 1500) state.yaw += delta * 0.32;
    const ease = Math.min(1, delta * 10);
    group.rotation.y += (state.yaw - group.rotation.y) * ease;
    group.rotation.x += (state.tilt - group.rotation.x) * ease;
    stack.aimFrom(group.rotation.y);
  });

  return <group ref={ref}>{children}</group>;
}

function CameraRig({ height }: { height: number }) {
  const look = useRef(height * 0.42);
  const elevation = 0.25;
  const fovFactor = 2 * Math.tan((30 * Math.PI) / 360);

  useFrame(({ camera, size }, delta) => {
    const aspect = size.width / size.height;
    const distance = Math.max((height + 1.4) / fovFactor, 5.4 / (fovFactor * aspect));
    const ease = Math.min(1, delta * 4);
    look.current += (height * 0.4 - look.current) * ease;
    camera.position.x += (0 - camera.position.x) * ease;
    camera.position.y += (look.current + Math.sin(elevation) * distance - camera.position.y) * ease;
    camera.position.z += (Math.cos(elevation) * distance - camera.position.z) * ease;
    camera.lookAt(0, look.current, 0);
  });

  return null;
}
