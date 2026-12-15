import { PortalShell } from "@/components/layout/portal-shell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { getCurrentSession } from "@/lib/auth/current-session";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import {
  assignAppointmentDoctorAction,
  rescheduleAppointmentAction,
  updateAppointmentStatusAction,
} from "@/features/appointments/actions";
import { findUnassignedAppointments } from "@/features/appointments/assignment";
import { getDailyAppointmentQueue } from "@/features/appointments/queue";
import {
  buildAppointmentWhere,
  parseAppointmentFilters,
} from "@/features/appointments/filter";
import { createMedicalRecordAction } from "@/features/clinical/actions";
import { createVaccinationRecordAction } from "@/features/vaccinations/actions";
import { OperationsPanel } from "@/components/staff/operations-panel";
import { StaffPosPanel } from "@/components/staff/pos-panel";
import { formatDateTime, formatDateTimeLocal } from "@/lib/date";
import { getEnabledModules } from "@/lib/modules";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert } from "@/components/ui/alert";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { StatCard } from "@/components/ui/stat-card";
import {
  ClipboardClock,
  CircleCheck,
  Stethoscope,
  UserCheck,
} from "lucide-react";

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
  conflict: "Jadwal baru bertabrakan dengan jadwal dokter.",
  "not-found": "Appointment tidak ditemukan.",
  reschedule: "Appointment tidak dapat dijadwalkan ulang pada status ini.",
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
        <p className="font-semibold text-text-primary">
          Modul {moduleName} tidak aktif
        </p>
        <p className="mt-2 text-sm text-text-secondary">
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
    appointmentRescheduled?: string;
    status?: string;
    date?: string;
    doctorId?: string;
    q?: string;
    recordError?: string;
    recordCreated?: string;
    vaccinationError?: string;
    vaccinationCreated?: string;
    saleError?: string;
    saleCreated?: string;
    saleRefunded?: string;
    paymentConfirmed?: string;
    saleCancelled?: string;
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
          <PageHeader
            eyebrow="POS"
            title="Penjualan petshop"
            description="Kelola penjualan, pembayaran, refund, dan pembatalan."
          />
          <StaffPosPanel
            saleError={params.saleError}
            saleCreated={params.saleCreated}
            saleRefunded={params.saleRefunded}
            paymentConfirmed={params.paymentConfirmed}
            saleCancelled={params.saleCancelled}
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
          <PageHeader
            eyebrow="Grooming"
            title="Pekerjaan grooming"
            description="Kelola jadwal dan status pekerjaan grooming."
          />
          {params.operationError && (
            <Alert variant="danger" className="mt-6">
              {params.operationError === "transition"
                ? "Perubahan status tidak diperbolehkan."
                : "Terjadi gangguan sistem."}
            </Alert>
          )}
          {params.operationCreated && (
            <Alert variant="success" className="mt-6">
              Pekerjaan grooming berhasil dibuat.
            </Alert>
          )}
          {params.operationUpdated && (
            <Alert variant="success" className="mt-6">
              Status grooming diperbarui.
            </Alert>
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
          <PageHeader
            eyebrow="Rawat inap"
            title="Monitoring pasien"
            description="Kelola admisi, monitoring, dan status pulang pasien."
          />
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
  const filterResult = parseAppointmentFilters({
    status: params.status,
    date: params.date,
    doctorId: params.doctorId,
    q: params.q,
  });
  const businessProfile = await prisma.businessProfile.findFirst({
    select: { timezone: true },
  });
  const timeZone = businessProfile?.timezone ?? "Asia/Jakarta";
  const appointmentBaseWhere =
    session.role === "VETERINARIAN"
      ? { veterinarianProfileId: veterinarian?.id ?? "__none__" }
      : {};
  const appointmentWhere = buildAppointmentWhere(
    filterResult.filters,
    appointmentBaseWhere,
    timeZone,
  );
  const unassignedAppointments = canManageAppointments
    ? await findUnassignedAppointments(prisma)
    : [];
  const veterinarians = canManageAppointments
    ? await prisma.veterinarianProfile.findMany({
        where: { active: true },
        select: { id: true, user: { select: { name: true } } },
      })
    : [];

  const [appointments, pets, vaccines, queueSummary] = await Promise.all([
    prisma.appointment.findMany({
      where: appointmentWhere,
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
    getDailyAppointmentQueue(prisma, appointmentBaseWhere, timeZone),
  ]);

  const errorKey =
    params.appointmentError ?? params.recordError ?? params.vaccinationError;
  const error = errorKey ? errors[errorKey] : undefined;
  const filterError = !filterResult.valid;

  return (
    <PortalShell role="STAFF" permissions={session.permissions}>
      <section>
        <PageHeader
          eyebrow="Dashboard"
          title="Jadwal dan tugas"
          description="Kelola appointment, rekam medis, vaksinasi, dan operasi klinik."
        />
        {error && (
          <Alert variant="danger" className="mt-6">
            {error}
          </Alert>
        )}
        {params.appointmentUpdated && (
          <Alert variant="success" className="mt-6">
            Status appointment diperbarui.
          </Alert>
        )}
        {params.appointmentRescheduled && (
          <Alert variant="success" className="mt-6">
            Jadwal appointment berhasil diperbarui.
          </Alert>
        )}
        {filterError && (
          <Alert variant="danger" className="mt-6">
            Filter appointment tidak valid. Periksa status, tanggal, dokter,
            atau kata pencarian.
          </Alert>
        )}
        {params.recordCreated && (
          <Alert variant="success" className="mt-6">
            Rekam medis berhasil dibuat.
          </Alert>
        )}
        {params.vaccinationCreated && (
          <Alert variant="success" className="mt-6">
            Vaksinasi berhasil dicatat.
          </Alert>
        )}

        <Card className="mt-8">
          <form
            method="get"
            className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4"
          >
            <FormField label="Cari" htmlFor="appointment-query">
              <Input
                id="appointment-query"
                name="q"
                defaultValue={params.q}
                placeholder="Nama hewan, pelanggan, atau email"
              />
            </FormField>
            <FormField label="Status" htmlFor="appointment-filter-status">
              <Select
                id="appointment-filter-status"
                name="status"
                defaultValue={params.status}
              >
                <option value="">Semua status</option>
                {Object.entries(statusLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField label="Tanggal" htmlFor="appointment-filter-date">
              <Input
                id="appointment-filter-date"
                name="date"
                type="date"
                defaultValue={params.date}
              />
            </FormField>
            {session.role === "RECEPTIONIST" && (
              <FormField label="Dokter" htmlFor="appointment-filter-doctor">
                <Select
                  id="appointment-filter-doctor"
                  name="doctorId"
                  defaultValue={params.doctorId}
                >
                  <option value="">Semua dokter</option>
                  {veterinarians.map((vet) => (
                    <option key={vet.id} value={vet.id}>
                      {vet.user.name}
                    </option>
                  ))}
                </Select>
              </FormField>
            )}
            <div className="flex items-end gap-3 sm:col-span-2 xl:col-span-4">
              <Button type="submit">Terapkan filter</Button>
              <a
                href="/staff"
                className="inline-flex min-h-10 items-center justify-center rounded-xl border border-border-subtle bg-white px-5 text-sm font-semibold text-text-primary shadow-sm transition-all duration-200 hover:bg-secondary-bg"
              >
                Reset
              </a>
            </div>
          </form>
        </Card>

        <section className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Menunggu"
            value={queueSummary.waiting}
            icon={ClipboardClock}
          />
          <StatCard
            label="Sudah check-in"
            value={queueSummary.checkedIn}
            icon={UserCheck}
          />
          <StatCard
            label="Sedang diperiksa"
            value={queueSummary.inProgress}
            icon={Stethoscope}
          />
          <StatCard
            label="Selesai"
            value={queueSummary.completed}
            icon={CircleCheck}
          />
        </section>

        {canManageAppointments && unassignedAppointments.length > 0 && (
          <section className="mt-8">
            <h3 className="text-xl font-semibold text-text-primary">
              Antrean tanpa dokter
            </h3>
            <div className="mt-4 grid gap-4">
              {unassignedAppointments.map((appointment) => (
                <Card key={appointment.id}>
                  <p className="font-semibold text-text-primary">
                    {appointment.pet.name} ·{" "}
                    {formatDateTime(appointment.scheduledAt)}
                  </p>
                  <p className="mt-1 text-sm text-text-secondary">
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
                    <FormField
                      label="Dokter"
                      htmlFor={`assign-vet-${appointment.id}`}
                      required
                    >
                      <Select
                        id={`assign-vet-${appointment.id}`}
                        name="veterinarianProfileId"
                        required
                      >
                        {veterinarians.map((vet) => (
                          <option key={vet.id} value={vet.id}>
                            {vet.user.name}
                          </option>
                        ))}
                      </Select>
                    </FormField>
                    <Button type="submit">Tugaskan dokter</Button>
                  </form>
                </Card>
              ))}
            </div>
          </section>
        )}

        {appointments.length === 0 ? (
          <EmptyState
            className="mt-8"
            title="Belum ada jadwal"
            description="Appointment yang sesuai dengan akses Anda akan tampil di sini."
          />
        ) : (
          <div className="mt-8 grid gap-6">
            {appointments.map((appointment) => (
              <Card key={appointment.id}>
                <div className="flex flex-col justify-between gap-4 sm:flex-row">
                  <div>
                    <p className="font-semibold text-text-primary">
                      {appointment.pet.name} ·{" "}
                      {statusLabels[appointment.status]}
                    </p>
                    <p className="mt-2 text-sm text-text-secondary">
                      {appointment.customerProfile.user.name} ·{" "}
                      {formatDateTime(appointment.scheduledAt)}
                    </p>
                    <p className="mt-1 text-sm text-text-secondary">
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
                    <FormField
                      label="Status"
                      htmlFor={`appointment-status-${appointment.id}`}
                    >
                      <Select
                        id={`appointment-status-${appointment.id}`}
                        name="status"
                        defaultValue={appointment.status}
                      >
                        {Object.entries(statusLabels).map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </Select>
                    </FormField>
                    <Button type="submit" variant="secondary">
                      Simpan
                    </Button>
                  </form>
                </div>

                {canManageAppointments &&
                  (appointment.status === "REQUESTED" ||
                    appointment.status === "CONFIRMED") && (
                    <form
                      action={rescheduleAppointmentAction}
                      className="mt-5 flex flex-col gap-4 border-t border-border-subtle pt-5 sm:flex-row sm:items-end"
                    >
                      <input
                        type="hidden"
                        name="appointmentId"
                        value={appointment.id}
                      />
                      <FormField
                        label="Jadwal baru"
                        htmlFor={`appointment-reschedule-${appointment.id}`}
                        required
                        className="sm:flex-1"
                      >
                        <Input
                          id={`appointment-reschedule-${appointment.id}`}
                          name="scheduledAt"
                          type="datetime-local"
                          defaultValue={formatDateTimeLocal(
                            appointment.scheduledAt,
                          )}
                          required
                        />
                      </FormField>
                      <Button type="submit" variant="secondary">
                        Jadwalkan ulang
                      </Button>
                    </form>
                  )}

                {session.role === "VETERINARIAN" &&
                  veterinarian?.active &&
                  !appointment.medicalRecord &&
                  (appointment.status === "CHECKED_IN" ||
                    appointment.status === "IN_PROGRESS") && (
                    <form
                      action={createMedicalRecordAction}
                      className="mt-6 grid gap-5 border-t border-border-subtle pt-6 sm:grid-cols-2"
                    >
                      <input
                        type="hidden"
                        name="appointmentId"
                        value={appointment.id}
                      />
                      <FormField
                        label="Keluhan utama"
                        htmlFor={`chief-complaint-${appointment.id}`}
                        required
                        className="sm:col-span-2"
                      >
                        <Textarea
                          id={`chief-complaint-${appointment.id}`}
                          name="chiefComplaint"
                          required
                        />
                      </FormField>
                      <FormField
                        label="Pemeriksaan"
                        htmlFor={`examination-${appointment.id}`}
                        className="sm:col-span-2"
                      >
                        <Textarea
                          id={`examination-${appointment.id}`}
                          name="examination"
                        />
                      </FormField>
                      <FormField
                        label="Berat (kg)"
                        htmlFor={`weight-${appointment.id}`}
                      >
                        <Input
                          id={`weight-${appointment.id}`}
                          name="weightKg"
                          type="number"
                          step="0.01"
                        />
                      </FormField>
                      <FormField
                        label="Suhu (C)"
                        htmlFor={`temperature-${appointment.id}`}
                      >
                        <Input
                          id={`temperature-${appointment.id}`}
                          name="temperatureC"
                          type="number"
                          step="0.1"
                        />
                      </FormField>
                      <FormField
                        label="Detak jantung"
                        htmlFor={`heart-rate-${appointment.id}`}
                      >
                        <Input
                          id={`heart-rate-${appointment.id}`}
                          name="heartRate"
                          type="number"
                        />
                      </FormField>
                      <FormField
                        label="Frekuensi napas"
                        htmlFor={`respiratory-rate-${appointment.id}`}
                      >
                        <Input
                          id={`respiratory-rate-${appointment.id}`}
                          name="respiratoryRate"
                          type="number"
                        />
                      </FormField>
                      <FormField
                        label="Diagnosis"
                        htmlFor={`diagnosis-${appointment.id}`}
                        required
                      >
                        <Input
                          id={`diagnosis-${appointment.id}`}
                          name="diagnosis"
                          required
                        />
                      </FormField>
                      <FormField
                        label="Tindakan"
                        htmlFor={`treatment-${appointment.id}`}
                        required
                      >
                        <Input
                          id={`treatment-${appointment.id}`}
                          name="treatment"
                          required
                        />
                      </FormField>
                      <FormField
                        label="Obat"
                        htmlFor={`medication-${appointment.id}`}
                      >
                        <Input
                          id={`medication-${appointment.id}`}
                          name="medication"
                        />
                      </FormField>
                      <FormField
                        label="Dosis"
                        htmlFor={`dosage-${appointment.id}`}
                      >
                        <Input id={`dosage-${appointment.id}`} name="dosage" />
                      </FormField>
                      <FormField
                        label="Instruksi penggunaan"
                        htmlFor={`instructions-${appointment.id}`}
                        className="sm:col-span-2"
                      >
                        <Textarea
                          id={`instructions-${appointment.id}`}
                          name="instructions"
                        />
                      </FormField>
                      <FormField
                        label="Catatan dokter"
                        htmlFor={`record-notes-${appointment.id}`}
                        className="sm:col-span-2"
                      >
                        <Textarea
                          id={`record-notes-${appointment.id}`}
                          name="notes"
                        />
                      </FormField>
                      <label className="flex items-center gap-3 text-sm font-medium text-text-primary sm:col-span-2">
                        <Checkbox name="publishToCustomer" />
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
            <h3 className="text-xl font-semibold text-text-primary">
              Catat vaksinasi
            </h3>
            <form
              action={createVaccinationRecordAction}
              className="mt-6 grid gap-5 sm:grid-cols-2"
            >
              <FormField label="Hewan" htmlFor="vaccination-pet" required>
                <Select id="vaccination-pet" name="petId" required>
                  {pets.map((pet) => (
                    <option key={pet.id} value={pet.id}>
                      {pet.name}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField label="Vaksin" htmlFor="vaccination-vaccine" required>
                <Select id="vaccination-vaccine" name="vaccineId" required>
                  {vaccines.map((vaccine) => (
                    <option key={vaccine.id} value={vaccine.id}>
                      {vaccine.name}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField
                label="Tanggal pemberian"
                htmlFor="vaccination-administered-at"
                required
              >
                <Input
                  id="vaccination-administered-at"
                  name="administeredAt"
                  type="datetime-local"
                  required
                />
              </FormField>
              <FormField label="Batch/lot" htmlFor="vaccination-batch">
                <Input id="vaccination-batch" name="batchNumber" />
              </FormField>
              <FormField
                label="Jadwal berikutnya"
                htmlFor="vaccination-next-due"
              >
                <Input
                  id="vaccination-next-due"
                  name="nextDueAt"
                  type="datetime-local"
                />
              </FormField>
              <FormField
                label="Catatan"
                htmlFor="vaccination-notes"
                className="sm:col-span-2"
              >
                <Textarea id="vaccination-notes" name="notes" />
              </FormField>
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
