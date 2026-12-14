import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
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
        <p role="alert" className="text-sm font-medium text-red-700">
          {saleError === "invalid"
            ? "Periksa produk, jumlah, dan metode pembayaran."
            : saleError === "stock"
              ? "Stok tidak mencukupi untuk penjualan."
              : "Penjualan gagal diproses."}
        </p>
      )}
      {saleCreated && (
        <p role="status" className="text-sm font-medium text-forest">
          Penjualan berhasil dibuat dan stok diperbarui.
        </p>
      )}
      {saleRefunded && (
        <p role="status" className="text-sm font-medium text-forest">
          Penjualan berhasil direfund dan stok dikembalikan.
        </p>
      )}

      <Card>
        <h3 className="text-xl font-semibold text-forest">POS</h3>
        {products.length === 0 ? (
          <p className="mt-3 text-sm text-foreground/65">
            Belum ada produk dengan stok tersedia.
          </p>
        ) : (
          <form action={createSaleAction} className="mt-6 space-y-5">
            {[0, 1].map((index) => (
              <div key={index} className="grid gap-5 sm:grid-cols-2">
                <label className="block text-sm font-medium text-forest">
                  Produk {index + 1}
                  <select
                    name="productId"
                    required
                    className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                  >
                    {products.map((product) => (
                      <option key={product.id} value={product.id}>
                        {product.name} · Rp{product.salePrice.toString()} · stok{" "}
                        {product.stockQuantity}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-sm font-medium text-forest">
                  Jumlah {index + 1}
                  <input
                    name="quantity"
                    type="number"
                    min="1"
                    required
                    className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                  />
                </label>
              </div>
            ))}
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

      {sales.length > 0 && (
        <section>
          <h3 className="text-xl font-semibold text-forest">
            Penjualan terbaru
          </h3>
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
                {sale.status === "PENDING" &&
                  sale.payments.find((payment) => payment.idempotencyKey) && (
                    <form
                      action={confirmPaymentAction}
                      className="mt-4"
                    >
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
