import Link from "next/link";
import { BarChart3, LayoutDashboard, PawPrint, UsersRound } from "lucide-react";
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
  const navigation = [
    { href: copy.href, label: "Dashboard", icon: LayoutDashboard },
    ...(role === "OWNER" && permissions.includes("reports.view")
      ? [
          {
            href: "/admin/reports",
            label: "Laporan & finance",
            icon: BarChart3,
          },
        ]
      : []),
    ...(role === "OWNER" && permissions.includes("users.manage")
      ? [{ href: "/admin/users", label: "User & Role", icon: UsersRound }]
      : []),
  ];

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 hidden w-72 border-r bg-white p-6 text-text-primary lg:block">
        <Link
          href="/"
          className="flex items-center gap-3 text-lg font-semibold"
        >
          <PawPrint aria-hidden="true" className="size-7 text-blue" />
          PETORA
        </Link>
        <p className="mt-2 text-sm text-text-secondary">{copy.title}</p>
        <nav aria-label="Navigasi portal" className="mt-10 space-y-2">
          <Link
            href={copy.href}
            className="flex items-center gap-3 rounded-[10px] bg-blue-lighter px-4 py-3 text-sm font-medium text-blue"
          >
            <LayoutDashboard aria-hidden="true" className="size-5" />
            Dashboard
          </Link>
          {navigation.slice(1).map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-text-secondary hover:bg-blue-lighter"
            >
              <Icon aria-hidden="true" className="size-5" />
              {label}
            </Link>
          ))}
        </nav>
      </aside>

      <main className="lg:pl-72">
        <header className="border-b bg-paper px-6 py-4">
          <div className="mx-auto flex max-w-6xl items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-muted">
                {copy.label}
              </p>
              <h1 className="text-xl font-semibold text-text-primary">
                {copy.title}
              </h1>
            </div>
            <form action={logoutAction}>
              <Button variant="secondary" type="submit">
                Keluar
              </Button>
            </form>
          </div>
          <nav
            aria-label="Navigasi portal mobile"
            className="mx-auto mt-4 flex max-w-6xl gap-2 overflow-x-auto lg:hidden"
          >
            {navigation.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className="flex shrink-0 items-center gap-2 rounded-xl border bg-white px-3 py-2 text-xs font-semibold text-text-primary"
              >
                <Icon aria-hidden="true" className="size-4" />
                {label}
              </Link>
            ))}
          </nav>
        </header>
        <div className="mx-auto max-w-6xl p-6 lg:p-10">{children}</div>
      </main>
    </div>
  );
}
