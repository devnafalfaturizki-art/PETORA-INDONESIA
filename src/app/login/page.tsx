import Link from "next/link";
import { loginAction } from "@/features/auth/actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import { Alert } from "@/components/ui/alert";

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
    <main className="flex min-h-screen items-center justify-center px-6 py-16">
      <Card className="w-full max-w-md">
        <p className="text-sm font-semibold text-muted">PETORA</p>
        <h1 className="mt-2 text-3xl font-semibold text-text-primary">Masuk</h1>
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
      </Card>
    </main>
  );
}
