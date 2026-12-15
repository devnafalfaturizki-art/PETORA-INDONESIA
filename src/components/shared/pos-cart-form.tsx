"use client";

import { useMemo, useRef, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { createSaleAction } from "@/features/sales/actions";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export type PosProduct = {
  id: string;
  name: string;
  salePrice: string;
  stockQuantity: number;
  reservedQuantity: number;
  active: boolean;
};

type CartItem = {
  key: string;
  productId: string;
  quantity: number;
};

const idr = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

export function PosCartForm({ products }: { products: readonly PosProduct[] }) {
  const availableProducts = products.filter(
    (product) =>
      product.active && product.stockQuantity > product.reservedQuantity,
  );
  const nextItemId = useRef(1);
  const [items, setItems] = useState<CartItem[]>(() =>
    availableProducts.length > 0
      ? [
          {
            key: "item-0",
            productId: availableProducts[0].id,
            quantity: 1,
          },
        ]
      : [],
  );
  const [discount, setDiscount] = useState("0");
  const [tax, setTax] = useState("0");

  const subtotal = useMemo(
    () =>
      items.reduce((total, item) => {
        const product = availableProducts.find(
          (candidate) => candidate.id === item.productId,
        );
        return (
          total + (product ? Number(product.salePrice) * item.quantity : 0)
        );
      }, 0),
    [availableProducts, items],
  );
  const total = Math.max(
    0,
    subtotal - (Number(discount) || 0) + (Number(tax) || 0),
  );

  function addItem() {
    const next = availableProducts.find(
      (product) => !items.some((item) => item.productId === product.id),
    );
    if (!next) return;
    const key = `item-${nextItemId.current}`;
    nextItemId.current += 1;
    setItems((current) => [
      ...current,
      { key, productId: next.id, quantity: 1 },
    ]);
  }

  function updateItem(
    key: string,
    field: "productId" | "quantity",
    value: string,
  ) {
    setItems((current) =>
      current.map((item) =>
        item.key === key
          ? {
              ...item,
              [field]: field === "quantity" ? Number(value) : value,
            }
          : item,
      ),
    );
  }

  if (availableProducts.length === 0) {
    return (
      <p className="mt-3 text-sm text-text-secondary">
        Belum ada produk dengan stok tersedia.
      </p>
    );
  }

  return (
    <form action={createSaleAction} className="mt-6 space-y-5">
      <div className="space-y-4">
        {items.map((item, index) => {
          const product = availableProducts.find(
            (candidate) => candidate.id === item.productId,
          );
          const available = product
            ? product.stockQuantity - product.reservedQuantity
            : 1;
          return (
            <div
              key={item.key}
              className="grid gap-4 rounded-2xl border border-border-subtle bg-secondary-bg p-4 sm:grid-cols-[1fr_8rem_auto]"
            >
              <FormField
                label={`Produk ${index + 1}`}
                htmlFor={`pos-product-${item.key}`}
                required
              >
                <Select
                  id={`pos-product-${item.key}`}
                  name="productId"
                  value={item.productId}
                  onChange={(event) =>
                    updateItem(item.key, "productId", event.target.value)
                  }
                  required
                >
                  {availableProducts.map((candidate) => (
                    <option key={candidate.id} value={candidate.id}>
                      {candidate.name} ·{" "}
                      {idr.format(Number(candidate.salePrice))}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField
                label="Jumlah"
                htmlFor={`pos-quantity-${item.key}`}
                helper={`Tersedia ${available}`}
                required
              >
                <Input
                  id={`pos-quantity-${item.key}`}
                  name="quantity"
                  type="number"
                  min="1"
                  max={available}
                  value={item.quantity}
                  onChange={(event) =>
                    updateItem(item.key, "quantity", event.target.value)
                  }
                  required
                />
              </FormField>
              <Button
                type="button"
                variant="ghost"
                aria-label={`Hapus produk ${index + 1}`}
                onClick={() =>
                  setItems((current) =>
                    current.filter((candidate) => candidate.key !== item.key),
                  )
                }
                disabled={items.length === 1}
                className="self-end"
              >
                <Trash2 aria-hidden="true" className="size-4" />
              </Button>
            </div>
          );
        })}
      </div>

      {items.length < availableProducts.length && (
        <Button type="button" variant="secondary" onClick={addItem}>
          <Plus aria-hidden="true" className="mr-2 size-4" />
          Tambah produk
        </Button>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <FormField label="Diskon (IDR)" htmlFor="pos-discount">
          <Input
            id="pos-discount"
            name="discount"
            type="number"
            min="0"
            value={discount}
            onChange={(event) => setDiscount(event.target.value)}
          />
        </FormField>
        <FormField label="Pajak (IDR)" htmlFor="pos-tax">
          <Input
            id="pos-tax"
            name="tax"
            type="number"
            min="0"
            value={tax}
            onChange={(event) => setTax(event.target.value)}
          />
        </FormField>
      </div>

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

      <div className="flex items-center justify-between rounded-2xl bg-primary-light px-5 py-4">
        <span className="text-sm font-medium text-text-secondary">
          Estimasi total
        </span>
        <span className="text-xl font-semibold text-primary">
          {idr.format(total)}
        </span>
      </div>
      <Button className="w-full">Proses penjualan</Button>
    </form>
  );
}
