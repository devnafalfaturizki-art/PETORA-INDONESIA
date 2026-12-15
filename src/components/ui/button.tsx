import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
};

export function Button({
  className,
  variant = "primary",
  size = "md",
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center rounded-xl font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-forest focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
        size === "sm"
          ? "min-h-9 px-3 text-xs"
          : size === "lg"
            ? "min-h-12 px-6 text-base"
            : "min-h-11 px-5 text-sm",
        variant === "primary"
          ? "bg-forest text-white hover:bg-forest/90"
          : variant === "secondary"
            ? "border bg-white text-forest hover:bg-sage/15"
            : variant === "danger"
              ? "bg-danger text-white hover:bg-danger/90"
              : "text-forest hover:bg-sage/15",
        className,
      )}
      {...props}
    />
  );
}
