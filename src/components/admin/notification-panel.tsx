import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert } from "@/components/ui/alert";
import { prisma } from "@/lib/db";
import {
  createNotificationAction,
  runReminderSweepAction,
  updateReminderSettingsAction,
} from "@/features/notifications/actions";
import { getReminderSettings } from "@/features/notifications/settings";

export async function NotificationPanel({
  canManageSettings,
  notificationError,
  notificationCreated,
  reminderSettingsError,
  reminderSettingsUpdated,
  reminderSweepError,
  reminderSweepCompleted,
}: {
  canManageSettings: boolean;
  notificationError?: string;
  notificationCreated?: string;
  reminderSettingsError?: string;
  reminderSettingsUpdated?: string;
  reminderSweepError?: string;
  reminderSweepCompleted?: string;
}) {
  const [customers, reminderSettings] = await Promise.all([
    prisma.customerProfile.findMany({
      include: { user: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    canManageSettings ? getReminderSettings() : Promise.resolve(null),
  ]);

  const notificationErrors: Record<string, string> = {
    invalid: "Periksa pelanggan, tipe, judul, dan pesan notifikasi.",
    system: "Notifikasi gagal dikirim.",
  };
  const reminderErrors: Record<string, string> = {
    invalid: "Lead time harus berupa angka antara 1 dan 168 jam.",
    system: "Konfigurasi pengingat gagal disimpan.",
  };

  return (
    <div className="mt-8 space-y-8">
      <Card>
        <h3 className="text-xl font-semibold text-text-primary">
          Kirim notifikasi pelanggan
        </h3>
        {notificationError && (
          <Alert variant="danger" className="mt-4">
            {notificationErrors[notificationError] ?? "Notifikasi gagal."}
          </Alert>
        )}
        {notificationCreated && (
          <Alert variant="success" className="mt-4">
            Notifikasi berhasil dikirim.
          </Alert>
        )}
        {customers.length === 0 ? (
          <p className="mt-3 text-sm text-text-secondary">
            Belum ada pelanggan.
          </p>
        ) : (
          <form
            action={createNotificationAction}
            className="mt-6 grid gap-5 sm:grid-cols-2"
          >
            <FormField
              label="Pelanggan"
              htmlFor="notification-customer"
              required
            >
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

      {canManageSettings && reminderSettings && (
        <Card>
          <h3 className="text-xl font-semibold text-text-primary">
            Konfigurasi pengingat
          </h3>
          <p className="mt-2 text-sm text-text-secondary">
            Atur pengingat operasional yang dibuat untuk pelanggan.
          </p>
          {reminderSettingsError && (
            <Alert variant="danger" className="mt-4">
              {reminderErrors[reminderSettingsError] ??
                "Konfigurasi pengingat gagal."}
            </Alert>
          )}
          {reminderSettingsUpdated && (
            <Alert variant="success" className="mt-4">
              Konfigurasi pengingat berhasil disimpan.
            </Alert>
          )}
          {reminderSweepError && (
            <Alert variant="danger" className="mt-4">
              Pengingat gagal dijalankan.
            </Alert>
          )}
          {reminderSweepCompleted && (
            <Alert variant="success" className="mt-4">
              Sweep pengingat selesai dijalankan.
            </Alert>
          )}
          <form
            action={updateReminderSettingsAction}
            className="mt-6 grid gap-5 sm:grid-cols-2"
          >
            <label className="flex items-center gap-3 text-sm font-medium text-text-primary">
              <Checkbox
                name="appointmentEnabled"
                value="true"
                defaultChecked={reminderSettings.appointmentEnabled}
              />
              Pengingat appointment
            </label>
            <label className="flex items-center gap-3 text-sm font-medium text-text-primary">
              <Checkbox
                name="vaccinationEnabled"
                value="true"
                defaultChecked={reminderSettings.vaccinationEnabled}
              />
              Pengingat vaksin
            </label>
            <FormField
              label="Lead time appointment (jam)"
              htmlFor="appointment-lead-hours"
              helper="Nilai antara 1 sampai 168 jam."
              required
              className="sm:col-span-2"
            >
              <Input
                id="appointment-lead-hours"
                name="appointmentLeadHours"
                type="number"
                min="1"
                max="168"
                defaultValue={reminderSettings.appointmentLeadHours}
                required
              />
            </FormField>
            <Button className="sm:col-span-2">
              Simpan konfigurasi pengingat
            </Button>
          </form>
          <form action={runReminderSweepAction} className="mt-5">
            <Button variant="secondary" type="submit">
              Jalankan pengingat sekarang
            </Button>
          </form>
        </Card>
      )}
    </div>
  );
}
