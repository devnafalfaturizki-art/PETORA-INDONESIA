import Link from "next/link";
import { LayoutDashboard, PawPrint } from "lucide-react";
import type { ReactNode } from "react";
import { logoutAction } from "@/features/auth/actions";
import { Button } from "@/components/ui/button";

export type PortalRole = "OWNER" | "STAFF" | "CUSTOMER";

const portalCopy: Record<
  PortalRole,
  { title: string; label: string; href: string }
> = {
  OWNER: { title: "Portal Admin", label: "Admin / Owner", href: "/admin" },
  STAFF: { title: "Portal Staff", label: "Dokter / Staff", href: "/staff" },
  CUSTOMER: {
    title: "Portal Pelanggan",
    label: "Pelanggan",
    href: "/customer",
  },
};

export function PortalShell({
  role,
  permissions = [],
  children,
}: {
  role: PortalRole;
  permissions?: readonly string[];
  children: ReactNode;
}) {
  const copy = portalCopy[role];

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 hidden w-72 border-r bg-forest p-6 text-white lg:block">
        <Link
          href="/"
          className="flex items-center gap-3 text-lg font-semibold"
        >
          <PawPrint aria-hidden="true" className="size-7 text-sage" />
          PETORA
        </Link>
        <p className="mt-2 text-sm text-sage">{copy.title}</p>
        <nav aria-label="Navigasi portal" className="mt-10 space-y-2">
          <Link
            href={copy.href}
            className="flex items-center gap-3 rounded-xl bg-white/10 px-4 py-3 text-sm font-medium"
          >
            <LayoutDashboard aria-hidden="true" className="size-5" />
            Dashboard
          </Link>
          {role === "OWNER" && permissions.includes("reports.view") && (
            <Link
              href="/admin/reports"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-sage hover:bg-white/10"
            >
              <LayoutDashboard aria-hidden="true" className="size-5" />
              Laporan & finance
            </Link>
          )}
          {role === "OWNER" && permissions.includes("users.manage") && (
            <Link
              href="/admin/users"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-sage hover:bg-white/10"
            >
              <LayoutDashboard aria-hidden="true" className="size-5" />
              User & Role
            </Link>
          )}
        </nav>
      </aside>

      <main className="lg:pl-72">
        <header className="border-b bg-paper px-6 py-4">
          <div className="mx-auto flex max-w-6xl items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-forest/60">
                {copy.label}
              </p>
              <h1 className="text-xl font-semibold text-forest">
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
        <div className="mx-auto max-w-6xl p-6 lg:p-10">{children}</div>
      </main>
    </div>
  );
}
