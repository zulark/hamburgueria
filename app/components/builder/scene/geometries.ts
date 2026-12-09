import {
  BoxGeometry,
  BufferGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  LatheGeometry,
  RingGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector2,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { findIngredient } from "@/app/lib/builder";

export interface Part {
  geometry: BufferGeometry;
  color: string;
  doubleSided?: boolean;
}

export interface IngredientModel {
  height: number;
  parts: Part[];
}

const crumbColors: Record<string, string> = {
  brioche: "#f6dca6",
  australiano: "#9a5c38",
  "sem-gluten": "#f3e2bb",
};

export function random(seed: number) {
  let value = seed;
  return () => {
    value = (value + 0x6d2b79f5) | 0;
    let t = Math.imul(value ^ (value >>> 15), 1 | value);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function wobble(seed: number, amount: number, frequencies = [5, 11, 23]) {
  const rand = random(seed);
  const phases = frequencies.map(() => rand() * Math.PI * 2);
  const weights = [0.55, 0.3, 0.15];
  return (angle: number) =>
    1 + amount * frequencies.reduce((sum, frequency, index) => sum + Math.sin(angle * frequency + phases[index]) * weights[index], 0);
}

function sitOnFloor(geometry: BufferGeometry) {
  geometry.computeBoundingBox();
  geometry.translate(0, -(geometry.boundingBox?.min.y ?? 0), 0);
  return geometry;
}

function irregularDisc(radius: number, height: number, seed: number, amount: number, frequencies?: number[]) {
  const geometry = new CylinderGeometry(radius, radius * 0.97, height, 72, 1);
  const edge = wobble(seed, amount, frequencies);
  const position = geometry.attributes.position;
  for (let index = 0; index < position.count; index++) {
    const x = position.getX(index);
    const z = position.getZ(index);
    if (Math.hypot(x, z) < 0.001) continue;
    const factor = edge(Math.atan2(z, x));
    position.setXYZ(index, x * factor, position.getY(index), z * factor);
  }
  geometry.computeVertexNormals();
  return sitOnFloor(geometry);
}

function grillMarks(radius: number, height: number) {
  const bars = [-0.6, -0.2, 0.2, 0.6].map((offset) => {
    const length = 2 * Math.sqrt(radius ** 2 - offset ** 2) * 0.86;
    const bar = new BoxGeometry(length, 0.014, 0.1);
    bar.translate(0, height + 0.006, offset);
    return bar;
  });
  return mergeGeometries(bars).rotateY(0.55);
}

function bunBottom(): BufferGeometry {
  const profile = [
    [0, 0],
    [1.15, 0],
    [1.27, 0.05],
    [1.32, 0.18],
    [1.3, 0.32],
    [1.22, 0.4],
    [0, 0.4],
  ].map(([x, y]) => new Vector2(x, y));
  return new LatheGeometry(profile, 64);
}

function bunTop(): BufferGeometry {
  const profile = [new Vector2(0, 0), new Vector2(1.2, 0), new Vector2(1.3, 0.06)];
  for (let step = 0; step <= 12; step++) {
    const angle = (step / 12) * (Math.PI / 2);
    profile.push(new Vector2(Math.max(1.32 * Math.cos(angle), 0.0001), 0.12 + 0.72 * Math.sin(angle)));
  }
  return new LatheGeometry(profile, 64);
}

function sesame(seed: number) {
  const rand = random(seed);
  const seeds: BufferGeometry[] = [];
  for (let index = 0; index < 26; index++) {
    const angle = rand() * Math.PI * 2;
    const t = 0.15 + rand() * 0.65;
    const radius = 1.32 * Math.sin(t * (Math.PI / 2));
    const height = 0.12 + 0.72 * Math.cos(t * (Math.PI / 2));
    const grain = new SphereGeometry(0.045, 6, 4);
    grain.scale(1.6, 0.6, 1);
    grain.rotateY(rand() * Math.PI);
    grain.rotateZ(-t * 1.2);
    grain.rotateY(-angle);
    grain.translate(Math.cos(angle) * radius, height, Math.sin(angle) * radius);
    seeds.push(grain);
  }
  return mergeGeometries(seeds);
}

function cheese(): BufferGeometry {
  const geometry = new BoxGeometry(2.5, 0.05, 2.5, 28, 1, 28);
  geometry.rotateY(Math.PI / 4);
  const position = geometry.attributes.position;
  for (let index = 0; index < position.count; index++) {
    const x = position.getX(index);
    const z = position.getZ(index);
    const distance = Math.hypot(x, z);
    const droop = distance > 1.2 ? (distance - 1.2) ** 2 * 0.75 : 0;
    position.setY(index, position.getY(index) - droop);
  }
  geometry.computeVertexNormals();
  return geometry.translate(0, 0.025, 0);
}

function bacon(): BufferGeometry {
  const strips = [
    { z: -0.32, angle: 0.25, phase: 0 },
    { z: 0.3, angle: -0.2, phase: 1.7 },
  ].map(({ z, angle, phase }) => {
    const strip = new BoxGeometry(2.8, 0.05, 0.46, 48, 1, 2);
    const position = strip.attributes.position;
    for (let index = 0; index < position.count; index++) {
      const x = position.getX(index);
      position.setY(index, position.getY(index) + Math.sin(x * 4.2 + phase) * 0.045);
      position.setZ(index, position.getZ(index) + Math.sin(x * 1.3 + phase) * 0.08);
    }
    strip.computeVertexNormals();
    strip.rotateY(angle);
    strip.translate(0, 0, z);
    return strip;
  });
  return sitOnFloor(mergeGeometries(strips));
}

function scatter(count: number, seed: number, spread: number, make: (rand: () => number) => BufferGeometry) {
  const rand = random(seed);
  const pieces: BufferGeometry[] = [];
  for (let index = 0; index < count; index++) {
    const piece = make(rand);
    const angle = rand() * Math.PI * 2;
    const radius = Math.sqrt(rand()) * spread;
    piece.rotateY(rand() * Math.PI * 2);
    piece.translate(Math.cos(angle) * radius, rand() * 0.05, Math.sin(angle) * radius);
    pieces.push(piece);
  }
  return sitOnFloor(mergeGeometries(pieces));
}

function onionStrands(seed: number) {
  return scatter(16, seed, 1.12, (rand) => {
    const strand = new TorusGeometry(0.18 + rand() * 0.22, 0.045, 6, 24, Math.PI * (0.8 + rand()));
    strand.rotateX(Math.PI / 2);
    return strand;
  });
}

function crispyOnion(seed: number) {
  return scatter(40, seed, 1.28, (rand) => {
    const bit = new DodecahedronGeometry(0.08 + rand() * 0.06);
    bit.scale(1.4, 0.55, 1);
    return bit;
  });
}

function rings(seed: number, count: number, radius: number, tube: number, spread: number) {
  return scatter(count, seed, spread, () => {
    const ring = new TorusGeometry(radius, tube, 8, 20);
    ring.rotateX(Math.PI / 2);
    return ring;
  });
}

function pickles() {
  const slices: BufferGeometry[] = [];
  const spots = [[0, 0], ...Array.from({ length: 6 }, (_, index) => [Math.cos((index / 6) * Math.PI * 2) * 0.72, Math.sin((index / 6) * Math.PI * 2) * 0.72])];
  spots.forEach(([x, z], index) => {
    const slice = irregularDisc(0.32, 0.05, 40 + index, 0.05);
    slice.rotateZ(Math.sin(index * 2.1) * 0.06);
    slice.translate(x, (index % 2) * 0.02, z);
    slices.push(slice);
  });
  return sitOnFloor(mergeGeometries(slices));
}

function lettuce(seed: number) {
  const geometry = new RingGeometry(0.01, 1.55, 96, 8);
  geometry.rotateX(-Math.PI / 2);
  const rand = random(seed);
  const phase = rand() * Math.PI * 2;
  const edge = wobble(seed, 0.08, [7, 13, 29]);
  const position = geometry.attributes.position;
  for (let index = 0; index < position.count; index++) {
    const x = position.getX(index);
    const z = position.getZ(index);
    const radius = Math.hypot(x, z);
    const angle = Math.atan2(z, x);
    const reach = (radius / 1.55) ** 2;
    const factor = edge(angle);
    position.setXYZ(
      index,
      x * factor,
      Math.sin(angle * 9 + phase) * 0.07 * reach + Math.sin(angle * 23) * 0.025 * reach - reach * 0.06,
      z * factor,
    );
  }
  geometry.computeVertexNormals();
  return geometry;
}

function tomatoes() {
  const slices = [
    { x: -0.42, z: -0.1, seed: 7 },
    { x: 0.45, z: 0.12, seed: 9 },
  ].map(({ x, z, seed }) => {
    const slice = irregularDisc(0.78, 0.15, seed, 0.03);
    slice.translate(x, 0, z);
    return slice;
  });
  return sitOnFloor(mergeGeometries(slices));
}

function yolk() {
  const geometry = new SphereGeometry(0.48, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  geometry.scale(1, 0.55, 1);
  geometry.translate(0.18, 0.05, -0.1);
  return geometry;
}

function build(id: string, color: string): IngredientModel {
  switch (id) {
    case "blend":
      return {
        height: 0.44,
        parts: [
          { geometry: irregularDisc(1.26, 0.44, 3, 0.035), color },
          { geometry: grillMarks(1.22, 0.44), color: "#24140c" },
        ],
      };
    case "grao-de-bico":
      return {
        height: 0.4,
        parts: [
          { geometry: irregularDisc(1.22, 0.4, 5, 0.03), color },
          { geometry: grillMarks(1.18, 0.4), color: "#5a3a1a" },
        ],
      };
    case "cheddar":
    case "prato":
    case "pepper-jack":
      return { height: 0.05, parts: [{ geometry: cheese(), color }] };
    case "bacon":
      return { height: 0.12, parts: [{ geometry: bacon(), color }] };
    case "cebola-caramelizada":
      return { height: 0.12, parts: [{ geometry: onionStrands(11), color }] };
    case "cebola-crispy":
      return { height: 0.14, parts: [{ geometry: crispyOnion(13), color }] };
    case "picles":
      return { height: 0.07, parts: [{ geometry: pickles(), color }] };
    case "alface":
      return { height: 0.1, parts: [{ geometry: lettuce(17), color, doubleSided: true }] };
    case "tomate":
      return { height: 0.15, parts: [{ geometry: tomatoes(), color }] };
    case "jalapeno":
      return { height: 0.1, parts: [{ geometry: rings(19, 11, 0.2, 0.055, 1.18), color }] };
    case "ovo":
      return {
        height: 0.14,
        parts: [
          { geometry: irregularDisc(1.35, 0.06, 23, 0.12, [3, 7, 13]), color },
          { geometry: yolk(), color: "#f5a316" },
        ],
      };
    default:
      return { height: 0.06, parts: [{ geometry: irregularDisc(1.34, 0.06, 29, 0.07, [6, 14, 31]), color }] };
  }
}

const cache = new Map<string, IngredientModel>();

export function ingredientModel(id: string): IngredientModel {
  const cached = cache.get(id);
  if (cached) return cached;
  const model = build(id, findIngredient(id)?.color ?? "#cccccc");
  cache.set(id, model);
  return model;
}

const buns = new Map<string, { bottom: IngredientModel; top: IngredientModel }>();

export function bunModels(bread: string) {
  const cached = buns.get(bread);
  if (cached) return cached;
  const color = findIngredient(bread)?.color ?? "#e0953f";
  const crumbDisc = new CylinderGeometry(1.2, 1.2, 0.01, 64).translate(0, 0.4, 0);
  const topParts: Part[] = [{ geometry: bunTop(), color }];
  if (bread === "brioche") topParts.push({ geometry: sesame(31), color: "#fbf0d4" });
  const models = {
    bottom: { height: 0.4, parts: [{ geometry: bunBottom(), color }, { geometry: crumbDisc, color: crumbColors[bread] ?? "#f6dca6" }] },
    top: { height: 0.84, parts: topParts },
  };
  buns.set(bread, models);
  return models;
}
