import { PortalShell } from "@/components/layout/portal-shell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PetForm } from "@/components/customer/pet-form";
import { CancelAppointmentForm } from "@/components/customer/cancel-appointment-form";
import { NotificationPreferencesForm } from "@/components/customer/notification-preferences-form";
import { requirePermission } from "@/lib/auth/require-permission";
import { PERMISSIONS } from "@/lib/permissions";
import { prisma } from "@/lib/db";
import { deactivatePetAction } from "@/features/pets/actions";
import { createAppointmentAction } from "@/features/appointments/actions";
import { createCustomerOrderAction } from "@/features/sales/actions";
import { markNotificationReadAction } from "@/features/notifications/actions";
import { formatDate, formatDateTime } from "@/lib/date";
import { getEnabledModules } from "@/lib/modules";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Alert } from "@/components/ui/alert";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

export const instant = false;

const errors: Record<string, string> = {
  invalid: "Periksa semua input profil hewan.",
  profile: "Profil pelanggan belum tersedia.",
  forbidden: "Hewan tersebut bukan milik akun ini.",
  "not-found": "Profil hewan tidak ditemukan.",
  system: "Terjadi gangguan sistem. Coba lagi.",
  service: "Layanan tidak tersedia.",
  order: "Pesanan tidak dapat diproses.",
  stock: "Stok produk tidak mencukupi.",
};

const appointmentErrors: Record<string, string> = {
  invalid: "Periksa semua input appointment.",
  "appointment-invalid": "Periksa input appointment.",
  profile: "Profil pelanggan belum tersedia.",
  forbidden: "Appointment tersebut bukan milik akun ini.",
  "not-found": "Appointment tidak ditemukan.",
  transition: "Appointment tidak dapat dibatalkan pada status atau jadwal ini.",
  system: "Terjadi gangguan sistem. Coba lagi.",
  service: "Layanan tidak tersedia.",
};

const appointmentStatusLabels = {
  REQUESTED: "Menunggu konfirmasi",
  CONFIRMED: "Dikonfirmasi",
  CHECKED_IN: "Sudah check-in",
  IN_PROGRESS: "Sedang diperiksa",
  COMPLETED: "Selesai",
  CANCELLED: "Dibatalkan",
};

export default async function CustomerPage({
  searchParams,
}: {
  searchParams: Promise<{
    petError?: string;
    petCreated?: string;
    petUpdated?: string;
    petDeactivated?: string;
    appointmentError?: string;
    appointmentCreated?: string;
    appointmentCancelled?: string;
    orderError?: string;
    orderCreated?: string;
    notificationPreferencesError?: string;
    notificationPreferencesUpdated?: string;
  }>;
}) {
  const session = await requirePermission(PERMISSIONS.CUSTOMER_PORTAL);

  const params = await searchParams;
  const enabledModules = await getEnabledModules();
  const clinicEnabled = enabledModules.has("clinic");
  const petshopEnabled = enabledModules.has("petshop");
  const [profile, services, products] = await Promise.all([
    prisma.customerProfile.findUnique({
      where: { userId: session.userId },
      include: {
        pets: {
          where: { active: true },
          orderBy: { createdAt: "desc" },
        },
        appointments: {
          include: {
            pet: { select: { name: true } },
            services: { include: { service: { select: { name: true } } } },
          },
          orderBy: { scheduledAt: "desc" },
        },
      },
    }),
    clinicEnabled
      ? prisma.service.findMany({
          where: { active: true },
          orderBy: { name: "asc" },
        })
      : Promise.resolve([]),
    petshopEnabled
      ? prisma.product.findMany({
          where: { active: true, stockQuantity: { gt: 0 } },
          include: { category: { select: { name: true } } },
          orderBy: { name: "asc" },
        })
      : Promise.resolve([]),
  ]);
  const [medicalRecords, vaccinationRecords] =
    profile && clinicEnabled
      ? await Promise.all([
          prisma.medicalRecord.findMany({
            where: {
              visibleToCustomer: true,
              pet: { customerProfileId: profile.id },
            },
            include: {
              pet: { select: { name: true } },
              vitalSigns: true,
              diagnoses: true,
              treatments: true,
              prescriptions: { include: { items: true } },
            },
            orderBy: { createdAt: "desc" },
          }),
          prisma.vaccinationRecord.findMany({
            where: { pet: { customerProfileId: profile.id } },
            include: {
              pet: { select: { name: true } },
              vaccine: { select: { name: true } },
            },
            orderBy: { administeredAt: "desc" },
          }),
        ])
      : [[], []];

  const error = params.petError ? errors[params.petError] : undefined;
  const appointmentError = params.appointmentError
    ? appointmentErrors[params.appointmentError]
    : undefined;
  const orderError = params.orderError ? errors[params.orderError] : undefined;
  const notificationPreferencesError =
    params.notificationPreferencesError === "invalid"
      ? "Periksa pilihan consent notifikasi."
      : params.notificationPreferencesError === "profile"
        ? "Profil pelanggan belum tersedia."
        : params.notificationPreferencesError === "system"
          ? "Consent notifikasi gagal disimpan."
          : undefined;
  const notifications = profile
    ? await prisma.notification.findMany({
        where: { customerProfileId: profile.id },
        orderBy: { createdAt: "desc" },
      })
    : [];

  const orders =
    profile && petshopEnabled
      ? await prisma.sale.findMany({
          where: { customerProfileId: profile.id },
          include: {
            items: { include: { product: { select: { name: true } } } },
            payments: true,
          },
          orderBy: { createdAt: "desc" },
          take: 20,
        })
      : [];

  return (
    <PortalShell role="CUSTOMER" permissions={session.permissions}>
      <section>
        <PageHeader
          eyebrow="Dashboard"
          title="Aktivitas hewan"
          description="Pantau profil hewan, appointment, riwayat kesehatan, dan pesanan."
        />
        {error && (
          <Alert variant="danger" className="mt-6">
            {error}
          </Alert>
        )}
        {params.petCreated && (
          <Alert variant="success" className="mt-6">
            Profil hewan berhasil ditambahkan.
          </Alert>
        )}
        {params.petUpdated && (
          <Alert variant="success" className="mt-6">
            Profil hewan berhasil diperbarui.
          </Alert>
        )}
        {params.petDeactivated && (
          <Alert variant="success" className="mt-6">
            Profil hewan berhasil dinonaktifkan.
          </Alert>
        )}
        {appointmentError && (
          <Alert variant="danger" className="mt-6">
            {appointmentError}
          </Alert>
        )}
        {params.appointmentCreated && (
          <Alert variant="success" className="mt-6">
            Appointment berhasil dibuat dan menunggu konfirmasi.
          </Alert>
        )}
        {params.appointmentCancelled && (
          <Alert variant="success" className="mt-6">
            Appointment berhasil dibatalkan.
          </Alert>
        )}
        {orderError && (
          <Alert variant="danger" className="mt-6">
            {orderError}
          </Alert>
        )}
        {params.orderCreated && (
          <Alert variant="success" className="mt-6">
            Pesanan berhasil dibuat.
          </Alert>
        )}
        {notificationPreferencesError && (
          <Alert variant="danger" className="mt-6">
            {notificationPreferencesError}
          </Alert>
        )}
        {params.notificationPreferencesUpdated && (
          <Alert variant="success" className="mt-6">
            Consent notifikasi berhasil diperbarui.
          </Alert>
        )}

        {!profile ? (
          <EmptyState
            className="mt-8"
            title="Profil pelanggan belum tersedia"
            description="Hubungi admin untuk menghubungkan akun ini dengan profil pelanggan."
          />
        ) : (
          <div className="mt-8 space-y-8">
            <NotificationPreferencesForm
              emailNotificationsEnabled={profile.emailNotificationsEnabled}
              whatsappNotificationsEnabled={
                profile.whatsappNotificationsEnabled
              }
            />

            {notifications.length > 0 && (
              <section>
                <h3 className="text-xl font-semibold text-text-primary">
                  Notifikasi
                </h3>
                <div className="mt-4 grid gap-4">
                  {notifications.map((notification) => (
                    <Card key={notification.id}>
                      <p className="font-semibold text-text-primary">
                        {notification.title}
                      </p>
                      <p className="mt-2 text-sm text-text-secondary">
                        {notification.message}
                      </p>
                      {!notification.readAt && (
                        <form
                          action={markNotificationReadAction}
                          className="mt-4"
                        >
                          <input
                            type="hidden"
                            name="id"
                            value={notification.id}
                          />
                          <Button variant="secondary" type="submit">
                            Tandai dibaca
                          </Button>
                        </form>
                      )}
                    </Card>
                  ))}
                </div>
              </section>
            )}

            {orders.length > 0 && (
              <section>
                <h3 className="text-xl font-semibold text-text-primary">
                  Riwayat pesanan
                </h3>
                <div className="mt-4 grid gap-4">
                  {orders.map((order) => {
                    const payment = order.payments.find(
                      (item) => item.status === "VERIFIED",
                    );
                    return (
                      <Card key={order.id}>
                        <p className="font-semibold text-text-primary">
                          {order.reference} · {order.status}
                        </p>
                        <p className="mt-2 text-sm text-text-secondary">
                          {order.items
                            .map(
                              (item) =>
                                `${item.product.name} x${item.quantity}`,
                            )
                            .join(", ")}
                        </p>
                        <p className="mt-1 text-sm text-text-secondary">
                          Status pesanan: {order.orderStatus}
                          {" · "}Status pelayanan: {order.fulfillmentStatus}
                        </p>
                        <p className="mt-1 text-sm text-text-secondary">
                          Pembayaran:{" "}
                          {payment
                            ? "Diverifikasi"
                            : order.payments.length > 0
                              ? order.payments[0].status
                              : "Belum ada pembayaran"}
                        </p>
                      </Card>
                    );
                  })}
                </div>
              </section>
            )}

            {products.length > 0 && (
              <section>
                <h3 className="text-xl font-semibold text-text-primary">
                  Katalog
                </h3>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {products.map((product) => (
                    <Card key={product.id}>
                      <p className="font-semibold text-text-primary">
                        {product.name}
                      </p>
                      <p className="mt-2 text-sm text-text-secondary">
                        {product.category.name} · Rp
                        {product.salePrice.toString()}
                      </p>
                      <form
                        action={createCustomerOrderAction}
                        className="mt-4 grid gap-3"
                      >
                        <input
                          type="hidden"
                          name="productId"
                          value={product.id}
                        />
                        <Input
                          name="quantity"
                          type="number"
                          min="1"
                          max={product.stockQuantity}
                          defaultValue="1"
                        />
                        <Select name="paymentMethod" required>
                          <option value="CASH">Tunai</option>
                          <option value="CARD">Kartu</option>
                          <option value="TRANSFER">Transfer</option>
                          <option value="QRIS">QRIS</option>
                        </Select>
                        <Button type="submit">Pesan</Button>
                      </form>
                    </Card>
                  ))}
                </div>
              </section>
            )}

            <Card>
              <h3 className="text-xl font-semibold text-text-primary">
                Buat appointment
              </h3>
              {profile.pets.length === 0 || services.length === 0 ? (
                <p className="mt-3 text-sm text-text-secondary">
                  Tambahkan profil hewan dan tunggu layanan tersedia.
                </p>
              ) : (
                <form
                  action={createAppointmentAction}
                  className="mt-6 grid gap-5 sm:grid-cols-2"
                >
                  <FormField label="Hewan" htmlFor="appointment-pet" required>
                    <Select id="appointment-pet" name="petId" required>
                      {profile.pets.map((pet) => (
                        <option key={pet.id} value={pet.id}>
                          {pet.name}
                        </option>
                      ))}
                    </Select>
                  </FormField>
                  <FormField
                    label="Layanan"
                    htmlFor="appointment-service"
                    required
                  >
                    <Select id="appointment-service" name="serviceId" required>
                      {services.map((service) => (
                        <option key={service.id} value={service.id}>
                          {service.name}
                        </option>
                      ))}
                    </Select>
                  </FormField>
                  <FormField
                    label="Jadwal"
                    htmlFor="appointment-scheduled-at"
                    required
                  >
                    <Input
                      id="appointment-scheduled-at"
                      name="scheduledAt"
                      type="datetime-local"
                      required
                    />
                  </FormField>
                  <FormField
                    label="Catatan"
                    htmlFor="appointment-notes"
                    className="sm:col-span-2"
                  >
                    <Textarea id="appointment-notes" name="notes" />
                  </FormField>
                  <Button className="sm:col-span-2">Buat appointment</Button>
                </form>
              )}
            </Card>

            {profile.appointments.length > 0 && (
              <section>
                <h3 className="text-xl font-semibold text-text-primary">
                  Appointment
                </h3>
                <div className="mt-4 grid gap-4">
                  {profile.appointments.map((appointment) => (
                    <Card key={appointment.id}>
                      <p className="font-semibold text-text-primary">
                        {appointment.pet.name} ·{" "}
                        {appointmentStatusLabels[appointment.status]}
                      </p>
                      <p className="mt-2 text-sm text-text-secondary">
                        {formatDateTime(appointment.scheduledAt)}
                      </p>
                      <p className="mt-1 text-sm text-text-secondary">
                        {appointment.services
                          .map(({ service }) => service.name)
                          .join(", ")}
                      </p>
                      {(appointment.status === "REQUESTED" ||
                        appointment.status === "CONFIRMED") && (
                        <div className="mt-4">
                          <CancelAppointmentForm
                            appointmentId={appointment.id}
                            scheduledAt={appointment.scheduledAt.toISOString()}
                          />
                        </div>
                      )}
                    </Card>
                  ))}
                </div>
              </section>
            )}

            {medicalRecords.length > 0 && (
              <section>
                <h3 className="text-xl font-semibold text-text-primary">
                  Rekam medis yang dibagikan
                </h3>
                <div className="mt-4 grid gap-4">
                  {medicalRecords.map((record) => (
                    <Card key={record.id}>
                      <p className="font-semibold text-text-primary">
                        {record.pet.name} · {formatDate(record.createdAt)}
                      </p>
                      <p className="mt-3 text-sm text-text-secondary">
                        Keluhan: {record.chiefComplaint}
                      </p>
                      {record.examination && (
                        <p className="mt-2 text-sm text-text-secondary">
                          Pemeriksaan: {record.examination}
                        </p>
                      )}
                      {record.diagnoses.map((diagnosis) => (
                        <p
                          key={diagnosis.id}
                          className="mt-2 text-sm text-text-secondary"
                        >
                          Diagnosis: {diagnosis.description}
                        </p>
                      ))}
                      {record.treatments.map((treatment) => (
                        <p
                          key={treatment.id}
                          className="mt-2 text-sm text-text-secondary"
                        >
                          Tindakan: {treatment.description}
                        </p>
                      ))}
                      {record.prescriptions.flatMap(({ items }) =>
                        items.map((item) => (
                          <p
                            key={item.id}
                            className="mt-2 text-sm text-text-secondary"
                          >
                            Resep: {item.name} · {item.dosage} ·{" "}
                            {item.instructions}
                          </p>
                        )),
                      )}
                    </Card>
                  ))}
                </div>
              </section>
            )}

            {vaccinationRecords.length > 0 && (
              <section>
                <h3 className="text-xl font-semibold text-text-primary">
                  Riwayat vaksinasi
                </h3>
                <div className="mt-4 grid gap-4">
                  {vaccinationRecords.map((record) => (
                    <Card key={record.id}>
                      <p className="font-semibold text-text-primary">
                        {record.pet.name} · {record.vaccine.name}
                      </p>
                      <p className="mt-2 text-sm text-text-secondary">
                        Diberikan {formatDate(record.administeredAt)}
                      </p>
                      {record.nextDueAt && (
                        <p className="mt-1 text-sm text-text-secondary">
                          Jadwal berikutnya {formatDate(record.nextDueAt)}
                        </p>
                      )}
                    </Card>
                  ))}
                </div>
              </section>
            )}

            <PetForm title="Tambah profil hewan" />

            {profile.pets.length === 0 ? (
              <EmptyState
                title="Belum ada hewan"
                description="Tambahkan profil hewan untuk mulai mengelola data."
              />
            ) : (
              profile.pets.map((pet) => (
                <div key={pet.id} className="space-y-4">
                  <PetForm pet={pet} title={`Edit ${pet.name}`} />
                  <form action={deactivatePetAction}>
                    <input type="hidden" name="petId" value={pet.id} />
                    <Button variant="danger" type="submit">
                      Nonaktifkan {pet.name}
                    </Button>
                  </form>
                </div>
              ))
            )}
          </div>
        )}
      </section>
    </PortalShell>
  );
}
