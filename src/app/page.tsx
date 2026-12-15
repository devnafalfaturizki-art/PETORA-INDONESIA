import Link from "next/link";
import { ArrowRight, PawPrint } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-6xl flex-col justify-center px-6 py-16">
      <Badge>Self-hosted · Single-tenant</Badge>
      <div className="mt-6 flex items-center gap-3 text-text-primary">
        <PawPrint aria-hidden="true" className="size-10" />
        <span className="text-2xl font-semibold">PETORA INDONESIA</span>
      </div>
      <h1 className="mt-10 max-w-3xl text-4xl font-semibold tracking-tight text-text-primary sm:text-6xl">
        Pengelolaan petshop dan klinik hewan dalam satu instalasi.
      </h1>
      <p className="mt-6 max-w-2xl text-lg leading-8 text-foreground/70">
        Akses portal sesuai peran. Data operasional akan ditambahkan bertahap
        melalui fase implementasi yang tervalidasi.
      </p>
      <div className="mt-10 grid gap-4 md:grid-cols-3">
        {[
          ["Admin / Owner", "/admin", "Konfigurasi dan operasional bisnis"],
          ["Dokter / Staff", "/staff", "Pekerjaan klinik dan operasional"],
          ["Pelanggan", "/customer", "Profil hewan dan aktivitas"],
        ].map(([title, href, description]) => (
          <Link key={href} href={href}>
            <Card className="h-full transition hover:-translate-y-0.5 hover:shadow-md">
              <p className="font-semibold text-text-primary">{title}</p>
              <p className="mt-2 text-sm text-foreground/65">{description}</p>
              <ArrowRight
                aria-hidden="true"
                className="mt-6 size-5 text-gold"
              />
            </Card>
          </Link>
        ))}
      </div>
    </main>
  );
}
