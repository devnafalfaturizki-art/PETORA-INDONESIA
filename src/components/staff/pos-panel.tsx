import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { PosCartForm } from "@/components/shared/pos-cart-form";
import { prisma } from "@/lib/db";
import {
  cancelSaleAction,
  confirmPaymentAction,
  refundSaleAction,
} from "@/features/sales/actions";

export async function StaffPosPanel({
  saleError,
  saleCreated,
  saleRefunded,
  paymentConfirmed,
  saleCancelled,
}: {
  saleError?: string;
  saleCreated?: string;
  saleRefunded?: string;
  paymentConfirmed?: string;
  saleCancelled?: string;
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
          Penjualan pending dibuat dan stok ditahan.
        </Alert>
      )}
      {saleRefunded && (
        <Alert variant="success">
          Penjualan berhasil direfund dan stok dikembalikan.
        </Alert>
      )}
      {paymentConfirmed && (
        <Alert variant="success">Pembayaran berhasil dikonfirmasi.</Alert>
      )}
      {saleCancelled && (
        <Alert variant="success">Penjualan pending berhasil dibatalkan.</Alert>
      )}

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
