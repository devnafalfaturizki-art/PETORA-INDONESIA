import { cloneElement, type ReactElement } from "react";
import { cn } from "@/lib/cn";

export function FormField({
  label,
  htmlFor,
  helper,
  error,
  required,
  className,
  children,
}: {
  label: string;
  htmlFor: string;
  helper?: string;
  error?: string;
  required?: boolean;
  className?: string;
  children: ReactElement<
    {
      id?: string;
      "aria-describedby"?: string;
      "aria-invalid"?: boolean;
    },
    string
  >;
}) {
  const descriptionId = error
    ? `${htmlFor}-error`
    : helper
      ? `${htmlFor}-helper`
      : undefined;
  const control = cloneElement(children, {
    "aria-describedby": descriptionId,
    "aria-invalid": Boolean(error),
  });

  return (
    <div className={cn("space-y-2", className)}>
      <label
        htmlFor={htmlFor}
        className="text-sm font-medium text-text-primary"
      >
        {label}
        {required && <span className="ml-1 text-danger">*</span>}
      </label>
      {control}
      {error ? (
        <p
          id={`${htmlFor}-error`}
          role="alert"
          className="text-xs leading-5 text-danger"
        >
          {error}
        </p>
      ) : helper ? (
        <p
          id={`${htmlFor}-helper`}
          className="text-xs leading-5 text-text-secondary"
        >
          {helper}
        </p>
      ) : null}
    </div>
  );
}
