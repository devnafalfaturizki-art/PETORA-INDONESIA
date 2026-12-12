import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { prisma } from "@/lib/db";
import { createNotificationAction } from "@/features/notifications/actions";

export async function NotificationPanel() {
  const customers = await prisma.customerProfile.findMany({
    include: { user: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <Card className="mt-8">
      <h3 className="text-xl font-semibold text-forest">
        Kirim notifikasi pelanggan
      </h3>
      {customers.length === 0 ? (
        <p className="mt-3 text-sm text-foreground/65">Belum ada pelanggan.</p>
      ) : (
        <form
          action={createNotificationAction}
          className="mt-6 grid gap-5 sm:grid-cols-2"
        >
          <label className="text-sm font-medium text-forest">
            Pelanggan
            <select
              name="customerProfileId"
              required
              className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
            >
              {customers.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.user.name}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-medium text-forest">
            Tipe
            <select
              name="type"
              required
              className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
            >
              <option value="GENERAL">Umum</option>
              <option value="APPOINTMENT">Appointment</option>
              <option value="VACCINATION">Vaksinasi</option>
            </select>
          </label>
          <label className="text-sm font-medium text-forest sm:col-span-2">
            Judul
            <input
              name="title"
              required
              className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
            />
          </label>
          <label className="text-sm font-medium text-forest sm:col-span-2">
            Pesan
            <textarea
              name="message"
              required
              className="mt-2 min-h-24 w-full rounded-xl border bg-white px-4 py-3"
            />
          </label>
          <Button className="sm:col-span-2">Kirim notifikasi</Button>
        </form>
      )}
    </Card>
  );
}
