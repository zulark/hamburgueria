"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Layer } from "@/app/lib/builder";
import { asset } from "@/app/lib/paths";

const BurgerScene = dynamic(() => import("./scene/BurgerScene"), {
  ssr: false,
  loading: () => <Message>Esquentando a chapa…</Message>,
});

let webglSupport: boolean | undefined;

function supportsWebGL() {
  if (webglSupport === undefined) {
    try {
      const canvas = document.createElement("canvas");
      webglSupport = Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
    } catch {
      webglSupport = false;
    }
  }
  return webglSupport;
}

const noopSubscribe = () => () => {};

interface BurgerStageProps {
  bread: string;
  layers: Layer[];
}

export function BurgerStage({ bread, layers }: BurgerStageProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [visible, setVisible] = useState(false);
  const webgl = useSyncExternalStore(noopSubscribe, supportsWebGL, () => true);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const preload = new IntersectionObserver(([entry]) => entry.isIntersecting && setNear(true), { rootMargin: "600px 0px" });
    const onScreen = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    preload.observe(element);
    onScreen.observe(element);
    return () => {
      preload.disconnect();
      onScreen.disconnect();
    };
  }, []);

  return (
    <div ref={ref} className="relative size-full">
      {!webgl ? (
        <div className="flex size-full flex-col items-center justify-center gap-4 p-6">
          <Image src={asset("/images/hero.webp")} alt="" width={1400} height={1209} sizes="20rem" className="h-auto w-3/4 max-w-xs" />
          <p className="text-center text-sm text-char/60">Sem 3D por aqui, mas a lista monta igual.</p>
        </div>
      ) : near ? (
        <BurgerScene bread={bread} layers={layers} active={visible} />
      ) : (
        <Message>Esquentando a chapa…</Message>
      )}
      {webgl && near && (
        <p className="pointer-events-none absolute right-4 top-3 text-xs text-char/50">Arrasta pro lado pra girar</p>
      )}
    </div>
  );
}

function Message({ children }: { children: React.ReactNode }) {
  return <div className="flex size-full items-center justify-center text-char/50">{children}</div>;
}
