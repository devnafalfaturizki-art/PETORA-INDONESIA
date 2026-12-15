import type { ReactNode } from "react";

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="text-sm font-semibold text-text-secondary">{eyebrow}</p>
        <h2 className="mt-2 text-[28px] font-semibold leading-[34px] tracking-tight text-text-primary">
          {title}
        </h2>
        {description && (
          <p className="mt-3 max-w-2xl text-[15px] leading-[22px] text-text-secondary">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="shrink-0">{actions}</div>}
    </div>
  );
}
