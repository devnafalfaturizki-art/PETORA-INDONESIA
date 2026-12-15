import { PortalShell } from "@/components/layout/portal-shell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { prisma } from "@/lib/db";
import { createCustomerAction } from "@/features/customers/actions";
import { createServiceAction } from "@/features/services/actions";
import {
  createVeterinarianAction,
  createGroomerAction,
} from "@/features/users/actions";
import { createVaccineAction } from "@/features/vaccinations/actions";
import {
  createCategoryAction,
  createSupplierAction,
  createProductAction,
  stockInAction,
} from "@/features/inventory/actions";
import { createSaleAction, refundSaleAction } from "@/features/sales/actions";
import {
  createPurchaseOrderAction,
  receivePurchaseOrderAction,
} from "@/features/purchase-orders/actions";
import { NotificationPanel } from "@/components/admin/notification-panel";
import { DashboardSummary } from "@/components/admin/dashboard-summary";
import { requirePermission } from "@/lib/auth/require-permission";
import { PERMISSIONS } from "@/lib/permissions";
import { getEnabledModules } from "@/lib/modules";

export const instant = false;

const errors: Record<string, string> = {
  invalid: "Periksa input pelanggan dan gunakan password minimal 12 karakter.",
  system: "Pelanggan gagal dibuat. Coba lagi.",
  invalidService: "Periksa nama, harga, dan durasi layanan.",
  invalidVeterinarian: "Periksa data dokter dan password awal.",
  invalidVaccine: "Periksa nama vaksin.",
  systemService: "Layanan gagal dibuat.",
  systemVeterinarian: "Dokter gagal dibuat.",
  systemVaccine: "Vaksin gagal dibuat.",
  invalidGroomer: "Periksa data groomer dan password awal.",
  systemGroomer: "Groomer gagal dibuat.",
  invalidInventory: "Periksa input kategori, supplier, atau produk.",
  systemInventory: "Operasi inventori gagal.",
  invalidSale: "Periksa produk, jumlah, dan metode pembayaran.",
  systemSale: "Penjualan gagal diproses.",
  stockSale: "Stok tidak mencukupi untuk penjualan.",
  invalidPurchaseOrder: "Periksa supplier, produk, jumlah, dan harga.",
  systemPurchaseOrder: "Purchase order gagal diproses.",
};

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{
    customerError?: string;
    customerCreated?: string;
    serviceError?: string;
    serviceCreated?: string;
    veterinarianError?: string;
    veterinarianCreated?: string;
    vaccineError?: string;
    vaccineCreated?: string;
    inventoryError?: string;
    inventoryCreated?: string;
    saleError?: string;
    saleCreated?: string;
    saleRefunded?: string;
    purchaseOrderError?: string;
    purchaseOrderCreated?: string;
    purchaseOrderReceived?: string;
    groomerError?: string;
    groomerCreated?: string;
  }>;
}) {
  const session = await requirePermission(PERMISSIONS.BUSINESS_MANAGE);

  const params = await searchParams;
  const enabledModules = await getEnabledModules();
  const clinicEnabled = enabledModules.has("clinic");
  const petshopEnabled = enabledModules.has("petshop");
  const groomingEnabled = enabledModules.has("grooming");
  const [
    customers,
    services,
    veterinarians,
    vaccines,
    categories,
    products,
    sales,
    suppliers,
    purchaseOrders,
  ] = await Promise.all([
    prisma.customerProfile.findMany({
      include: {
        user: { select: { name: true, email: true, active: true } },
        _count: { select: { pets: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    clinicEnabled
      ? prisma.service.findMany({ orderBy: { name: "asc" }, take: 100 })
      : Promise.resolve([]),
    clinicEnabled
      ? prisma.veterinarianProfile.findMany({
          include: {
            user: { select: { name: true, email: true, active: true } },
          },
          orderBy: { createdAt: "desc" },
          take: 100,
        })
      : Promise.resolve([]),
    clinicEnabled
      ? prisma.vaccine.findMany({ orderBy: { name: "asc" }, take: 100 })
      : Promise.resolve([]),
    petshopEnabled
      ? prisma.productCategory.findMany({
          orderBy: { name: "asc" },
          take: 100,
        })
      : Promise.resolve([]),
    petshopEnabled
      ? prisma.product.findMany({
          include: { category: { select: { name: true } } },
          orderBy: { name: "asc" },
          take: 100,
        })
      : Promise.resolve([]),
    petshopEnabled
      ? prisma.sale.findMany({
          include: {
            items: { include: { product: { select: { name: true } } } },
            payments: true,
          },
          orderBy: { createdAt: "desc" },
          take: 20,
        })
      : Promise.resolve([]),
    petshopEnabled
      ? prisma.supplier.findMany({ orderBy: { name: "asc" }, take: 100 })
      : Promise.resolve([]),
    petshopEnabled
      ? prisma.purchaseOrder.findMany({
          include: {
            supplier: { select: { name: true } },
            items: { include: { product: { select: { name: true } } } },
          },
          orderBy: { createdAt: "desc" },
          take: 50,
        })
      : Promise.resolve([]),
  ]);
  const errorKey =
    params.customerError ??
    (params.serviceError === "invalid"
      ? "invalidService"
      : params.serviceError === "system"
        ? "systemService"
        : undefined) ??
    (params.veterinarianError === "invalid"
      ? "invalidVeterinarian"
      : params.veterinarianError === "system"
        ? "systemVeterinarian"
        : undefined) ??
    (params.vaccineError === "invalid"
      ? "invalidVaccine"
      : params.vaccineError === "system"
        ? "systemVaccine"
        : undefined) ??
    (params.inventoryError === "invalid"
      ? "invalidInventory"
      : params.inventoryError === "system"
        ? "systemInventory"
        : undefined) ??
    (params.saleError === "invalid"
      ? "invalidSale"
      : params.saleError === "system"
        ? "systemSale"
        : params.saleError === "stock"
          ? "stockSale"
          : undefined) ??
    (params.purchaseOrderError === "invalid"
      ? "invalidPurchaseOrder"
      : params.purchaseOrderError === "system"
        ? "systemPurchaseOrder"
        : undefined) ??
    (params.groomerError === "invalid"
      ? "invalidGroomer"
      : params.groomerError === "system"
        ? "systemGroomer"
        : undefined);
  const error = errorKey ? errors[errorKey] : undefined;

  return (
    <PortalShell role="OWNER" permissions={session.permissions}>
      <section>
        <p className="text-sm font-semibold text-forest/60">Dashboard</p>
        <h2 className="mt-2 text-3xl font-semibold text-forest">
          Ringkasan operasional
        </h2>
        {error && (
          <p role="alert" className="mt-6 text-sm font-medium text-red-700">
            {error}
          </p>
        )}
        {params.customerCreated && (
          <p role="status" className="mt-6 text-sm font-medium text-forest">
            Akun pelanggan berhasil dibuat.
          </p>
        )}
        {params.serviceCreated && (
          <p role="status" className="mt-6 text-sm font-medium text-forest">
            Layanan berhasil dibuat.
          </p>
        )}
        {params.veterinarianCreated && (
          <p role="status" className="mt-6 text-sm font-medium text-forest">
            Akun dokter berhasil dibuat.
          </p>
        )}
        {params.vaccineCreated && (
          <p role="status" className="mt-6 text-sm font-medium text-forest">
            Vaksin berhasil dibuat.
          </p>
        )}
        {params.inventoryCreated && (
          <p role="status" className="mt-6 text-sm font-medium text-forest">
            Data inventori berhasil disimpan.
          </p>
        )}
        {params.saleCreated && (
          <p role="status" className="mt-6 text-sm font-medium text-forest">
            Penjualan berhasil dibuat dan stok diperbarui.
          </p>
        )}
        {params.saleRefunded && (
          <p role="status" className="mt-6 text-sm font-medium text-forest">
            Penjualan berhasil direfund dan stok dikembalikan.
          </p>
        )}
        {params.purchaseOrderCreated && (
          <p role="status" className="mt-6 text-sm font-medium text-forest">
            Purchase order berhasil dibuat.
          </p>
        )}
        {params.purchaseOrderReceived && (
          <p role="status" className="mt-6 text-sm font-medium text-forest">
            Purchase order diterima dan stok diperbarui.
          </p>
        )}
        {params.groomerCreated && (
          <p role="status" className="mt-6 text-sm font-medium text-forest">
            Akun groomer berhasil dibuat.
          </p>
        )}

        <DashboardSummary />

        <section className="mt-8">
          <Card>
            <h3 className="text-xl font-semibold text-forest">
              Buat akun pelanggan
            </h3>
            <form
              action={createCustomerAction}
              className="mt-6 grid gap-5 sm:grid-cols-2"
            >
              <label className="text-sm font-medium text-forest">
                Nama
                <input
                  name="name"
                  required
                  className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                />
              </label>
              <label className="text-sm font-medium text-forest">
                Email
                <input
                  name="email"
                  type="email"
                  required
                  className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                />
              </label>
              <label className="text-sm font-medium text-forest">
                Password awal
                <input
                  name="password"
                  type="password"
                  minLength={12}
                  required
                  className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                />
              </label>
              <label className="text-sm font-medium text-forest">
                Telepon
                <input
                  name="phone"
                  className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                />
              </label>
              <label className="text-sm font-medium text-forest sm:col-span-2">
                Alamat
                <textarea
                  name="address"
                  className="mt-2 min-h-24 w-full rounded-xl border bg-white px-4 py-3"
                />
              </label>
              <Button className="sm:col-span-2">Buat pelanggan</Button>
            </form>
          </Card>
        </section>

        <NotificationPanel />

        <section className="mt-8">
          <h3 className="text-xl font-semibold text-forest">
            Daftar pelanggan
          </h3>
          {customers.length === 0 ? (
            <Card className="mt-4">
              <p className="font-semibold text-forest">Belum ada pelanggan</p>
            </Card>
          ) : (
            <div className="mt-4 grid gap-4">
              {customers.map((customer) => (
                <Card key={customer.id}>
                  <p className="font-semibold text-forest">
                    {customer.user.name}
                  </p>
                  <p className="mt-1 text-sm text-foreground/65">
                    {customer.user.email} · {customer._count.pets} hewan
                  </p>
                </Card>
              ))}
            </div>
          )}
        </section>

        {clinicEnabled && (
        <section className="mt-8 grid gap-8 lg:grid-cols-2">
          <Card>
            <h3 className="text-xl font-semibold text-forest">
              Tambah layanan
            </h3>
            <form action={createServiceAction} className="mt-6 space-y-5">
              <label className="block text-sm font-medium text-forest">
                Nama layanan
                <input
                  name="name"
                  required
                  className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                />
              </label>
              <label className="block text-sm font-medium text-forest">
                Deskripsi
                <textarea
                  name="description"
                  className="mt-2 min-h-24 w-full rounded-xl border bg-white px-4 py-3"
                />
              </label>
              <label className="block text-sm font-medium text-forest">
                Harga (IDR)
                <input
                  name="price"
                  type="number"
                  min="1"
                  required
                  className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                />
              </label>
              <label className="block text-sm font-medium text-forest">
                Durasi (menit)
                <input
                  name="durationMinutes"
                  type="number"
                  min="1"
                  required
                  className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                />
              </label>
              <Button className="w-full">Simpan layanan</Button>
            </form>
          </Card>

          <Card>
            <h3 className="text-xl font-semibold text-forest">
              Tambah akun dokter
            </h3>
            <form action={createVeterinarianAction} className="mt-6 space-y-5">
              <label className="block text-sm font-medium text-forest">
                Nama dokter
                <input
                  name="name"
                  required
                  className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                />
              </label>
              <label className="block text-sm font-medium text-forest">
                Email
                <input
                  name="email"
                  type="email"
                  required
                  className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                />
              </label>
              <label className="block text-sm font-medium text-forest">
                Password awal
                <input
                  name="password"
                  type="password"
                  minLength={12}
                  required
                  className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                />
              </label>
              <label className="block text-sm font-medium text-forest">
                Nomor izin praktik
                <input
                  name="licenseNumber"
                  className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                />
              </label>
              <Button className="w-full">Buat dokter</Button>
            </form>
          </Card>
        </section>
        )}

        {groomingEnabled && (
        <section className="mt-8">
          <Card>
            <h3 className="text-xl font-semibold text-forest">
              Tambah akun groomer
            </h3>
            <form
              action={createGroomerAction}
              className="mt-6 grid gap-5 sm:grid-cols-3"
            >
              <label className="text-sm font-medium text-forest">
                Nama
                <input
                  name="name"
                  required
                  className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                />
              </label>
              <label className="text-sm font-medium text-forest">
                Email
                <input
                  name="email"
                  type="email"
                  required
                  className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                />
              </label>
              <label className="text-sm font-medium text-forest">
                Password awal
                <input
                  name="password"
                  type="password"
                  minLength={12}
                  required
                  className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                />
              </label>
              <Button className="sm:col-span-3">Buat groomer</Button>
            </form>
          </Card>
        </section>
        )}

        {clinicEnabled && (
        <section className="mt-8">
          <Card>
            <h3 className="text-xl font-semibold text-forest">Tambah vaksin</h3>
            <form
              action={createVaccineAction}
              className="mt-6 grid gap-5 sm:grid-cols-2"
            >
              <label className="text-sm font-medium text-forest">
                Nama vaksin
                <input
                  name="name"
                  required
                  className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                />
              </label>
              <label className="text-sm font-medium text-forest">
                Produsen
                <input
                  name="manufacturer"
                  className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                />
              </label>
              <Button className="sm:col-span-2">Simpan vaksin</Button>
            </form>
          </Card>
        </section>
        )}

        {clinicEnabled && (
        <section className="mt-8 grid gap-8 lg:grid-cols-3">
          <Card>
            <h3 className="font-semibold text-forest">Layanan aktif</h3>
            <p className="mt-2 text-sm text-foreground/65">
              {services.filter((service) => service.active).length} layanan
            </p>
          </Card>
          <Card>
            <h3 className="font-semibold text-forest">Dokter aktif</h3>
            <p className="mt-2 text-sm text-foreground/65">
              {veterinarians.filter((vet) => vet.active).length} dokter
            </p>
          </Card>
          <Card>
            <h3 className="font-semibold text-forest">Vaksin aktif</h3>
            <p className="mt-2 text-sm text-foreground/65">
              {vaccines.filter((vaccine) => vaccine.active).length} vaksin
            </p>
          </Card>
        </section>
        )}

        {petshopEnabled && (
        <section className="mt-8 grid gap-8 lg:grid-cols-2">
          <Card>
            <h3 className="text-xl font-semibold text-forest">
              Tambah kategori
            </h3>
            <form action={createCategoryAction} className="mt-6 space-y-5">
              <label className="block text-sm font-medium text-forest">
                Nama kategori
                <input
                  name="name"
                  required
                  className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                />
              </label>
              <Button className="w-full">Simpan kategori</Button>
            </form>
          </Card>

          <Card>
            <h3 className="text-xl font-semibold text-forest">
              Tambah supplier
            </h3>
            <form action={createSupplierAction} className="mt-6 space-y-5">
              <label className="block text-sm font-medium text-forest">
                Nama supplier
                <input
                  name="name"
                  required
                  className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                />
              </label>
              <label className="block text-sm font-medium text-forest">
                Telepon
                <input
                  name="phone"
                  className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                />
              </label>
              <label className="block text-sm font-medium text-forest">
                Email
                <input
                  name="email"
                  type="email"
                  className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                />
              </label>
              <Button className="w-full">Simpan supplier</Button>
            </form>
          </Card>
        </section>
        )}

        {petshopEnabled && (
        <section className="mt-8">
          <Card>
            <h3 className="text-xl font-semibold text-forest">Tambah produk</h3>
            {categories.length === 0 ? (
              <p className="mt-3 text-sm text-foreground/65">
                Buat kategori terlebih dahulu.
              </p>
            ) : (
              <form
                action={createProductAction}
                className="mt-6 grid gap-5 sm:grid-cols-2"
              >
                <label className="text-sm font-medium text-forest">
                  Kategori
                  <select
                    name="categoryId"
                    required
                    className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                  >
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-sm font-medium text-forest">
                  SKU
                  <input
                    name="sku"
                    required
                    className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                  />
                </label>
                <label className="text-sm font-medium text-forest">
                  Nama produk
                  <input
                    name="name"
                    required
                    className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                  />
                </label>
                <label className="text-sm font-medium text-forest">
                  Barcode
                  <input
                    name="barcode"
                    className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                  />
                </label>
                <label className="text-sm font-medium text-forest">
                  Harga beli
                  <input
                    name="purchasePrice"
                    type="number"
                    min="0"
                    required
                    className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                  />
                </label>
                <label className="text-sm font-medium text-forest">
                  Harga jual
                  <input
                    name="salePrice"
                    type="number"
                    min="1"
                    required
                    className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                  />
                </label>
                <label className="text-sm font-medium text-forest">
                  Stok awal
                  <input
                    name="stockQuantity"
                    type="number"
                    min="0"
                    defaultValue="0"
                    className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                  />
                </label>
                <label className="text-sm font-medium text-forest">
                  Stok minimum
                  <input
                    name="minimumStock"
                    type="number"
                    min="0"
                    defaultValue="0"
                    className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                  />
                </label>
                <Button className="sm:col-span-2">Simpan produk</Button>
              </form>
            )}
          </Card>
        </section>
        )}

        {petshopEnabled && (
        <section className="mt-8 grid gap-8 lg:grid-cols-2">
          <Card>
            <h3 className="text-xl font-semibold text-forest">Tambah stok</h3>
            {products.length === 0 ? (
              <p className="mt-3 text-sm text-foreground/65">
                Belum ada produk.
              </p>
            ) : (
              <form action={stockInAction} className="mt-6 space-y-5">
                <label className="block text-sm font-medium text-forest">
                  Produk
                  <select
                    name="productId"
                    required
                    className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                  >
                    {products.map((product) => (
                      <option key={product.id} value={product.id}>
                        {product.name} · stok {product.stockQuantity}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-sm font-medium text-forest">
                  Jumlah masuk
                  <input
                    name="quantity"
                    type="number"
                    min="1"
                    required
                    className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                  />
                </label>
                <Button className="w-full">Tambah stok</Button>
              </form>
            )}
          </Card>

          <Card>
            <h3 className="text-xl font-semibold text-forest">POS</h3>
            {products.length === 0 ? (
              <p className="mt-3 text-sm text-foreground/65">
                Belum ada produk.
              </p>
            ) : (
              <form action={createSaleAction} className="mt-6 space-y-5">
                <label className="block text-sm font-medium text-forest">
                  Produk
                  <select
                    name="productId"
                    required
                    className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                  >
                    {products.map((product) => (
                      <option key={product.id} value={product.id}>
                        {product.name} · Rp
                        {product.salePrice.toString()} · stok{" "}
                        {product.stockQuantity}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-sm font-medium text-forest">
                  Jumlah
                  <input
                    name="quantity"
                    type="number"
                    min="1"
                    required
                    className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                  />
                </label>
                <label className="block text-sm font-medium text-forest">
                  Metode pembayaran
                  <select
                    name="paymentMethod"
                    required
                    className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                  >
                    <option value="CASH">Tunai</option>
                    <option value="CARD">Kartu</option>
                    <option value="TRANSFER">Transfer</option>
                    <option value="QRIS">QRIS</option>
                    <option value="OTHER">Lainnya</option>
                  </select>
                </label>
                <Button className="w-full">Proses penjualan</Button>
              </form>
            )}
          </Card>
        </section>
        )}

        {petshopEnabled && (
        <section className="mt-8">
          <h3 className="text-xl font-semibold text-forest">
            Penjualan terbaru
          </h3>
          {sales.length === 0 ? (
            <Card className="mt-4">
              <p className="font-semibold text-forest">Belum ada penjualan</p>
            </Card>
          ) : (
            <div className="mt-4 grid gap-4">
              {sales.map((sale) => (
                <Card key={sale.id}>
                  <p className="font-semibold text-forest">
                    {sale.reference} · {sale.status}
                  </p>
                  <p className="mt-2 text-sm text-foreground/65">
                    Total Rp{sale.total.toString()} ·{" "}
                    {sale.items
                      .map((item) => `${item.product.name} x${item.quantity}`)
                      .join(", ")}
                  </p>
                  {sale.status === "COMPLETED" && (
                    <form action={refundSaleAction} className="mt-4">
                      <input type="hidden" name="saleId" value={sale.id} />
                      <Button variant="secondary" type="submit">
                        Refund
                      </Button>
                    </form>
                  )}
                </Card>
              ))}
            </div>
          )}
        </section>
        )}

        {petshopEnabled && (
        <section className="mt-8">
          <Card>
            <h3 className="text-xl font-semibold text-forest">
              Buat purchase order
            </h3>
            {suppliers.length === 0 || products.length === 0 ? (
              <p className="mt-3 text-sm text-foreground/65">
                Tambahkan supplier dan produk terlebih dahulu.
              </p>
            ) : (
              <form
                action={createPurchaseOrderAction}
                className="mt-6 grid gap-5 sm:grid-cols-2"
              >
                <label className="text-sm font-medium text-forest">
                  Supplier
                  <select
                    name="supplierId"
                    required
                    className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                  >
                    {suppliers.map((supplier) => (
                      <option key={supplier.id} value={supplier.id}>
                        {supplier.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-sm font-medium text-forest">
                  Produk
                  <select
                    name="productId"
                    required
                    className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                  >
                    {products.map((product) => (
                      <option key={product.id} value={product.id}>
                        {product.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-sm font-medium text-forest">
                  Jumlah
                  <input
                    name="quantity"
                    type="number"
                    min="1"
                    required
                    className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                  />
                </label>
                <label className="text-sm font-medium text-forest">
                  Harga per unit
                  <input
                    name="unitCost"
                    type="number"
                    min="1"
                    required
                    className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                  />
                </label>
                <Button className="sm:col-span-2">Buat purchase order</Button>
              </form>
            )}
          </Card>
        </section>
        )}

        {petshopEnabled && purchaseOrders.length > 0 && (
          <section className="mt-8">
            <h3 className="text-xl font-semibold text-forest">
              Purchase order
            </h3>
            <div className="mt-4 grid gap-4">
              {purchaseOrders.map((order) => (
                <Card key={order.id}>
                  <p className="font-semibold text-forest">
                    {order.supplier.name} · {order.status}
                  </p>
                  <p className="mt-2 text-sm text-foreground/65">
                    {order.items
                      .map((item) => `${item.product.name} x${item.quantity}`)
                      .join(", ")}
                  </p>
                  {order.status === "ORDERED" && (
                    <form action={receivePurchaseOrderAction} className="mt-4">
                      <input
                        type="hidden"
                        name="purchaseOrderId"
                        value={order.id}
                      />
                      <Button variant="secondary" type="submit">
                        Terima barang
                      </Button>
                    </form>
                  )}
                </Card>
              ))}
            </div>
          </section>
        )}
      </section>
    </PortalShell>
  );
}
