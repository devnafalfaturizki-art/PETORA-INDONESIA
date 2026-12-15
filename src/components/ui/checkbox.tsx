import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export function Checkbox({
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      type="checkbox"
      className={cn(
        "size-5 shrink-0 rounded border-forest/30 text-text-primary accent-forest focus-visible:ring-2 focus-visible:ring-forest focus-visible:ring-offset-2",
        className,
      )}
      {...props}
    />
  );
}
