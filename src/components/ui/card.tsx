import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

type CardProps = HTMLAttributes<HTMLDivElement> & {
  padding?: "sm" | "md" | "lg";
};

export function Card({ className, padding = "md", ...props }: CardProps) {
  return (
    <div
      className={cn(
        "rounded-2xl border bg-paper shadow-sm shadow-forest/5",
        padding === "sm" ? "p-4" : padding === "lg" ? "p-8" : "p-6",
        className,
      )}
      {...props}
    />
  );
}
