import Link from "next/link";
import { loginAction } from "@/features/auth/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import { Alert } from "@/components/ui/alert";
import { AuthShell } from "@/components/layout/auth-shell";

export const instant = false;

const errors: Record<string, string> = {
  invalid: "Periksa format email dan password.",
  credentials: "Email atau password tidak sesuai.",
  "no-role": "Akun belum memiliki peran.",
  "rate-limited": "Terlalu banyak percobaan. Coba lagi setelah 15 menit.",
  forbidden: "Akun tidak memiliki akses ke portal tersebut.",
  system: "Terjadi gangguan sistem. Coba lagi.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const error = params.error ? errors[params.error] : undefined;

  return (
    <AuthShell
      eyebrow="PETORA INDONESIA"
      title="Masuk"
      description="Gunakan akun yang telah dibuat owner untuk mengakses portal sesuai peran."
    >
      <div>
        {error && (
          <Alert variant="danger" className="mt-4">
            {error}
          </Alert>
        )}
        <form action={loginAction} className="mt-8 space-y-5">
          <FormField label="Email" htmlFor="email" required>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
            />
          </FormField>
          <FormField label="Password" htmlFor="password" required>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          </FormField>
          <Button className="w-full">Masuk</Button>
        </form>
        <Link
          href="/setup"
          className="mt-6 block text-center text-sm font-semibold text-text-primary hover:underline"
        >
          Konfigurasi instalasi pertama
        </Link>
      </div>
    </AuthShell>
  );
}
