import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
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
      <h3 className="text-xl font-semibold text-text-primary">
        Kirim notifikasi pelanggan
      </h3>
      {customers.length === 0 ? (
        <p className="mt-3 text-sm text-text-secondary">Belum ada pelanggan.</p>
      ) : (
        <form
          action={createNotificationAction}
          className="mt-6 grid gap-5 sm:grid-cols-2"
        >
          <FormField label="Pelanggan" htmlFor="notification-customer" required>
            <Select
              id="notification-customer"
              name="customerProfileId"
              required
            >
              {customers.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.user.name}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label="Tipe" htmlFor="notification-type" required>
            <Select id="notification-type" name="type" required>
              <option value="GENERAL">Umum</option>
              <option value="APPOINTMENT">Appointment</option>
              <option value="VACCINATION">Vaksinasi</option>
            </Select>
          </FormField>
          <FormField
            label="Judul"
            htmlFor="notification-title"
            required
            className="sm:col-span-2"
          >
            <Input id="notification-title" name="title" required />
          </FormField>
          <FormField
            label="Pesan"
            htmlFor="notification-message"
            required
            className="sm:col-span-2"
          >
            <Textarea id="notification-message" name="message" required />
          </FormField>
          <Button className="sm:col-span-2">Kirim notifikasi</Button>
        </form>
      )}
    </Card>
  );
}
