import type { NotificationChannel } from "@prisma/client";

export type NotificationDeliveryInput = {
  notificationId: string;
  email: string | null;
  phone: string | null;
  emailEnabled: boolean;
  whatsappEnabled: boolean;
};

export type NotificationDeliveryRow = {
  notificationId: string;
  channel: NotificationChannel;
  destination: string;
  status: "PENDING";
};

export function buildNotificationDeliveries({
  notificationId,
  email,
  phone,
  emailEnabled,
  whatsappEnabled,
}: NotificationDeliveryInput): NotificationDeliveryRow[] {
  const deliveries: NotificationDeliveryRow[] = [];
  if (emailEnabled && email) {
    deliveries.push({
      notificationId,
      channel: "EMAIL",
      destination: email,
      status: "PENDING",
    });
  }
  if (whatsappEnabled && phone) {
    deliveries.push({
      notificationId,
      channel: "WHATSAPP",
      destination: phone,
      status: "PENDING",
    });
  }
  return deliveries;
}
