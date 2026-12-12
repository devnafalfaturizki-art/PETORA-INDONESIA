import Link from "next/link";
import { loginAction } from "@/features/auth/actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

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
        <p className="text-sm font-semibold text-forest/60">PETORA</p>
        <h1 className="mt-2 text-3xl font-semibold text-forest">Masuk</h1>
        {error && (
          <p role="alert" className="mt-4 text-sm font-medium text-red-700">
            {error}
          </p>
        )}
        <form action={loginAction} className="mt-8 space-y-5">
          <label className="block text-sm font-medium text-forest">
            Email
            <input
              name="email"
              type="email"
              autoComplete="email"
              required
              className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
            />
          </label>
          <label className="block text-sm font-medium text-forest">
            Password
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              required
              className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
            />
          </label>
          <Button className="w-full">Masuk</Button>
        </form>
        <Link
          href="/setup"
          className="mt-6 block text-center text-sm font-semibold text-forest hover:underline"
        >
          Konfigurasi instalasi pertama
        </Link>
      </Card>
    </main>
  );
}
