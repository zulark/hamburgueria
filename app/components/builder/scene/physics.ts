import type { IngredientGroupId } from "@/app/types/builder";

export const GRAVITY = 22;
const STEP = 1 / 600;
const MAX_FRAME = 1 / 20;
const REACH = 2.9;
const THROW_TIME = 0.34;
const HEADROOM = 0.85;
/** Mola que traz cada camada para o eixo, como a mão de quem monta. */
const AIM = 12;
const LIFT_TIME = 0.3;
const MAX_ESCAPE = 3;
const OPEN = 0.36;

export const BASE = "base";
export const LID = "tampa";

export interface Substance {
  mass: number;
  /** Força para achatar: carne resiste, alface cede. */
  stiffness: number;
  /** 0 a 1: quanto da energia do impacto some em cada contato. */
  damping: number;
  /** Resistência do ar. Folha plana cai mais devagar que carne. */
  drag: number;
  /** Quanto as bordas soltas balançam. */
  flop: number;
}

const defaults: Record<IngredientGroupId, Substance> = {
  pao: { mass: 0.8, stiffness: 2400, damping: 0.3, drag: 0.1, flop: 0 },
  carne: { mass: 1.6, stiffness: 7000, damping: 0.5, drag: 0, flop: 0 },
  queijo: { mass: 0.2, stiffness: 5000, damping: 0.8, drag: 0.5, flop: 0.55 },
  extras: { mass: 0.3, stiffness: 1200, damping: 0.6, drag: 0.4, flop: 0.3 },
  molho: { mass: 0.25, stiffness: 5000, damping: 0.95, drag: 0, flop: 0.3 },
};

const overrides: Record<string, Partial<Substance>> = {
  bacon: { mass: 0.3, stiffness: 900, damping: 0.45, flop: 0.6 },
  "cebola-caramelizada": { stiffness: 600, damping: 0.9, flop: 0.25 },
  "cebola-crispy": { mass: 0.2, stiffness: 1100, damping: 0.5, flop: 0.1 },
  picles: { stiffness: 2600, flop: 0.1 },
  alface: { mass: 0.12, stiffness: 320, damping: 0.5, drag: 1.6, flop: 1 },
  tomate: { mass: 0.6, stiffness: 3200, damping: 0.45, flop: 0 },
  jalapeno: { stiffness: 2200, flop: 0 },
  ovo: { mass: 0.45, stiffness: 1500, damping: 0.7, flop: 0.6 },
};

export function substance(id: string, group: IngredientGroupId): Substance {
  return { ...defaults[group], ...overrides[id] };
}

export interface BodySpec {
  key: string;
  height: number;
  substance: Substance;
  hot?: boolean;
  melts?: boolean;
}

export interface Body extends BodySpec {
  y: number;
  vy: number;
  x: number;
  z: number;
  vx: number;
  vz: number;
  tiltX: number;
  tiltZ: number;
  spinX: number;
  spinZ: number;
  /** Quanto a espessura está comprimida, de 0 a 1. */
  squash: number;
  flop: number;
  vFlop: number;
  melt: number;
  touching: boolean;
  delay: number;
  lift: { from: number; to: number; time: number; swing: number } | null;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/**
 * Pilha de camadas como cadeia de massas e molas. Cada camada é um corpo com peso próprio que só empurra a vizinha
 * quando encosta nela, então o impacto desce até o pão de baixo e o peso de cima achata o que é mole.
 */
export class Stack {
  bodies: Body[] = [];
  /** Giro atual do prato, para a camada nova sempre entrar pelo lado da tela. */
  private yaw = 0;
  private accumulator = 0;
  private side = 1;
  private started = false;

  private readonly reduced: boolean;

  constructor(reduced = false) {
    this.reduced = reduced;
  }

  get(key: string) {
    return this.bodies.find((body) => body.key === key);
  }

  /** Alinha os corpos com a receita: de baixo para cima, incluindo os dois pães. */
  sync(specs: BodySpec[]) {
    const before = this.bodies.map((body) => body.key);
    const known = new Map(this.bodies.map((body) => [body.key, body]));
    const intro = !this.started;
    const fresh: Body[] = [];

    this.bodies = specs.map((spec) => {
      const body = known.get(spec.key);
      if (body) return Object.assign(body, spec);
      const created = makeBody(spec);
      fresh.push(created);
      return created;
    });
    this.started = this.started || specs.length > 0;

    if (this.reduced) {
      this.bodies.forEach((body, index) => Object.assign(body, makeBody(body), { y: this.restHeight(index), melt: body.melt }));
      for (let time = 0; time < 1.5; time += STEP) this.step(STEP);
      this.bodies.forEach((body) => {
        if (body.melts && this.heated(this.bodies.indexOf(body))) body.melt = 1;
      });
      return;
    }

    if (intro) {
      this.bodies.forEach((body, index) => {
        if (index === 0) return;
        body.y = this.restHeight(index) + 1.8 + index * 0.65;
        body.spinX = Math.sin(index * 2.3) * 0.7;
        body.spinZ = Math.cos(index * 1.7) * 0.7;
      });
      return;
    }

    this.reorder(before);
    fresh.forEach((body, index) => {
      body.delay = 0.02 + index * 0.13;
      this.throwIn(body);
    });
  }

  /** Aperto de mão: empurra o pão de cima. */
  press() {
    const lid = this.get(LID);
    if (lid?.touching && !this.reduced) lid.vy = -5.5;
  }

  /** Pulinho do pão de cima, usado quando o pão é trocado. */
  hop(height = 0.45) {
    const lid = this.get(LID);
    if (!lid || this.reduced) return;
    lid.vy = Math.max(lid.vy, Math.sqrt(2 * GRAVITY * height));
    lid.spinX += 1.4;
    lid.spinZ -= 1;
  }

  aimFrom(yaw: number) {
    this.yaw = yaw;
  }

  update(delta: number) {
    if (this.reduced) return;
    this.accumulator += Math.min(delta, MAX_FRAME);
    while (this.accumulator >= STEP) {
      this.step(STEP);
      this.accumulator -= STEP;
    }
  }

  restHeight(index: number) {
    return this.bodies.slice(0, index).reduce((sum, body) => sum + body.height, 0);
  }

  private throwIn(body: Body) {
    const index = this.bodies.indexOf(body);
    const angle = (this.side > 0 ? 0.2 : Math.PI - 0.2) - this.yaw;
    this.side *= -1;
    const start = this.restHeight(index) + 0.45;
    body.x = Math.cos(angle) * REACH;
    body.z = Math.sin(angle) * REACH;
    body.y = start;
    body.vy = GRAVITY * THROW_TIME * 0.5 - 0.45 / THROW_TIME;
    if (body.melts) body.flop = OPEN;
    body.tiltZ = Math.cos(angle) * 0.5;
    body.tiltX = -Math.sin(angle) * 0.5;
    body.spinZ = -body.tiltZ / THROW_TIME;
    body.spinX = -body.tiltX / THROW_TIME;
  }

  /** Abre espaço para a camada que está chegando: tudo o que fica acima salta. */
  private makeRoom(body: Body) {
    const index = this.bodies.indexOf(body);
    const goal = this.restHeight(index) + body.height + HEADROOM;
    this.bodies.slice(index + 1).forEach((above, order) => {
      if (above.delay > 0 || above.lift) return;
      const rise = Math.max(0.1, goal + order * 0.12 - Math.min(above.y, goal));
      above.vy = Math.max(above.vy, Math.sqrt(2 * GRAVITY * rise));
      above.spinX += Math.sin(index * 1.9 + order) * 1.3;
      above.spinZ += Math.cos(index * 2.7 + order) * 1.3;
      above.touching = false;
    });
  }

  /** Troca de lugar: a pilha se abre, a camada sai de lado, volta no lugar novo e tudo cai de novo. */
  private reorder(before: string[]) {
    const kept = this.bodies.filter((body) => before.includes(body.key));
    const old = before.filter((key) => kept.some((body) => body.key === key));
    const shifts = kept.map((body, index) => Math.abs(index - old.indexOf(body.key)));
    const largest = Math.max(0, ...shifts);
    if (largest === 0) return;
    const first = shifts.findIndex((shift) => shift > 0);
    const moved = kept[shifts.indexOf(largest)];
    kept.slice(first).forEach((body, order) => {
      const to = this.restHeight(this.bodies.indexOf(body)) + 0.16 * (order + 1);
      body.lift = { from: body.y, to, time: 0, swing: body === moved ? 2.5 : 0 };
      body.touching = false;
    });
  }

  private heated(index: number): boolean {
    return [this.bodies[index - 1], this.bodies[index + 1]].some((near) => near && (near.hot || (near.melts && near.melt > 0.5)));
  }

  private step(dt: number) {
    for (const body of this.bodies) {
      if (body.delay > 0) {
        body.delay -= dt;
        if (body.delay <= 0) this.makeRoom(body);
      }
      if (body.lift) advanceLift(body, dt);
    }
    const active = this.bodies.filter((body) => body.delay <= 0);
    const base = active[0];
    if (!base) return;

    const count = active.length;
    const carried = new Float64Array(count);
    for (let index = count - 2; index >= 0; index--) {
      const above = active[index + 1];
      carried[index] = above.touching ? carried[index + 1] + above.substance.mass : 0;
    }
    const force = new Float64Array(count);
    const pushX = new Float64Array(count);
    const pushZ = new Float64Array(count);

    for (let index = 0; index < count; index++) {
      const lower = active[index];
      const upper = active[index + 1];
      let squash = 0;
      if (upper && !lower.lift && !upper.lift) {
        const apart = Math.hypot(upper.x - lower.x, upper.z - lower.z);
        const depth = lower.height - (upper.y - lower.y);
        const hit = depth > 0 && apart < 1.3;
        if (hit) {
          const { stiffness, damping } = lower.substance;
          const reduced = (lower.substance.mass * upper.substance.mass) / (lower.substance.mass + upper.substance.mass);
          const ratio = clamp(depth / lower.height, 0, 1);
          const spring = stiffness * (1 + 3 * ratio * ratio) * depth;
          // o teto evita que uma folha leve entre dois pesos deixe a conta instável
          const lightest = Math.min(lower.substance.mass, upper.substance.mass);
          const resist = Math.min(2 * damping * Math.sqrt(stiffness * Math.max(reduced, carried[index])), (0.35 * lightest) / dt);
          // quem já entra sobreposto é afastado com calma, sem virar foguete
          const escaping = upper.vy - lower.vy > MAX_ESCAPE;
          const push = escaping ? 0 : Math.max(0, spring + resist * (lower.vy - upper.vy));
          force[index + 1] += push;
          force[index] -= push;
          squash = ratio;

          // atrito: a de cima arrasta a de baixo, no deslize
          const grip = 160 * reduced;
          const drag = 14 * reduced;
          const fx = grip * (upper.x - lower.x) + drag * (upper.vx - lower.vx);
          const fz = grip * (upper.z - lower.z) + drag * (upper.vz - lower.vz);
          pushX[index + 1] -= fx;
          pushX[index] += fx;
          pushZ[index + 1] -= fz;
          pushZ[index] += fz;

          if (!upper.touching) {
            const impact = clamp(lower.vy - upper.vy, 0, 9);
            upper.spinX += Math.sin(index * 3.1 + impact) * impact * 0.12;
            upper.spinZ += Math.cos(index * 2.3 + impact) * impact * 0.12;
          }
        }
        upper.touching = hit;
      }
      if (index === count - 1) squash = clamp(force[index] / (lower.substance.stiffness * lower.height), 0, 0.3);
      lower.squash += (squash - lower.squash) * Math.min(1, dt * (squash > lower.squash ? 90 : 30));
    }

    for (let index = 0; index < count; index++) {
      const body = active[index];
      if (index === 0) {
        body.y = body.x = body.z = 0;
        body.vy = body.vx = body.vz = 0;
        body.touching = true;
        continue;
      }
      if (body.lift) continue;
      const { mass, drag, flop } = body.substance;
      const ay = force[index] / mass - GRAVITY - drag * body.vy * Math.abs(body.vy) * 0.6;
      body.vy += ay * dt;
      if (body.touching) body.vy *= 1 - dt * 3;
      body.y += body.vy * dt;
      const aim = body.touching ? AIM * 0.6 : AIM;
      const brake = body.touching ? aim * 0.7 : aim * 2;
      body.vx += (pushX[index] / mass - aim * aim * body.x - brake * body.vx) * dt;
      body.vz += (pushZ[index] / mass - aim * aim * body.z - brake * body.vz) * dt;
      body.x += body.vx * dt;
      body.z += body.vz * dt;

      const hold = body.touching ? 420 : 6;
      const settle = body.touching ? 13 : 0.6;
      body.spinX += (-hold * body.tiltX - settle * body.spinX) * dt;
      body.spinZ += (-hold * body.tiltZ - settle * body.spinZ) * dt;
      body.tiltX = clamp(body.tiltX + body.spinX * dt, -0.6, 0.6);
      body.tiltZ = clamp(body.tiltZ + body.spinZ * dt, -0.6, 0.6);

      const lower = active[index - 1];
      const gap = Math.max(0, body.y - lower.y - lower.height);
      if (!lower.lift && Math.hypot(body.x - lower.x, body.z - lower.z) < 1.3) leanOn(body, lower, gap);

      if (flop > 0) {
        // no referencial da camada, a borda solta sente o contrário da aceleração
        const soft = 1 - body.melt * 0.7;
        // no ar, a fatia de queijo frio abre as pontas; no contato elas caem em volta da carne
        const loose = body.melts && !body.touching ? OPEN * (1 - body.melt) : 0;
        const felt = clamp(ay + (body.touching ? 0 : GRAVITY), -900, 900);
        body.vFlop += (-felt * flop * soft * 0.22 - body.vy * drag * 9 - 340 * (body.flop - loose) - 9 * body.vFlop) * dt;
        // para baixo a borda só vai até encostar no que está embaixo
        body.flop = clamp(body.flop + body.vFlop * dt, -Math.min(0.28, gap + (body.melts ? 0.02 : 0.12)), OPEN);
      }
      if (body.melts && body.touching && body.melt < 1 && this.heated(this.bodies.indexOf(body))) {
        body.melt = Math.min(1, body.melt + dt / 2.4);
      }
    }
  }
}

/** A borda bate antes do centro: a inclinação só vai até onde cabe no vão, senão uma camada atravessa a outra. */
function leanOn(body: Body, lower: Body, gap: number) {
  const x = body.tiltX - lower.tiltX;
  const z = body.tiltZ - lower.tiltZ;
  const lean = Math.hypot(x, z);
  const room = gap / 1.25 + 0.02;
  if (lean <= room) return;
  const keep = room / lean;
  body.tiltX = lower.tiltX + x * keep;
  body.tiltZ = lower.tiltZ + z * keep;
  body.spinX *= keep;
  body.spinZ *= keep;
}

function makeBody(spec: BodySpec): Body {
  return {
    ...spec,
    y: 0,
    vy: 0,
    x: 0,
    z: 0,
    vx: 0,
    vz: 0,
    tiltX: 0,
    tiltZ: 0,
    spinX: 0,
    spinZ: 0,
    squash: 0,
    flop: 0,
    vFlop: 0,
    melt: 0,
    touching: false,
    delay: 0,
    lift: null,
  };
}

function advanceLift(body: Body, dt: number) {
  const lift = body.lift;
  if (!lift) return;
  lift.time += dt;
  const t = Math.min(1, lift.time / LIFT_TIME);
  const ease = t * t * (3 - 2 * t);
  body.y = lift.from + (lift.to - lift.from) * ease;
  body.x = Math.sin(t * Math.PI) * lift.swing;
  body.vy = body.vx = 0;
  body.squash *= 1 - dt * 20;
  if (t === 1) body.lift = null;
}
