"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, LayoutDashboard, Menu, UsersRound, X } from "lucide-react";
import { useState } from "react";
import { Brand } from "@/components/ui/brand";
import { cn } from "@/lib/cn";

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

export function PortalNavigation({
  role,
  permissions = [],
}: {
  role: PortalRole;
  permissions?: readonly string[];
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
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

  const navItems = navigation.map(({ href, label, icon: Icon }) => {
    const active = pathname === href;
    return (
      <Link
        key={href}
        href={href}
        onClick={() => setOpen(false)}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors",
          active
            ? "bg-primary-light text-primary"
            : "text-text-secondary hover:bg-secondary-bg hover:text-text-primary",
        )}
      >
        <Icon aria-hidden="true" className="size-5" />
        {label}
      </Link>
    );
  });

  return (
    <>
      <aside className="fixed inset-y-0 left-0 hidden w-72 flex-col border-r border-border-subtle bg-white p-6 lg:flex">
        <Link href="/" aria-label="PETORA Indonesia">
          <Brand />
        </Link>
        <div className="mt-8 rounded-2xl bg-secondary-bg p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-text-tertiary">
            {copy.label}
          </p>
          <p className="mt-2 text-sm font-medium text-text-primary">
            {copy.title}
          </p>
        </div>
        <nav aria-label="Navigasi portal" className="mt-8 space-y-2">
          {navItems}
        </nav>
        <div className="mt-auto border-t border-border-subtle pt-5 text-xs leading-5 text-text-tertiary">
          Akses ditampilkan sesuai peran akun.
        </div>
      </aside>

      <header className="fixed inset-x-0 top-0 z-40 h-16 border-b border-border-subtle bg-white/90 px-4 backdrop-blur-xl lg:hidden">
        <div className="flex h-full items-center justify-between">
          <Link href="/" aria-label="PETORA Indonesia">
            <Brand compact />
          </Link>
          <button
            type="button"
            aria-label={open ? "Tutup navigasi" : "Buka navigasi"}
            aria-expanded={open}
            aria-controls="mobile-portal-navigation"
            onClick={() => setOpen((value) => !value)}
            className="flex size-10 items-center justify-center rounded-xl text-text-primary transition-colors hover:bg-secondary-bg focus-visible:ring-2 focus-visible:ring-primary"
          >
            {open ? (
              <X aria-hidden="true" className="size-5" />
            ) : (
              <Menu aria-hidden="true" className="size-5" />
            )}
          </button>
        </div>
        {open && (
          <div
            id="mobile-portal-navigation"
            className="absolute left-4 right-4 top-[calc(100%+0.75rem)] rounded-2xl border border-border-subtle bg-white p-3 shadow-[0_16px_48px_rgba(0,0,0,.12)]"
          >
            <p className="px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-text-tertiary">
              {copy.label}
            </p>
            <nav aria-label="Navigasi portal mobile" className="mt-1 space-y-1">
              {navItems}
            </nav>
          </div>
        )}
      </header>
    </>
  );
}
