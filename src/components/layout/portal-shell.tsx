import type { ReactNode } from "react";
import { logoutAction } from "@/features/auth/actions";
import { Button } from "@/components/ui/button";
import {
  PortalNavigation,
  type PortalRole,
} from "@/components/layout/portal-navigation";

export function PortalShell({
  role,
  permissions = [],
  children,
}: {
  role: PortalRole;
  permissions?: readonly string[];
  children: ReactNode;
}) {
  const copy =
    role === "OWNER"
      ? { title: "Portal Admin", label: "Admin / Owner" }
      : role === "STAFF"
        ? { title: "Portal Staff", label: "Dokter / Staff" }
        : { title: "Portal Pelanggan", label: "Pelanggan" };

  return (
    <div className="min-h-screen bg-background">
      <PortalNavigation role={role} permissions={permissions} />
      <main className="pt-16 lg:pl-72 lg:pt-0">
        <header className="sticky top-16 z-30 border-b border-border-subtle bg-white/90 px-5 py-4 backdrop-blur-xl lg:top-0 lg:px-8">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-text-tertiary">
                {copy.label}
              </p>
              <h1 className="mt-1 text-lg font-semibold tracking-tight text-text-primary">
                {copy.title}
              </h1>
            </div>
            <form action={logoutAction}>
              <Button variant="secondary" type="submit">
                Keluar
              </Button>
            </form>
          </div>
        </header>
        <div className="mx-auto max-w-6xl p-5 sm:p-6 lg:p-10">{children}</div>
      </main>
    </div>
  );
}
