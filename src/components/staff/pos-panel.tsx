import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { prisma } from "@/lib/db";
import {
  cancelSaleAction,
  confirmPaymentAction,
  createSaleAction,
  refundSaleAction,
} from "@/features/sales/actions";

export async function StaffPosPanel({
  saleError,
  saleCreated,
  saleRefunded,
}: {
  saleError?: string;
  saleCreated?: string;
  saleRefunded?: string;
}) {
  const [products, sales] = await Promise.all([
    prisma.product.findMany({
      where: { active: true, stockQuantity: { gt: 0 } },
      orderBy: { name: "asc" },
      take: 100,
    }),
    prisma.sale.findMany({
      include: {
        items: { include: { product: { select: { name: true } } } },
        payments: true,
      },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  return (
    <div className="mt-8 space-y-8">
      {saleError && (
        <Alert variant="danger">
          {saleError === "invalid"
            ? "Periksa produk, jumlah, dan metode pembayaran."
            : saleError === "stock"
              ? "Stok tidak mencukupi untuk penjualan."
              : "Penjualan gagal diproses."}
        </Alert>
      )}
      {saleCreated && (
        <Alert variant="success">
          Penjualan berhasil dibuat dan stok diperbarui.
        </Alert>
      )}
      {saleRefunded && (
        <Alert variant="success">
          Penjualan berhasil direfund dan stok dikembalikan.
        </Alert>
      )}

      <Card>
        <h3 className="text-xl font-semibold text-text-primary">POS</h3>
        {products.length === 0 ? (
          <p className="mt-3 text-sm text-text-secondary">
            Belum ada produk dengan stok tersedia.
          </p>
        ) : (
          <form action={createSaleAction} className="mt-6 space-y-5">
            {[0, 1].map((index) => (
              <div key={index} className="grid gap-5 sm:grid-cols-2">
                <FormField
                  label={`Produk ${index + 1}`}
                  htmlFor={`pos-product-${index}`}
                  required
                >
                  <Select id={`pos-product-${index}`} name="productId" required>
                    {products.map((product) => (
                      <option key={product.id} value={product.id}>
                        {product.name} · Rp{product.salePrice.toString()} · stok{" "}
                        {product.stockQuantity}
                      </option>
                    ))}
                  </Select>
                </FormField>
                <FormField
                  label={`Jumlah ${index + 1}`}
                  htmlFor={`pos-quantity-${index}`}
                  required
                >
                  <Input
                    id={`pos-quantity-${index}`}
                    name="quantity"
                    type="number"
                    min="1"
                    required
                  />
                </FormField>
              </div>
            ))}
            <FormField
              label="Metode pembayaran"
              htmlFor="pos-payment-method"
              required
            >
              <Select id="pos-payment-method" name="paymentMethod" required>
                <option value="CASH">Tunai</option>
                <option value="CARD">Kartu</option>
                <option value="TRANSFER">Transfer</option>
                <option value="QRIS">QRIS</option>
                <option value="OTHER">Lainnya</option>
              </Select>
            </FormField>
            <Button className="w-full">Proses penjualan</Button>
          </form>
        )}
      </Card>

      {sales.length > 0 && (
        <section>
          <h3 className="text-xl font-semibold text-text-primary">
            Penjualan terbaru
          </h3>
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
                  sale.payments.find((payment) => payment.idempotencyKey) && (
                    <form action={confirmPaymentAction} className="mt-4">
                      <input
                        type="hidden"
                        name="idempotencyKey"
                        value={
                          sale.payments
                            .map((payment) => payment.idempotencyKey)
                            .find((key) => key !== null) ?? ""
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
        </section>
      )}
    </div>
  );
}
