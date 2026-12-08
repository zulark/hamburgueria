import { cn } from "@/app/lib/cn";

const sparks = Array.from({ length: 22 }, (_, index) => ({
  left: (index * 37 + 11) % 100,
  delay: (index * 0.83) % 6,
  duration: 4.5 + ((index * 1.7) % 4),
  size: 2 + (index % 3),
  drift: ((index * 29) % 80) - 40,
}));

export function Embers({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0 overflow-clip motion-reduce:hidden", className)}>
      {sparks.map((spark, index) => (
        <span
          key={index}
          className="absolute bottom-0 animate-ember rounded-full bg-ember opacity-0 shadow-ember"
          style={
            {
              left: `${spark.left}%`,
              width: spark.size,
              height: spark.size,
              animationDelay: `${spark.delay}s`,
              animationDuration: `${spark.duration}s`,
              "--drift": `${spark.drift}px`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
