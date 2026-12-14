import { setupAction } from "@/features/auth/actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";

export const instant = false;

const errors: Record<string, string> = {
  invalid: "Periksa semua input dan gunakan password minimal 12 karakter.",
  system: "Setup gagal. Tidak ada data baru yang disimpan.",
};

export default async function SetupPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  let installationStatus: string | null = null;
  try {
    const installation = await prisma.installation.findUnique({
      where: { id: 1 },
      select: { status: true },
    });
    installationStatus = installation?.status ?? null;
  } catch {
    // Database unavailable; handled by the database check below.
  }
  if (installationStatus === "COMPLETED") redirect("/login");

  let databaseAvailable = true;
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch (error) {
    databaseAvailable = false;
    console.error("Setup database check failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
  }

  const error = params.error ? errors[params.error] : undefined;

  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-16">
      <Card className="w-full max-w-xl">
        <p className="text-sm font-semibold text-forest/60">
          Installation Wizard
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-forest">
          Konfigurasi instalasi pertama
        </h1>
        <p className="mt-3 text-sm text-foreground/65">
          Membuat akun OWNER pertama dan profil bisnis. Setup hanya dapat
          dijalankan sekali.
        </p>
        <ol className="mt-6 grid gap-2 text-sm text-foreground/65 sm:grid-cols-4">
          <li>1. Persyaratan</li>
          <li>2. Database</li>
          <li>3. Owner & bisnis</li>
          <li>4. Modul & selesai</li>
        </ol>
        <div className="mt-6 rounded-xl border bg-background p-4 text-sm">
          <p className="font-semibold text-forest">
            {databaseAvailable
              ? "Database tersedia"
              : "Database tidak tersedia"}
          </p>
          <p className="mt-1 text-foreground/65">
            {databaseAvailable
              ? "Koneksi PostgreSQL berhasil diverifikasi."
              : "Perbaiki DATABASE_URL dan jalankan migration sebelum setup."}
          </p>
        </div>
        {error && (
          <p role="alert" className="mt-4 text-sm font-medium text-red-700">
            {error}
          </p>
        )}
        <form action={setupAction} className="mt-8 grid gap-5 sm:grid-cols-2">
          <label className="block text-sm font-medium text-forest sm:col-span-2">
            Nama owner
            <input
              name="ownerName"
              required
              className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
            />
          </label>
          <label className="block text-sm font-medium text-forest">
            Email
            <input
              name="email"
              type="email"
              required
              className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
            />
          </label>
          <label className="block text-sm font-medium text-forest">
            Password
            <input
              name="password"
              type="password"
              minLength={12}
              required
              className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
            />
          </label>
          <label className="block text-sm font-medium text-forest sm:col-span-2">
            Nama bisnis
            <input
              name="businessName"
              required
              className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
            />
          </label>
          <label className="block text-sm font-medium text-forest">
            Telepon
            <input
              name="phone"
              className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
            />
          </label>
          <label className="block text-sm font-medium text-forest">
            Alamat
            <input
              name="address"
              className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
            />
          </label>
          <fieldset className="sm:col-span-2">
            <legend className="text-sm font-medium text-forest">
              Modul aktif
            </legend>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {[
                ["clinic", "Klinik"],
                ["petshop", "Petshop"],
                ["grooming", "Grooming"],
                ["inpatient", "Rawat inap"],
              ].map(([value, label]) => (
                <label
                  key={value}
                  className="flex items-center gap-3 rounded-xl border bg-white px-4 py-3 text-sm"
                >
                  <input
                    name="modules"
                    type="checkbox"
                    value={value}
                    defaultChecked={value === "clinic" || value === "petshop"}
                    disabled={!databaseAvailable}
                  />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
          <Button className="sm:col-span-2" disabled={!databaseAvailable}>
            Selesaikan setup
          </Button>
        </form>
      </Card>
    </main>
  );
}
