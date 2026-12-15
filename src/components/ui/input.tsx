import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export function Input({
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "min-h-10 w-full rounded-[10px] border border-border bg-white px-4 text-sm text-text-primary transition-colors focus:border-blue focus:ring-2 focus:ring-blue/15 disabled:cursor-not-allowed disabled:bg-secondary-bg disabled:text-text-tertiary",
        className,
      )}
      {...props}
    />
  );
}
