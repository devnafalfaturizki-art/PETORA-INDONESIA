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
        "inline-flex items-center justify-center rounded-[10px] font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-blue focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
        size === "sm"
          ? "min-h-9 px-3 text-[13px]"
          : size === "lg"
            ? "min-h-12 px-6 text-base"
            : "min-h-10 px-5 text-sm",
        variant === "primary"
          ? "bg-blue text-white hover:bg-blue-hover active:bg-blue-active"
          : variant === "secondary"
            ? "border border-border bg-white text-text-primary hover:bg-secondary-bg"
            : variant === "danger"
              ? "bg-danger text-white hover:bg-danger/90"
              : "text-blue hover:bg-blue-lighter",
        className,
      )}
      {...props}
    />
  );
}
