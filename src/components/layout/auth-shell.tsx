import type { ReactNode } from "react";
import { ShieldCheck } from "lucide-react";
import { Brand } from "@/components/ui/brand";

export function AuthShell({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <main className="min-h-screen bg-background p-4 sm:p-6 lg:p-8">
      <div className="mx-auto grid min-h-[calc(100vh-2rem)] max-w-6xl overflow-hidden rounded-[28px] border border-border-subtle bg-white shadow-[0_16px_48px_rgba(0,0,0,.08)] lg:grid-cols-[0.9fr_1.1fr]">
        <section className="relative hidden bg-primary p-12 text-white lg:flex lg:flex-col lg:justify-between">
          <Brand inverse />
          <div className="max-w-md">
            <p className="text-sm font-semibold tracking-wide text-white/70">
              PETSHOP + CLINIC MANAGEMENT
            </p>
            <h2 className="mt-5 text-[42px] font-semibold leading-[1.08] tracking-tight">
              Operasional bisnis yang tenang dan terorganisir.
            </h2>
            <p className="mt-5 text-base leading-7 text-white/70">
              Satu instalasi untuk pelanggan, klinik, petshop, dan tim
              operasional.
            </p>
          </div>
          <div className="flex items-center gap-3 text-sm text-white/70">
            <ShieldCheck aria-hidden="true" className="size-5" />
            Self-hosted · Single-tenant
          </div>
        </section>
        <section className="flex items-center justify-center px-6 py-12 sm:px-10 lg:px-16">
          <div className="w-full max-w-md">
            <div className="mb-10 lg:hidden">
              <Brand />
            </div>
            <p className="text-sm font-semibold text-primary">{eyebrow}</p>
            <h1 className="mt-3 text-4xl font-semibold tracking-tight text-text-primary">
              {title}
            </h1>
            <p className="mt-4 leading-7 text-text-secondary">{description}</p>
            <div className="mt-8">{children}</div>
          </div>
        </section>
      </div>
    </main>
  );
}
