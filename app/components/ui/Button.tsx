import Link from "next/link";
import { cn } from "@/app/lib/cn";

type Variant = "solid" | "outline" | "mustard";

const base =
  "inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-base font-bold transition active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current hover:cursor-pointer";

const variants: Record<Variant, string> = {
  solid: "bg-char text-paper hover:bg-ketchup",
  outline: "border-2 border-current hover:bg-char hover:text-paper hover:border-char",
  mustard: "bg-mustard text-char hover:bg-paper",
};

export function buttonStyles(variant: Variant = "solid", className?: string) {
  return cn(base, variants[variant], className);
}

interface ButtonProps extends React.ComponentProps<"button"> {
  variant?: Variant;
}

export function Button({ variant, className, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={buttonStyles(variant, className)} {...props} />;
}

interface ButtonLinkProps extends React.ComponentProps<typeof Link> {
  variant?: Variant;
}

export function ButtonLink({ variant, className, ...props }: ButtonLinkProps) {
  return <Link className={buttonStyles(variant, className)} {...props} />;
}
