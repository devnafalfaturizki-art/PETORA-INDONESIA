import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Brand } from "@/components/ui/brand";

export default function Home() {
  return (
    <main className="min-h-screen bg-background px-5 py-6 sm:px-8 sm:py-8">
      <div className="mx-auto max-w-6xl">
        <header className="flex items-center justify-between">
          <Brand />
          <Badge variant="info">
            <ShieldCheck aria-hidden="true" className="mr-1.5 size-3.5" />
            Self-hosted · Single-tenant
          </Badge>
        </header>

        <section className="flex min-h-[calc(100vh-8rem)] flex-col justify-center py-16">
          <p className="text-sm font-semibold text-primary">
            PETSHOP + VETERINARY CLINIC
          </p>
          <h1 className="mt-5 max-w-4xl text-5xl font-semibold leading-[1.06] tracking-tight text-text-primary sm:text-7xl">
            Pengelolaan petshop dan klinik hewan dalam satu instalasi.
          </h1>
          <p className="mt-7 max-w-2xl text-lg leading-8 text-text-secondary">
            Akses portal sesuai peran dengan tampilan yang tenang, jelas, dan
            siap digunakan untuk operasional harian.
          </p>

          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {[
              ["Admin / Owner", "/admin", "Konfigurasi dan operasional bisnis"],
              ["Dokter / Staff", "/staff", "Pekerjaan klinik dan operasional"],
              ["Pelanggan", "/customer", "Profil hewan dan aktivitas"],
            ].map(([title, href, description]) => (
              <Link key={href} href={href}>
                <Card className="h-full transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_16px_40px_rgba(0,0,0,.08)]">
                  <p className="font-semibold text-text-primary">{title}</p>
                  <p className="mt-2 text-sm leading-6 text-text-secondary">
                    {description}
                  </p>
                  <ArrowRight
                    aria-hidden="true"
                    className="mt-6 size-5 text-primary"
                  />
                </Card>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
