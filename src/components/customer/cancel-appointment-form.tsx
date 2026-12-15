"use client";

import type { FormEvent } from "react";
import { cancelCustomerAppointmentAction } from "@/features/appointments/actions";
import { Button } from "@/components/ui/button";

export function CancelAppointmentForm({
  appointmentId,
  scheduledAt,
}: {
  appointmentId: string;
  scheduledAt: string;
}) {
  function confirmCancellation(event: FormEvent<HTMLFormElement>) {
    if (new Date(scheduledAt).getTime() <= Date.now()) {
      window.alert("Appointment sudah berlangsung dan tidak dapat dibatalkan.");
      event.preventDefault();
      return;
    }
    if (!window.confirm("Batalkan appointment ini?")) {
      event.preventDefault();
    }
  }

  return (
    <form
      action={cancelCustomerAppointmentAction}
      onSubmit={confirmCancellation}
    >
      <input type="hidden" name="appointmentId" value={appointmentId} />
      <Button variant="danger" type="submit">
        Batalkan appointment
      </Button>
    </form>
  );
}
