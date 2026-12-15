import { setupAction } from "@/features/auth/actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import { Alert } from "@/components/ui/alert";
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
        <p className="text-sm font-semibold text-muted">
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
          <Alert variant="danger" className="mt-4">
            {error}
          </Alert>
        )}
        <form action={setupAction} className="mt-8 grid gap-5 sm:grid-cols-2">
          <FormField
            label="Nama owner"
            htmlFor="ownerName"
            required
            className="sm:col-span-2"
          >
            <Input id="ownerName" name="ownerName" required />
          </FormField>
          <FormField label="Email" htmlFor="email" required>
            <Input id="email" name="email" type="email" required />
          </FormField>
          <FormField label="Password" htmlFor="password" required>
            <Input
              id="password"
              name="password"
              type="password"
              minLength={12}
              required
            />
          </FormField>
          <FormField
            label="Nama bisnis"
            htmlFor="businessName"
            required
            className="sm:col-span-2"
          >
            <Input id="businessName" name="businessName" required />
          </FormField>
          <FormField label="Telepon" htmlFor="phone">
            <Input id="phone" name="phone" />
          </FormField>
          <FormField label="Alamat" htmlFor="address">
            <Input id="address" name="address" />
          </FormField>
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
