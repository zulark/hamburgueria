"use client";

import { useEffect, useRef } from "react";

const ramp = [
  [255, 248, 210],
  [255, 214, 90],
  [255, 150, 30],
  [240, 80, 20],
  [190, 35, 15],
];

const SPRITES = 24;
const SPRITE_SIZE = 64;

function rampColor(t: number) {
  const scaled = t * (ramp.length - 1);
  const index = Math.min(ramp.length - 2, Math.floor(scaled));
  const local = scaled - index;
  return ramp[index].map((value, channel) => Math.round(value + (ramp[index + 1][channel] - value) * local));
}

function makeSprites() {
  return Array.from({ length: SPRITES }, (_, index) => {
    const t = index / (SPRITES - 1);
    const [r, g, b] = rampColor(t);
    const canvas = document.createElement("canvas");
    canvas.width = SPRITE_SIZE;
    canvas.height = SPRITE_SIZE;
    const context = canvas.getContext("2d");
    if (!context) return canvas;
    const half = SPRITE_SIZE / 2;
    const gradient = context.createRadialGradient(half, half, 0, half, half, half);
    const alpha = 1 - t * 0.9;
    gradient.addColorStop(0, `rgba(${r},${g},${b},${0.42 * alpha})`);
    gradient.addColorStop(0.5, `rgba(${r},${g},${b},${0.16 * alpha})`);
    gradient.addColorStop(1, `rgba(${r},${g},${b},0)`);
    context.fillStyle = gradient;
    context.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
    return canvas;
  });
}

function findEmitters(text: HTMLElement, offsetX: number, offsetY: number) {
  const style = getComputedStyle(text);
  const rect = text.getBoundingClientRect();
  const width = Math.ceil(rect.width);
  const height = Math.ceil(rect.height);
  const mask = document.createElement("canvas");
  mask.width = width;
  mask.height = height;
  const context = mask.getContext("2d", { willReadFrequently: true });
  if (!context || width === 0 || height === 0) return [];

  context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  const metrics = context.measureText(text.textContent ?? "");
  const ascent = metrics.fontBoundingBoxAscent;
  const descent = metrics.fontBoundingBoxDescent;
  const baseline = (height - (ascent + descent)) / 2 + ascent;
  context.fillText(text.textContent ?? "", (width - metrics.width) / 2, baseline);

  const pixels = context.getImageData(0, 0, width, height).data;
  const emitters: [number, number][] = [];
  for (let x = 0; x < width; x += 2) {
    for (let y = 0; y < height; y++) {
      if (pixels[(y * width + x) * 4 + 3] > 140) {
        emitters.push([x + offsetX, y + offsetY]);
        break;
      }
    }
  }
  return emitters;
}

export function FireText({ children }: { children: React.ReactNode }) {
  const wrapper = useRef<HTMLSpanElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const host = wrapper.current;
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!host || !canvas || !context || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const sprites = makeSprites();
    const max = 1400;
    const px = new Float32Array(max);
    const py = new Float32Array(max);
    const vy = new Float32Array(max);
    const size = new Float32Array(max);
    const life = new Float32Array(max);
    const span = new Float32Array(max);
    const seed = new Float32Array(max);
    let count = 0;
    let emitters: [number, number][] = [];
    let fontSize = 16;
    let frame = 0;
    let last = 0;
    let visible = false;
    let budget = 0;
    let quality = 1;
    let cost = 0;
    let ready = false;

    const measure = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const box = canvas.getBoundingClientRect();
      const textBox = host.getBoundingClientRect();
      canvas.width = Math.round(box.width * dpr);
      canvas.height = Math.round(box.height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      fontSize = parseFloat(getComputedStyle(host).fontSize);
      const text = host.firstElementChild instanceof HTMLElement ? host.firstElementChild : host;
      emitters = findEmitters(text, textBox.left - box.left, textBox.top - box.top);
      count = 0;
    };

    const spawn = () => {
      if (count >= max || emitters.length === 0) return;
      const [x, y] = emitters[Math.floor(Math.random() * emitters.length)];
      px[count] = x + (Math.random() - 0.5) * fontSize * 0.04;
      py[count] = y + fontSize * 0.1;
      vy[count] = -fontSize * (0.55 + Math.random() * 0.7);
      size[count] = fontSize * (0.06 + Math.random() * 0.08);
      life[count] = 0;
      span[count] = 0.45 + Math.random() * 0.5;
      seed[count] = Math.random() * 100;
      count++;
    };

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      const began = performance.now();
      budget += emitters.length * 4 * quality * dt;
      while (budget >= 1) {
        spawn();
        budget--;
      }

      context.clearRect(0, 0, canvas.width, canvas.height);
      context.globalCompositeOperation = "lighter";
      for (let index = 0; index < count; index++) {
        life[index] += dt / span[index];
        if (life[index] >= 1) {
          count--;
          px[index] = px[count];
          py[index] = py[count];
          vy[index] = vy[count];
          size[index] = size[count];
          life[index] = life[count];
          span[index] = span[count];
          seed[index] = seed[count];
          index--;
          continue;
        }
        const t = life[index];
        py[index] += vy[index] * dt;
        const sway = Math.sin(now / 180 + seed[index] + py[index] / (fontSize * 0.2)) * fontSize * 0.06 * t;
        const radius = size[index] * (1 - t * 0.6);
        const sprite = sprites[Math.min(SPRITES - 1, Math.floor(t * SPRITES))];
        context.drawImage(sprite, px[index] + sway - radius, py[index] - radius * 1.8, radius * 2, radius * 3.6);
      }

      cost = cost * 0.9 + (performance.now() - began) * 0.1;
      if (cost > 6) quality = Math.max(0.12, quality * 0.92);
      else if (cost < 3) quality = Math.min(1, quality * 1.01);
    };

    const start = () => {
      if (frame || !ready) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };

    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
      else stop();
    });
    const resize = new ResizeObserver(() => measure());

    let idle = 0;
    const begin = () => {
      idle = window.requestIdleCallback ? window.requestIdleCallback(go, { timeout: 2500 }) : window.setTimeout(go, 1200);
    };
    const go = () =>
      document.fonts.ready.then(() => {
        ready = true;
        measure();
        resize.observe(host);
        visibility.observe(canvas);
      });

    if (document.readyState === "complete") begin();
    else window.addEventListener("load", begin, { once: true });

    return () => {
      window.removeEventListener("load", begin);
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
      stop();
      visibility.disconnect();
      resize.disconnect();
    };
  }, []);

  return (
    <span ref={wrapper} className="relative isolate inline-block">
      {children}
      <span aria-hidden className="pointer-events-none absolute -inset-x-6 -top-full bottom-0 -z-10">
        <canvas ref={canvasRef} className="block size-full" />
      </span>
    </span>
  );
}
