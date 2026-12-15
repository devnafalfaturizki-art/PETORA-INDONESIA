import type { HTMLAttributes } from "react";
import { AlertCircle, CheckCircle2, Info, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/cn";

type AlertProps = HTMLAttributes<HTMLDivElement> & {
  variant?: "info" | "success" | "warning" | "danger";
};

export function Alert({
  className,
  variant = "info",
  children,
  ...props
}: AlertProps) {
  const Icon =
    variant === "success"
      ? CheckCircle2
      : variant === "warning"
        ? TriangleAlert
        : variant === "danger"
          ? AlertCircle
          : Info;

  return (
    <div
      role={variant === "danger" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-3 rounded-2xl border px-4 py-3 text-sm",
        variant === "success"
          ? "border-success/20 bg-success/10 text-success"
          : variant === "warning"
            ? "border-warning/20 bg-warning/10 text-warning"
            : variant === "danger"
              ? "border-danger/20 bg-danger/10 text-danger"
              : "border-info/20 bg-info/10 text-info",
        className,
      )}
      {...props}
    >
      <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <div>{children}</div>
    </div>
  );
}
