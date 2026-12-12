import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-2xl border bg-paper p-6 shadow-sm shadow-forest/5",
        className,
      )}
      {...props}
    />
  );
}
