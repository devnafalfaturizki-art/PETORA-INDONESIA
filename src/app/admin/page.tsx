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
import {
  cancelSaleAction,
  confirmPaymentAction,
  refundSaleAction,
} from "@/features/sales/actions";
import {
  createPurchaseOrderAction,
  receivePurchaseOrderAction,
} from "@/features/purchase-orders/actions";
import { NotificationPanel } from "@/components/admin/notification-panel";
import { DashboardSummary } from "@/components/admin/dashboard-summary";
import { requirePermission } from "@/lib/auth/require-permission";
import { PERMISSIONS } from "@/lib/permissions";
import { getEnabledModules } from "@/lib/modules";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Alert } from "@/components/ui/alert";
import { PosCartForm } from "@/components/shared/pos-cart-form";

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
    paymentConfirmed?: string;
    saleCancelled?: string;
    purchaseOrderError?: string;
    purchaseOrderCreated?: string;
    purchaseOrderReceived?: string;
    groomerError?: string;
    groomerCreated?: string;
    notificationError?: string;
    notificationCreated?: string;
    reminderSettingsError?: string;
    reminderSettingsUpdated?: string;
    reminderSweepError?: string;
    reminderSweepCompleted?: string;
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
        <PageHeader
          eyebrow="Dashboard"
          title="Ringkasan operasional"
          description="Pantau pelanggan, layanan, stok, penjualan, dan aktivitas bisnis dari satu tempat."
        />
        {error && (
          <Alert variant="danger" className="mt-6">
            {error}
          </Alert>
        )}
        {params.customerCreated && (
          <Alert variant="success" className="mt-6">
            Akun pelanggan berhasil dibuat.
          </Alert>
        )}
        {params.serviceCreated && (
          <Alert variant="success" className="mt-6">
            Layanan berhasil dibuat.
          </Alert>
        )}
        {params.veterinarianCreated && (
          <Alert variant="success" className="mt-6">
            Akun dokter berhasil dibuat.
          </Alert>
        )}
        {params.vaccineCreated && (
          <Alert variant="success" className="mt-6">
            Vaksin berhasil dibuat.
          </Alert>
        )}
        {params.inventoryCreated && (
          <Alert variant="success" className="mt-6">
            Data inventori berhasil disimpan.
          </Alert>
        )}
        {params.saleCreated && (
          <Alert variant="success" className="mt-6">
            Penjualan pending berhasil dibuat dan stok ditahan.
          </Alert>
        )}
        {params.saleRefunded && (
          <Alert variant="success" className="mt-6">
            Penjualan berhasil direfund dan stok dikembalikan.
          </Alert>
        )}
        {params.paymentConfirmed && (
          <Alert variant="success" className="mt-6">
            Pembayaran berhasil dikonfirmasi.
          </Alert>
        )}
        {params.saleCancelled && (
          <Alert variant="success" className="mt-6">
            Penjualan pending berhasil dibatalkan.
          </Alert>
        )}
        {params.purchaseOrderCreated && (
          <Alert variant="success" className="mt-6">
            Purchase order berhasil dibuat.
          </Alert>
        )}
        {params.purchaseOrderReceived && (
          <Alert variant="success" className="mt-6">
            Purchase order diterima dan stok diperbarui.
          </Alert>
        )}
        {params.groomerCreated && (
          <Alert variant="success" className="mt-6">
            Akun groomer berhasil dibuat.
          </Alert>
        )}

        <DashboardSummary />

        <section className="mt-8">
          <Card>
            <h3 className="text-xl font-semibold text-text-primary">
              Buat akun pelanggan
            </h3>
            <form
              action={createCustomerAction}
              className="mt-6 grid gap-5 sm:grid-cols-2"
            >
              <FormField label="Nama" htmlFor="customer-name" required>
                <Input id="customer-name" name="name" required />
              </FormField>
              <FormField label="Email" htmlFor="customer-email" required>
                <Input id="customer-email" name="email" type="email" required />
              </FormField>
              <FormField
                label="Password awal"
                htmlFor="customer-password"
                required
              >
                <Input
                  id="customer-password"
                  name="password"
                  type="password"
                  minLength={12}
                  required
                />
              </FormField>
              <FormField label="Telepon" htmlFor="customer-phone">
                <Input id="customer-phone" name="phone" />
              </FormField>
              <FormField
                label="Alamat"
                htmlFor="customer-address"
                className="sm:col-span-2"
              >
                <Textarea id="customer-address" name="address" />
              </FormField>
              <Button className="sm:col-span-2">Buat pelanggan</Button>
            </form>
          </Card>
        </section>

        <NotificationPanel
          canManageSettings={session.permissions.includes(
            PERMISSIONS.SETTINGS_MANAGE,
          )}
          notificationError={params.notificationError}
          notificationCreated={params.notificationCreated}
          reminderSettingsError={params.reminderSettingsError}
          reminderSettingsUpdated={params.reminderSettingsUpdated}
          reminderSweepError={params.reminderSweepError}
          reminderSweepCompleted={params.reminderSweepCompleted}
        />

        <section className="mt-8">
          <h3 className="text-xl font-semibold text-text-primary">
            Daftar pelanggan
          </h3>
          {customers.length === 0 ? (
            <EmptyState
              className="mt-4"
              title="Belum ada pelanggan"
              description="Tambahkan pelanggan untuk mulai mengelola profil hewan dan kunjungan."
            />
          ) : (
            <div className="mt-4 grid gap-4">
              {customers.map((customer) => (
                <Card key={customer.id}>
                  <p className="font-semibold text-text-primary">
                    {customer.user.name}
                  </p>
                  <p className="mt-1 text-sm text-text-secondary">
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
              <h3 className="text-xl font-semibold text-text-primary">
                Tambah layanan
              </h3>
              <form action={createServiceAction} className="mt-6 space-y-5">
                <FormField label="Nama layanan" htmlFor="service-name" required>
                  <Input id="service-name" name="name" required />
                </FormField>
                <FormField label="Deskripsi" htmlFor="service-description">
                  <Textarea id="service-description" name="description" />
                </FormField>
                <FormField label="Harga (IDR)" htmlFor="service-price" required>
                  <Input
                    id="service-price"
                    name="price"
                    type="number"
                    min="1"
                    required
                  />
                </FormField>
                <FormField
                  label="Durasi (menit)"
                  htmlFor="service-duration"
                  required
                >
                  <Input
                    id="service-duration"
                    name="durationMinutes"
                    type="number"
                    min="1"
                    required
                  />
                </FormField>
                <Button className="w-full">Simpan layanan</Button>
              </form>
            </Card>

            <Card>
              <h3 className="text-xl font-semibold text-text-primary">
                Tambah akun dokter
              </h3>
              <form
                action={createVeterinarianAction}
                className="mt-6 space-y-5"
              >
                <FormField label="Nama dokter" htmlFor="vet-name" required>
                  <Input id="vet-name" name="name" required />
                </FormField>
                <FormField label="Email" htmlFor="vet-email" required>
                  <Input id="vet-email" name="email" type="email" required />
                </FormField>
                <FormField
                  label="Password awal"
                  htmlFor="vet-password"
                  required
                >
                  <Input
                    id="vet-password"
                    name="password"
                    type="password"
                    minLength={12}
                    required
                  />
                </FormField>
                <FormField label="Nomor izin praktik" htmlFor="vet-license">
                  <Input id="vet-license" name="licenseNumber" />
                </FormField>
                <Button className="w-full">Buat dokter</Button>
              </form>
            </Card>
          </section>
        )}

        {groomingEnabled && (
          <section className="mt-8">
            <Card>
              <h3 className="text-xl font-semibold text-text-primary">
                Tambah akun groomer
              </h3>
              <form
                action={createGroomerAction}
                className="mt-6 grid gap-5 sm:grid-cols-3"
              >
                <FormField label="Nama" htmlFor="groomer-name" required>
                  <Input id="groomer-name" name="name" required />
                </FormField>
                <FormField label="Email" htmlFor="groomer-email" required>
                  <Input
                    id="groomer-email"
                    name="email"
                    type="email"
                    required
                  />
                </FormField>
                <FormField
                  label="Password awal"
                  htmlFor="groomer-password"
                  required
                >
                  <Input
                    id="groomer-password"
                    name="password"
                    type="password"
                    minLength={12}
                    required
                  />
                </FormField>
                <Button className="sm:col-span-3">Buat groomer</Button>
              </form>
            </Card>
          </section>
        )}

        {clinicEnabled && (
          <section className="mt-8">
            <Card>
              <h3 className="text-xl font-semibold text-text-primary">
                Tambah vaksin
              </h3>
              <form
                action={createVaccineAction}
                className="mt-6 grid gap-5 sm:grid-cols-2"
              >
                <FormField label="Nama vaksin" htmlFor="vaccine-name" required>
                  <Input id="vaccine-name" name="name" required />
                </FormField>
                <FormField label="Produsen" htmlFor="vaccine-manufacturer">
                  <Input id="vaccine-manufacturer" name="manufacturer" />
                </FormField>
                <Button className="sm:col-span-2">Simpan vaksin</Button>
              </form>
            </Card>
          </section>
        )}

        {clinicEnabled && (
          <section className="mt-8 grid gap-8 lg:grid-cols-3">
            <Card>
              <h3 className="text-xl font-semibold text-text-primary">
                Layanan aktif
              </h3>
              <p className="mt-2 text-sm text-text-secondary">
                {services.filter((service) => service.active).length} layanan
              </p>
            </Card>
            <Card>
              <h3 className="text-xl font-semibold text-text-primary">
                Dokter aktif
              </h3>
              <p className="mt-2 text-sm text-text-secondary">
                {veterinarians.filter((vet) => vet.active).length} dokter
              </p>
            </Card>
            <Card>
              <h3 className="text-xl font-semibold text-text-primary">
                Vaksin aktif
              </h3>
              <p className="mt-2 text-sm text-text-secondary">
                {vaccines.filter((vaccine) => vaccine.active).length} vaksin
              </p>
            </Card>
          </section>
        )}

        {petshopEnabled && (
          <section className="mt-8 grid gap-8 lg:grid-cols-2">
            <Card>
              <h3 className="text-xl font-semibold text-text-primary">
                Tambah kategori
              </h3>
              <form action={createCategoryAction} className="mt-6 space-y-5">
                <FormField
                  label="Nama kategori"
                  htmlFor="category-name"
                  required
                >
                  <Input id="category-name" name="name" required />
                </FormField>
                <Button className="w-full">Simpan kategori</Button>
              </form>
            </Card>

            <Card>
              <h3 className="text-xl font-semibold text-text-primary">
                Tambah supplier
              </h3>
              <form action={createSupplierAction} className="mt-6 space-y-5">
                <FormField
                  label="Nama supplier"
                  htmlFor="supplier-name"
                  required
                >
                  <Input id="supplier-name" name="name" required />
                </FormField>
                <FormField label="Telepon" htmlFor="supplier-phone">
                  <Input id="supplier-phone" name="phone" />
                </FormField>
                <FormField label="Email" htmlFor="supplier-email">
                  <Input id="supplier-email" name="email" type="email" />
                </FormField>
                <Button className="w-full">Simpan supplier</Button>
              </form>
            </Card>
          </section>
        )}

        {petshopEnabled && (
          <section className="mt-8">
            <Card>
              <h3 className="text-xl font-semibold text-text-primary">
                Tambah produk
              </h3>
              {categories.length === 0 ? (
                <p className="mt-3 text-sm text-text-secondary">
                  Buat kategori terlebih dahulu.
                </p>
              ) : (
                <form
                  action={createProductAction}
                  className="mt-6 grid gap-5 sm:grid-cols-2"
                >
                  <FormField
                    label="Kategori"
                    htmlFor="product-category"
                    required
                  >
                    <Select id="product-category" name="categoryId" required>
                      {categories.map((category) => (
                        <option key={category.id} value={category.id}>
                          {category.name}
                        </option>
                      ))}
                    </Select>
                  </FormField>
                  <FormField label="SKU" htmlFor="product-sku" required>
                    <Input id="product-sku" name="sku" required />
                  </FormField>
                  <FormField
                    label="Nama produk"
                    htmlFor="product-name"
                    required
                  >
                    <Input id="product-name" name="name" required />
                  </FormField>
                  <FormField label="Barcode" htmlFor="product-barcode">
                    <Input id="product-barcode" name="barcode" />
                  </FormField>
                  <FormField
                    label="Harga beli"
                    htmlFor="product-purchase-price"
                    required
                  >
                    <Input
                      id="product-purchase-price"
                      name="purchasePrice"
                      type="number"
                      min="0"
                      required
                    />
                  </FormField>
                  <FormField
                    label="Harga jual"
                    htmlFor="product-sale-price"
                    required
                  >
                    <Input
                      id="product-sale-price"
                      name="salePrice"
                      type="number"
                      min="1"
                      required
                    />
                  </FormField>
                  <FormField label="Stok awal" htmlFor="product-stock">
                    <Input
                      id="product-stock"
                      name="stockQuantity"
                      type="number"
                      min="0"
                      defaultValue="0"
                    />
                  </FormField>
                  <FormField label="Stok minimum" htmlFor="product-min-stock">
                    <Input
                      id="product-min-stock"
                      name="minimumStock"
                      type="number"
                      min="0"
                      defaultValue="0"
                    />
                  </FormField>
                  <Button className="sm:col-span-2">Simpan produk</Button>
                </form>
              )}
            </Card>
          </section>
        )}

        {petshopEnabled && (
          <section className="mt-8 grid gap-8 lg:grid-cols-2">
            <Card>
              <h3 className="text-xl font-semibold text-text-primary">
                Tambah stok
              </h3>
              {products.length === 0 ? (
                <p className="mt-3 text-sm text-text-secondary">
                  Belum ada produk.
                </p>
              ) : (
                <form action={stockInAction} className="mt-6 space-y-5">
                  <FormField label="Produk" htmlFor="stock-product" required>
                    <Select id="stock-product" name="productId" required>
                      {products.map((product) => (
                        <option key={product.id} value={product.id}>
                          {product.name} · stok {product.stockQuantity}
                        </option>
                      ))}
                    </Select>
                  </FormField>
                  <FormField
                    label="Jumlah masuk"
                    htmlFor="stock-quantity"
                    required
                  >
                    <Input
                      id="stock-quantity"
                      name="quantity"
                      type="number"
                      min="1"
                      required
                    />
                  </FormField>
                  <Button className="w-full">Tambah stok</Button>
                </form>
              )}
            </Card>

            <Card>
              <h3 className="text-xl font-semibold text-text-primary">POS</h3>
              <PosCartForm
                products={products.map((product) => ({
                  id: product.id,
                  name: product.name,
                  salePrice: product.salePrice.toString(),
                  stockQuantity: product.stockQuantity,
                  reservedQuantity: product.reservedQuantity,
                  active: product.active,
                }))}
              />
            </Card>
          </section>
        )}

        {petshopEnabled && (
          <section className="mt-8">
            <h3 className="text-xl font-semibold text-text-primary">
              Penjualan terbaru
            </h3>
            {sales.length === 0 ? (
              <EmptyState
                className="mt-4"
                title="Belum ada penjualan"
                description="Transaksi penjualan terbaru akan tampil di sini."
              />
            ) : (
              <div className="mt-4 grid gap-4">
                {sales.map((sale) => (
                  <Card key={sale.id}>
                    <p className="font-semibold text-text-primary">
                      {sale.reference} · {sale.status}
                    </p>
                    <p className="mt-2 text-sm text-text-secondary">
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
                    {sale.status === "PENDING" &&
                      sale.payments.some(
                        (payment) => payment.idempotencyKey !== null,
                      ) && (
                        <form action={confirmPaymentAction} className="mt-4">
                          <input
                            type="hidden"
                            name="idempotencyKey"
                            value={
                              sale.payments.find(
                                (payment) => payment.idempotencyKey !== null,
                              )?.idempotencyKey ?? ""
                            }
                          />
                          <Button type="submit">Konfirmasi pembayaran</Button>
                        </form>
                      )}
                    {sale.status === "PENDING" && (
                      <form action={cancelSaleAction} className="mt-4">
                        <input type="hidden" name="saleId" value={sale.id} />
                        <Button variant="secondary" type="submit">
                          Batalkan pesanan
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
              <h3 className="text-xl font-semibold text-text-primary">
                Buat purchase order
              </h3>
              {suppliers.length === 0 || products.length === 0 ? (
                <p className="mt-3 text-sm text-text-secondary">
                  Tambahkan supplier dan produk terlebih dahulu.
                </p>
              ) : (
                <form
                  action={createPurchaseOrderAction}
                  className="mt-6 grid gap-5 sm:grid-cols-2"
                >
                  <FormField label="Supplier" htmlFor="po-supplier" required>
                    <Select id="po-supplier" name="supplierId" required>
                      {suppliers.map((supplier) => (
                        <option key={supplier.id} value={supplier.id}>
                          {supplier.name}
                        </option>
                      ))}
                    </Select>
                  </FormField>
                  <FormField label="Produk" htmlFor="po-product" required>
                    <Select id="po-product" name="productId" required>
                      {products.map((product) => (
                        <option key={product.id} value={product.id}>
                          {product.name}
                        </option>
                      ))}
                    </Select>
                  </FormField>
                  <FormField label="Jumlah" htmlFor="po-quantity" required>
                    <Input
                      id="po-quantity"
                      name="quantity"
                      type="number"
                      min="1"
                      required
                    />
                  </FormField>
                  <FormField
                    label="Harga per unit"
                    htmlFor="po-unit-cost"
                    required
                  >
                    <Input
                      id="po-unit-cost"
                      name="unitCost"
                      type="number"
                      min="1"
                      required
                    />
                  </FormField>
                  <Button className="sm:col-span-2">Buat purchase order</Button>
                </form>
              )}
            </Card>
          </section>
        )}

        {petshopEnabled && purchaseOrders.length > 0 && (
          <section className="mt-8">
            <h3 className="text-xl font-semibold text-text-primary">
              Purchase order
            </h3>
            <div className="mt-4 grid gap-4">
              {purchaseOrders.map((order) => (
                <Card key={order.id}>
                  <p className="font-semibold text-text-primary">
                    {order.supplier.name} · {order.status}
                  </p>
                  <p className="mt-2 text-sm text-text-secondary">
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
