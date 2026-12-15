import { describe, expect, it } from "vitest";
import { buildNotificationDeliveries } from "./delivery";

describe("buildNotificationDeliveries", () => {
  it("creates pending deliveries only for enabled destinations", () => {
    expect(
      buildNotificationDeliveries({
        notificationId: "notification-1",
        email: "customer@example.test",
        phone: "+628123456789",
        emailEnabled: true,
        whatsappEnabled: true,
      }),
    ).toEqual([
      {
        notificationId: "notification-1",
        channel: "EMAIL",
        destination: "customer@example.test",
        status: "PENDING",
      },
      {
        notificationId: "notification-1",
        channel: "WHATSAPP",
        destination: "+628123456789",
        status: "PENDING",
      },
    ]);
  });

  it("returns no delivery without consent or destination", () => {
    expect(
      buildNotificationDeliveries({
        notificationId: "notification-1",
        email: null,
        phone: null,
        emailEnabled: true,
        whatsappEnabled: true,
      }),
    ).toEqual([]);
    expect(
      buildNotificationDeliveries({
        notificationId: "notification-1",
        email: "customer@example.test",
        phone: "+628123456789",
        emailEnabled: false,
        whatsappEnabled: false,
      }),
    ).toEqual([]);
  });
});
