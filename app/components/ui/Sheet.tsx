"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/app/lib/cn";

const sides = {
  center: "sm:m-auto sm:max-w-lg sm:rounded-3xl",
  right:
    "sm:my-0 sm:ml-auto sm:mr-0 sm:h-full sm:max-h-none sm:max-w-md sm:rounded-tr-none sm:rounded-l-3xl sm:open:animate-drawer-in",
};

interface SheetProps {
  open: boolean;
  onClose: () => void;
  labelledBy: string;
  side?: keyof typeof sides;
  children: React.ReactNode;
}

export function Sheet({ open, onClose, labelledBy, side = "center", children }: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      dialog.focus();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(event) => event.target === event.currentTarget && onClose()}
      aria-labelledby={labelledBy}
      tabIndex={-1}
      className={cn(
        "mt-auto w-full outline-none max-w-full overflow-hidden rounded-t-3xl bg-paper text-char backdrop:animate-fade-in backdrop:bg-char/70 open:flex open:animate-sheet-in open:flex-col",
        sides[side],
      )}
    >
      {open && children}
    </dialog>
  );
}

export function CloseButton({ onClick, className }: { onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Fechar"
      className={cn("flex size-10 items-center justify-center rounded-full transition", className)}
    >
      <svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2.5}>
        <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
      </svg>
    </button>
  );
}
