import { PawPrint } from "lucide-react";
import { cn } from "@/lib/cn";

export function Brand({
  inverse = false,
  compact = false,
  className,
}: {
  inverse?: boolean;
  compact?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-3", className)}>
      <span
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-xl shadow-sm",
          inverse ? "bg-white text-primary" : "bg-primary text-white",
        )}
      >
        <PawPrint aria-hidden="true" className="size-5" />
      </span>
      {!compact && (
        <span
          className={cn(
            "text-base font-semibold tracking-tight",
            inverse ? "text-white" : "text-text-primary",
          )}
        >
          PETORA
          <span
            className={cn(
              "ml-1 text-[10px] font-medium tracking-[0.16em]",
              inverse ? "text-white/70" : "text-text-tertiary",
            )}
          >
            INDONESIA
          </span>
        </span>
      )}
    </span>
  );
}
