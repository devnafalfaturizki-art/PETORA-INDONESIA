import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  variant?: "neutral" | "success" | "warning" | "danger" | "info";
};

export function Badge({
  className,
  variant = "neutral",
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-3 py-1 text-xs font-medium",
        variant === "success"
          ? "bg-success/10 text-success"
          : variant === "warning"
            ? "bg-warning/10 text-warning"
            : variant === "danger"
              ? "bg-danger/10 text-danger"
              : variant === "info"
                ? "bg-info/10 text-info"
                : "bg-blue-light text-text-primary",
        className,
      )}
      {...props}
    />
  );
}
