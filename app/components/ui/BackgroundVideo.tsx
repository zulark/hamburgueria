"use client";

import { useEffect, useRef } from "react";
import { asset } from "@/app/lib/paths";

interface VideoSource {
  src: string;
  media?: string;
}

interface BackgroundVideoProps {
  sources: VideoSource[];
  poster: string;
  className?: string;
}

export function BackgroundVideo({ sources, poster, className }: BackgroundVideoProps) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let observer: IntersectionObserver | undefined;
    const start = () => {
      observer = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) video.play().catch(() => {});
        else video.pause();
      });
      observer.observe(video);
    };

    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });

    return () => {
      window.removeEventListener("load", start);
      observer?.disconnect();
    };
  }, []);

  return (
    <video ref={ref} muted loop playsInline preload="none" poster={asset(poster)} aria-hidden className={className}>
      {sources.map((source) => (
        <source key={source.src} src={asset(source.src)} media={source.media} type="video/mp4" />
      ))}
    </video>
  );
}
