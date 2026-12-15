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
        "inline-flex items-center justify-center rounded-xl font-semibold transition-all duration-200 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 active:scale-[0.99] disabled:pointer-events-none disabled:opacity-50",
        size === "sm"
          ? "min-h-9 px-3 text-[13px]"
          : size === "lg"
            ? "min-h-12 px-6 text-base"
            : "min-h-10 px-5 text-sm",
        variant === "primary"
          ? "bg-primary text-white shadow-sm hover:bg-primary-hover active:bg-primary-active"
          : variant === "secondary"
            ? "border border-border-subtle bg-white text-text-primary shadow-sm hover:bg-secondary-bg"
            : variant === "danger"
              ? "bg-danger text-white hover:bg-danger/90"
              : "text-primary hover:bg-primary-light",
        className,
      )}
      {...props}
    />
  );
}
