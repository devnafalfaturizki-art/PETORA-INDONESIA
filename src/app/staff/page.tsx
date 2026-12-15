import { PortalShell } from "@/components/layout/portal-shell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { getCurrentSession } from "@/lib/auth/current-session";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import {
  assignAppointmentDoctorAction,
  updateAppointmentStatusAction,
} from "@/features/appointments/actions";
import { findUnassignedAppointments } from "@/features/appointments/assignment";
import { createMedicalRecordAction } from "@/features/clinical/actions";
import { createVaccinationRecordAction } from "@/features/vaccinations/actions";
import { OperationsPanel } from "@/components/staff/operations-panel";
import { StaffPosPanel } from "@/components/staff/pos-panel";
import { formatDateTime } from "@/lib/date";
import { getEnabledModules } from "@/lib/modules";

export const instant = false;

const statusLabels = {
  REQUESTED: "Menunggu konfirmasi",
  CONFIRMED: "Dikonfirmasi",
  CHECKED_IN: "Sudah check-in",
  IN_PROGRESS: "Sedang diperiksa",
  COMPLETED: "Selesai",
  CANCELLED: "Dibatalkan",
};

const errors: Record<string, string> = {
  invalid: "Periksa semua input.",
  transition: "Perubahan status tidak diperbolehkan.",
  system: "Terjadi gangguan sistem.",
  appointment: "Appointment tidak ditemukan.",
  status: "Appointment belum siap untuk rekam medis.",
  veterinarian: "Profil dokter belum tersedia.",
  forbidden: "Akun tidak memiliki akses ke data tersebut.",
};

function StaffModuleDisabled({
  permissions,
  moduleName,
}: {
  permissions: string[];
  moduleName: string;
}) {
  return (
    <PortalShell role="STAFF" permissions={permissions}>
      <Card>
        <p className="font-semibold text-forest">
          Modul {moduleName} tidak aktif
        </p>
        <p className="mt-2 text-sm text-foreground/65">
          Hubungi owner untuk mengaktifkan modul ini.
        </p>
      </Card>
    </PortalShell>
  );
}

export default async function StaffPage({
  searchParams,
}: {
  searchParams: Promise<{
    appointmentError?: string;
    appointmentUpdated?: string;
    recordError?: string;
    recordCreated?: string;
    vaccinationError?: string;
    vaccinationCreated?: string;
    saleError?: string;
    saleCreated?: string;
    saleRefunded?: string;
    operationError?: string;
    operationCreated?: string;
    operationUpdated?: string;
  }>;
}) {
  const session = await getCurrentSession();
  if (!session) redirect("/login");

  const params = await searchParams;
  const enabledModules = await getEnabledModules();

  if (session.role === "PETSHOP_STAFF") {
    if (!enabledModules.has("petshop")) {
      return (
        <StaffModuleDisabled
          permissions={session.permissions}
          moduleName="petshop"
        />
      );
    }
    return (
      <PortalShell role="STAFF" permissions={session.permissions}>
        <section>
          <p className="text-sm font-semibold text-forest/60">POS</p>
          <h2 className="mt-2 text-3xl font-semibold text-forest">
            Penjualan petshop
          </h2>
          <StaffPosPanel
            saleError={params.saleError}
            saleCreated={params.saleCreated}
            saleRefunded={params.saleRefunded}
          />
        </section>
      </PortalShell>
    );
  }

  if (session.role === "GROOMER") {
    if (!enabledModules.has("grooming")) {
      return (
        <StaffModuleDisabled
          permissions={session.permissions}
          moduleName="grooming"
        />
      );
    }
    return (
      <PortalShell role="STAFF" permissions={session.permissions}>
        <section>
          <p className="text-sm font-semibold text-forest/60">Grooming</p>
          <h2 className="mt-2 text-3xl font-semibold text-forest">
            Pekerjaan grooming
          </h2>
          {params.operationError && (
            <p role="alert" className="mt-6 text-sm font-medium text-red-700">
              {params.operationError === "transition"
                ? "Perubahan status tidak diperbolehkan."
                : "Terjadi gangguan sistem."}
            </p>
          )}
          {params.operationCreated && (
            <p role="status" className="mt-6 text-sm font-medium text-forest">
              Pekerjaan grooming berhasil dibuat.
            </p>
          )}
          {params.operationUpdated && (
            <p role="status" className="mt-6 text-sm font-medium text-forest">
              Status grooming diperbarui.
            </p>
          )}
          <OperationsPanel role="GROOMER" />
        </section>
      </PortalShell>
    );
  }

  if (session.role !== "VETERINARIAN" && session.role !== "RECEPTIONIST") {
    redirect("/login?error=forbidden");
  }

  const clinicEnabled = enabledModules.has("clinic");
  const inpatientEnabled =
    session.role === "VETERINARIAN" && enabledModules.has("inpatient");
  if (!clinicEnabled && !inpatientEnabled) {
    return (
      <StaffModuleDisabled
        permissions={session.permissions}
        moduleName="klinik"
      />
    );
  }
  if (!clinicEnabled) {
    return (
      <PortalShell role="STAFF" permissions={session.permissions}>
        <section>
          <p className="text-sm font-semibold text-forest/60">Rawat inap</p>
          <h2 className="mt-2 text-3xl font-semibold text-forest">
            Monitoring pasien
          </h2>
          <OperationsPanel role="VETERINARIAN" />
        </section>
      </PortalShell>
    );
  }

  const veterinarian =
    session.role === "VETERINARIAN"
      ? await prisma.veterinarianProfile.findUnique({
          where: { userId: session.userId },
          select: { id: true, active: true },
        })
      : null;

  const canManageAppointments = session.permissions.includes(
    "appointments.manage",
  );
  const unassignedAppointments = canManageAppointments
    ? await findUnassignedAppointments(prisma)
    : [];
  const veterinarians = canManageAppointments
    ? await prisma.veterinarianProfile.findMany({
        where: { active: true },
        select: { id: true, userId: true },
      })
    : [];

  const [appointments, pets, vaccines] = await Promise.all([
    prisma.appointment.findMany({
      where:
        session.role === "VETERINARIAN"
          ? { veterinarianProfileId: veterinarian?.id ?? "__none__" }
          : undefined,
      include: {
        pet: { select: { id: true, name: true } },
        customerProfile: {
          include: { user: { select: { name: true, email: true } } },
        },
        services: { include: { service: { select: { name: true } } } },
        medicalRecord: { select: { id: true } },
      },
      orderBy: { scheduledAt: "asc" },
    }),
    prisma.pet.findMany({
      where: { active: true },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.vaccine.findMany({
      where: { active: true },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const errorKey =
    params.appointmentError ?? params.recordError ?? params.vaccinationError;
  const error = errorKey ? errors[errorKey] : undefined;

  return (
    <PortalShell role="STAFF" permissions={session.permissions}>
      <section>
        <p className="text-sm font-semibold text-forest/60">Dashboard</p>
        <h2 className="mt-2 text-3xl font-semibold text-forest">
          Jadwal dan tugas
        </h2>
        {error && (
          <p role="alert" className="mt-6 text-sm font-medium text-red-700">
            {error}
          </p>
        )}
        {params.appointmentUpdated && (
          <p role="status" className="mt-6 text-sm font-medium text-forest">
            Status appointment diperbarui.
          </p>
        )}
        {params.recordCreated && (
          <p role="status" className="mt-6 text-sm font-medium text-forest">
            Rekam medis berhasil dibuat.
          </p>
        )}
        {params.vaccinationCreated && (
          <p role="status" className="mt-6 text-sm font-medium text-forest">
            Vaksinasi berhasil dicatat.
          </p>
        )}

        {canManageAppointments && unassignedAppointments.length > 0 && (
          <section className="mt-8">
            <h3 className="text-xl font-semibold text-forest">
              Antrean tanpa dokter
            </h3>
            <div className="mt-4 grid gap-4">
              {unassignedAppointments.map((appointment) => (
                <Card key={appointment.id}>
                  <p className="font-semibold text-forest">
                    {appointment.pet.name} ·{" "}
                    {formatDateTime(appointment.scheduledAt)}
                  </p>
                  <p className="mt-1 text-sm text-foreground/65">
                    {appointment.services
                      .map(({ service }) => service.name)
                      .join(", ")}
                  </p>
                  <form
                    action={assignAppointmentDoctorAction}
                    className="mt-4 flex flex-wrap items-end gap-3"
                  >
                    <input
                      type="hidden"
                      name="appointmentId"
                      value={appointment.id}
                    />
                    <label className="text-sm font-medium text-forest">
                      Dokter
                      <select
                        name="veterinarianProfileId"
                        required
                        className="mt-1 min-h-11 rounded-xl border bg-white px-4"
                      >
                        {veterinarians.map((vet) => (
                          <option key={vet.id} value={vet.id}>
                            {vet.userId}
                          </option>
                        ))}
                      </select>
                    </label>
                    <Button type="submit">Tugaskan dokter</Button>
                  </form>
                </Card>
              ))}
            </div>
          </section>
        )}

        {appointments.length === 0 ? (
          <Card className="mt-8">
            <p className="font-semibold text-forest">Belum ada jadwal</p>
          </Card>
        ) : (
          <div className="mt-8 grid gap-6">
            {appointments.map((appointment) => (
              <Card key={appointment.id}>
                <div className="flex flex-col justify-between gap-4 sm:flex-row">
                  <div>
                    <p className="font-semibold text-forest">
                      {appointment.pet.name} ·{" "}
                      {statusLabels[appointment.status]}
                    </p>
                    <p className="mt-2 text-sm text-foreground/65">
                      {appointment.customerProfile.user.name} ·{" "}
                      {formatDateTime(appointment.scheduledAt)}
                    </p>
                    <p className="mt-1 text-sm text-foreground/65">
                      {appointment.services
                        .map(({ service }) => service.name)
                        .join(", ")}
                    </p>
                  </div>
                  <form
                    action={updateAppointmentStatusAction}
                    className="flex items-end gap-3"
                  >
                    <input
                      type="hidden"
                      name="appointmentId"
                      value={appointment.id}
                    />
                    <label className="text-sm font-medium text-forest">
                      Status
                      <select
                        name="status"
                        defaultValue={appointment.status}
                        className="mt-2 min-h-11 rounded-xl border bg-white px-3"
                      >
                        {Object.entries(statusLabels).map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <Button type="submit" variant="secondary">
                      Simpan
                    </Button>
                  </form>
                </div>

                {session.role === "VETERINARIAN" &&
                  veterinarian?.active &&
                  !appointment.medicalRecord &&
                  (appointment.status === "CHECKED_IN" ||
                    appointment.status === "IN_PROGRESS") && (
                    <form
                      action={createMedicalRecordAction}
                      className="mt-6 grid gap-5 border-t pt-6 sm:grid-cols-2"
                    >
                      <input
                        type="hidden"
                        name="appointmentId"
                        value={appointment.id}
                      />
                      <label className="text-sm font-medium text-forest sm:col-span-2">
                        Keluhan utama
                        <textarea
                          name="chiefComplaint"
                          required
                          className="mt-2 min-h-24 w-full rounded-xl border bg-white px-4 py-3"
                        />
                      </label>
                      <label className="text-sm font-medium text-forest sm:col-span-2">
                        Pemeriksaan
                        <textarea
                          name="examination"
                          className="mt-2 min-h-24 w-full rounded-xl border bg-white px-4 py-3"
                        />
                      </label>
                      <label className="text-sm font-medium text-forest">
                        Berat (kg)
                        <input
                          name="weightKg"
                          type="number"
                          step="0.01"
                          className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                        />
                      </label>
                      <label className="text-sm font-medium text-forest">
                        Suhu (C)
                        <input
                          name="temperatureC"
                          type="number"
                          step="0.1"
                          className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                        />
                      </label>
                      <label className="text-sm font-medium text-forest">
                        Detak jantung
                        <input
                          name="heartRate"
                          type="number"
                          className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                        />
                      </label>
                      <label className="text-sm font-medium text-forest">
                        Frekuensi napas
                        <input
                          name="respiratoryRate"
                          type="number"
                          className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                        />
                      </label>
                      <label className="text-sm font-medium text-forest">
                        Diagnosis
                        <input
                          name="diagnosis"
                          required
                          className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                        />
                      </label>
                      <label className="text-sm font-medium text-forest">
                        Tindakan
                        <input
                          name="treatment"
                          required
                          className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                        />
                      </label>
                      <label className="text-sm font-medium text-forest">
                        Obat
                        <input
                          name="medication"
                          className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                        />
                      </label>
                      <label className="text-sm font-medium text-forest">
                        Dosis
                        <input
                          name="dosage"
                          className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                        />
                      </label>
                      <label className="text-sm font-medium text-forest sm:col-span-2">
                        Instruksi penggunaan
                        <textarea
                          name="instructions"
                          className="mt-2 min-h-24 w-full rounded-xl border bg-white px-4 py-3"
                        />
                      </label>
                      <label className="text-sm font-medium text-forest sm:col-span-2">
                        Catatan dokter
                        <textarea
                          name="notes"
                          className="mt-2 min-h-24 w-full rounded-xl border bg-white px-4 py-3"
                        />
                      </label>
                      <label className="flex items-center gap-3 text-sm font-medium text-forest sm:col-span-2">
                        <input
                          name="publishToCustomer"
                          type="checkbox"
                          className="size-5"
                        />
                        Tampilkan rekam medis ini kepada pelanggan
                      </label>
                      <Button className="sm:col-span-2">
                        Simpan rekam medis
                      </Button>
                    </form>
                  )}
              </Card>
            ))}
          </div>
        )}

        {session.role === "VETERINARIAN" && veterinarian?.active && (
          <Card className="mt-8">
            <h3 className="text-xl font-semibold text-forest">
              Catat vaksinasi
            </h3>
            <form
              action={createVaccinationRecordAction}
              className="mt-6 grid gap-5 sm:grid-cols-2"
            >
              <label className="text-sm font-medium text-forest">
                Hewan
                <select
                  name="petId"
                  required
                  className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                >
                  {pets.map((pet) => (
                    <option key={pet.id} value={pet.id}>
                      {pet.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-medium text-forest">
                Vaksin
                <select
                  name="vaccineId"
                  required
                  className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                >
                  {vaccines.map((vaccine) => (
                    <option key={vaccine.id} value={vaccine.id}>
                      {vaccine.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-medium text-forest">
                Tanggal pemberian
                <input
                  name="administeredAt"
                  type="datetime-local"
                  required
                  className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                />
              </label>
              <label className="text-sm font-medium text-forest">
                Batch/lot
                <input
                  name="batchNumber"
                  className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                />
              </label>
              <label className="text-sm font-medium text-forest">
                Jadwal berikutnya
                <input
                  name="nextDueAt"
                  type="datetime-local"
                  className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                />
              </label>
              <label className="text-sm font-medium text-forest sm:col-span-2">
                Catatan
                <textarea
                  name="notes"
                  className="mt-2 min-h-24 w-full rounded-xl border bg-white px-4 py-3"
                />
              </label>
              <Button className="sm:col-span-2">Simpan vaksinasi</Button>
            </form>
          </Card>
        )}

        {session.role === "VETERINARIAN" && inpatientEnabled && (
          <OperationsPanel role={session.role} />
        )}
      </section>
    </PortalShell>
  );
}
