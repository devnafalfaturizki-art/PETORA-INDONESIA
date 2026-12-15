import { describe, expect, it } from "vitest";
import {
  aggregateSaleItems,
  parseSaleForm,
  SaleFormError,
} from "./transaction";

function form(entries: Record<string, string[]>) {
  const fd = new FormData();
  for (const [key, values] of Object.entries(entries)) {
    for (const value of values) fd.append(key, value);
  }
  return fd;
}

describe("parseSaleForm", () => {
  it("parses multiple items", () => {
    const fd = form({
      productId: ["p1", "p2"],
      quantity: ["2", "1"],
      paymentMethod: ["CASH"],
    });
    const parsed = parseSaleForm(fd);
    expect(parsed.items).toEqual([
      { productId: "p1", quantity: 2 },
      { productId: "p2", quantity: 1 },
    ]);
  });

  it("rejects mismatched item counts", () => {
    const fd = form({ productId: ["p1", "p2"], quantity: ["1"] });
    expect(() => parseSaleForm(fd)).toThrow(SaleFormError);
  });

  it("rejects invalid quantities", () => {
    const fd = form({
      productId: ["p1"],
      quantity: ["0"],
      paymentMethod: ["CASH"],
    });
    expect(() => parseSaleForm(fd)).toThrow(SaleFormError);
  });

  it("rejects invalid payment method", () => {
    const fd = form({
      productId: ["p1"],
      quantity: ["1"],
      paymentMethod: ["BANK"],
    });
    expect(() => parseSaleForm(fd)).toThrow(SaleFormError);
  });

  it("rejects malformed numeric amounts", () => {
    const fd = form({
      productId: ["p1"],
      quantity: ["1"],
      paymentMethod: ["CASH"],
      discount: ["not-a-number"],
    });
    expect(() => parseSaleForm(fd)).toThrow(SaleFormError);
  });

  it("aggregates duplicate product quantities", () => {
    expect(
      aggregateSaleItems([
        { productId: "p1", quantity: 2 },
        { productId: "p1", quantity: 3 },
        { productId: "p2", quantity: 1 },
      ]),
    ).toEqual(
      new Map([
        ["p1", 5],
        ["p2", 1],
      ]),
    );
  });
});
