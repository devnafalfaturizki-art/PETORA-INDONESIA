import { PortalShell } from "@/components/layout/portal-shell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PetForm } from "@/components/customer/pet-form";
import { requirePermission } from "@/lib/auth/require-permission";
import { PERMISSIONS } from "@/lib/permissions";
import { prisma } from "@/lib/db";
import { deactivatePetAction } from "@/features/pets/actions";
import { createAppointmentAction } from "@/features/appointments/actions";
import { createCustomerOrderAction } from "@/features/sales/actions";
import { markNotificationReadAction } from "@/features/notifications/actions";
import { formatDate, formatDateTime } from "@/lib/date";
import { getEnabledModules } from "@/lib/modules";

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
    orderError?: string;
    orderCreated?: string;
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
    ? errors[params.appointmentError]
    : undefined;
  const orderError = params.orderError ? errors[params.orderError] : undefined;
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
        <p className="text-sm font-semibold text-forest/60">Dashboard</p>
        <h2 className="mt-2 text-3xl font-semibold text-forest">
          Aktivitas hewan
        </h2>
        {error && (
          <p role="alert" className="mt-6 text-sm font-medium text-red-700">
            {error}
          </p>
        )}
        {params.petCreated && (
          <p role="status" className="mt-6 text-sm font-medium text-forest">
            Profil hewan berhasil ditambahkan.
          </p>
        )}
        {params.petUpdated && (
          <p role="status" className="mt-6 text-sm font-medium text-forest">
            Profil hewan berhasil diperbarui.
          </p>
        )}
        {params.petDeactivated && (
          <p role="status" className="mt-6 text-sm font-medium text-forest">
            Profil hewan berhasil dinonaktifkan.
          </p>
        )}
        {appointmentError && (
          <p role="alert" className="mt-6 text-sm font-medium text-red-700">
            {appointmentError}
          </p>
        )}
        {params.appointmentCreated && (
          <p role="status" className="mt-6 text-sm font-medium text-forest">
            Appointment berhasil dibuat dan menunggu konfirmasi.
          </p>
        )}
        {orderError && (
          <p role="alert" className="mt-6 text-sm font-medium text-red-700">
            {orderError}
          </p>
        )}
        {params.orderCreated && (
          <p role="status" className="mt-6 text-sm font-medium text-forest">
            Pesanan berhasil dibuat.
          </p>
        )}

        {!profile ? (
          <Card className="mt-8">
            <p className="font-semibold text-forest">
              Profil pelanggan belum tersedia
            </p>
            <p className="mt-2 text-sm text-foreground/65">
              Hubungi admin untuk menghubungkan akun ini dengan profil
              pelanggan.
            </p>
          </Card>
        ) : (
          <div className="mt-8 space-y-8">
            {notifications.length > 0 && (
              <section>
                <h3 className="text-xl font-semibold text-forest">
                  Notifikasi
                </h3>
                <div className="mt-4 grid gap-4">
                  {notifications.map((notification) => (
                    <Card key={notification.id}>
                      <p className="font-semibold text-forest">
                        {notification.title}
                      </p>
                      <p className="mt-2 text-sm text-foreground/65">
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
                <h3 className="text-xl font-semibold text-forest">
                  Riwayat pesanan
                </h3>
                <div className="mt-4 grid gap-4">
                  {orders.map((order) => {
                    const payment = order.payments.find(
                      (item) => item.status === "VERIFIED",
                    );
                    return (
                      <Card key={order.id}>
                        <p className="font-semibold text-forest">
                          {order.reference} · {order.status}
                        </p>
                        <p className="mt-2 text-sm text-foreground/65">
                          {order.items
                            .map((item) => `${item.product.name} x${item.quantity}`)
                            .join(", ")}
                        </p>
                        <p className="mt-1 text-sm text-foreground/65">
                          Status pesanan:{" "}
                          {order.orderStatus}
                          {" · "}Status pelayanan:{" "}
                          {order.fulfillmentStatus}
                        </p>
                        <p className="mt-1 text-sm text-foreground/65">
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
                <h3 className="text-xl font-semibold text-forest">Katalog</h3>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {products.map((product) => (
                    <Card key={product.id}>
                      <p className="font-semibold text-forest">
                        {product.name}
                      </p>
                      <p className="mt-2 text-sm text-foreground/65">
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
                        <input
                          name="quantity"
                          type="number"
                          min="1"
                          max={product.stockQuantity}
                          defaultValue="1"
                          className="min-h-11 rounded-xl border bg-white px-4"
                        />
                        <select
                          name="paymentMethod"
                          required
                          className="min-h-11 rounded-xl border bg-white px-4"
                        >
                          <option value="CASH">Tunai</option>
                          <option value="CARD">Kartu</option>
                          <option value="TRANSFER">Transfer</option>
                          <option value="QRIS">QRIS</option>
                        </select>
                        <Button type="submit">Pesan</Button>
                      </form>
                    </Card>
                  ))}
                </div>
              </section>
            )}

            <Card>
              <h3 className="text-xl font-semibold text-forest">
                Buat appointment
              </h3>
              {profile.pets.length === 0 || services.length === 0 ? (
                <p className="mt-3 text-sm text-foreground/65">
                  Tambahkan profil hewan dan tunggu layanan tersedia.
                </p>
              ) : (
                <form
                  action={createAppointmentAction}
                  className="mt-6 grid gap-5 sm:grid-cols-2"
                >
                  <label className="text-sm font-medium text-forest">
                    Hewan
                    <select
                      name="petId"
                      required
                      className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                    >
                      {profile.pets.map((pet) => (
                        <option key={pet.id} value={pet.id}>
                          {pet.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-sm font-medium text-forest">
                    Layanan
                    <select
                      name="serviceId"
                      required
                      className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                    >
                      {services.map((service) => (
                        <option key={service.id} value={service.id}>
                          {service.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-sm font-medium text-forest">
                    Jadwal
                    <input
                      name="scheduledAt"
                      type="datetime-local"
                      required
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
                  <Button className="sm:col-span-2">Buat appointment</Button>
                </form>
              )}
            </Card>

            {profile.appointments.length > 0 && (
              <section>
                <h3 className="text-xl font-semibold text-forest">
                  Appointment
                </h3>
                <div className="mt-4 grid gap-4">
                  {profile.appointments.map((appointment) => (
                    <Card key={appointment.id}>
                      <p className="font-semibold text-forest">
                        {appointment.pet.name} ·{" "}
                        {appointmentStatusLabels[appointment.status]}
                      </p>
                      <p className="mt-2 text-sm text-foreground/65">
                        {formatDateTime(appointment.scheduledAt)}
                      </p>
                      <p className="mt-1 text-sm text-foreground/65">
                        {appointment.services
                          .map(({ service }) => service.name)
                          .join(", ")}
                      </p>
                    </Card>
                  ))}
                </div>
              </section>
            )}

            {medicalRecords.length > 0 && (
              <section>
                <h3 className="text-xl font-semibold text-forest">
                  Rekam medis yang dibagikan
                </h3>
                <div className="mt-4 grid gap-4">
                  {medicalRecords.map((record) => (
                    <Card key={record.id}>
                      <p className="font-semibold text-forest">
                        {record.pet.name} · {formatDate(record.createdAt)}
                      </p>
                      <p className="mt-3 text-sm text-foreground/75">
                        Keluhan: {record.chiefComplaint}
                      </p>
                      {record.examination && (
                        <p className="mt-2 text-sm text-foreground/75">
                          Pemeriksaan: {record.examination}
                        </p>
                      )}
                      {record.diagnoses.map((diagnosis) => (
                        <p
                          key={diagnosis.id}
                          className="mt-2 text-sm text-foreground/75"
                        >
                          Diagnosis: {diagnosis.description}
                        </p>
                      ))}
                      {record.treatments.map((treatment) => (
                        <p
                          key={treatment.id}
                          className="mt-2 text-sm text-foreground/75"
                        >
                          Tindakan: {treatment.description}
                        </p>
                      ))}
                      {record.prescriptions.flatMap(({ items }) =>
                        items.map((item) => (
                          <p
                            key={item.id}
                            className="mt-2 text-sm text-foreground/75"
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
                <h3 className="text-xl font-semibold text-forest">
                  Riwayat vaksinasi
                </h3>
                <div className="mt-4 grid gap-4">
                  {vaccinationRecords.map((record) => (
                    <Card key={record.id}>
                      <p className="font-semibold text-forest">
                        {record.pet.name} · {record.vaccine.name}
                      </p>
                      <p className="mt-2 text-sm text-foreground/65">
                        Diberikan {formatDate(record.administeredAt)}
                      </p>
                      {record.nextDueAt && (
                        <p className="mt-1 text-sm text-foreground/65">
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
              <Card>
                <p className="font-semibold text-forest">Belum ada hewan</p>
                <p className="mt-2 text-sm text-foreground/65">
                  Tambahkan profil hewan untuk mulai mengelola data.
                </p>
              </Card>
            ) : (
              profile.pets.map((pet) => (
                <div key={pet.id} className="space-y-4">
                  <PetForm pet={pet} title={`Edit ${pet.name}`} />
                  <form action={deactivatePetAction}>
                    <input type="hidden" name="petId" value={pet.id} />
                    <Button
                      variant="secondary"
                      type="submit"
                      className="border-red-300 text-red-700"
                    >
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
