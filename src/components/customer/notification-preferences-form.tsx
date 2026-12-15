import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { updateNotificationPreferencesAction } from "@/features/notifications/actions";

export function NotificationPreferencesForm({
  emailNotificationsEnabled,
  whatsappNotificationsEnabled,
}: {
  emailNotificationsEnabled: boolean;
  whatsappNotificationsEnabled: boolean;
}) {
  return (
    <Card>
      <h3 className="text-xl font-semibold text-text-primary">
        Consent notifikasi
      </h3>
      <p className="mt-2 text-sm text-text-secondary">
        Pilih channel eksternal yang boleh digunakan untuk pengingat. Pengaturan
        default tidak aktif.
      </p>
      <form
        action={updateNotificationPreferencesAction}
        className="mt-6 grid gap-4 sm:grid-cols-2"
      >
        <label className="flex items-start gap-3 rounded-xl border border-border-subtle bg-secondary-bg p-4 text-sm font-medium text-text-primary">
          <Checkbox
            name="emailNotificationsEnabled"
            value="true"
            defaultChecked={emailNotificationsEnabled}
          />
          <span>
            Email
            <span className="mt-1 block text-xs font-normal text-text-secondary">
              Gunakan alamat akun pelanggan.
            </span>
          </span>
        </label>
        <label className="flex items-start gap-3 rounded-xl border border-border-subtle bg-secondary-bg p-4 text-sm font-medium text-text-primary">
          <Checkbox
            name="whatsappNotificationsEnabled"
            value="true"
            defaultChecked={whatsappNotificationsEnabled}
          />
          <span>
            WhatsApp
            <span className="mt-1 block text-xs font-normal text-text-secondary">
              Gunakan nomor telepon profil pelanggan.
            </span>
          </span>
        </label>
        <Button className="sm:col-span-2">Simpan consent</Button>
      </form>
    </Card>
  );
}
