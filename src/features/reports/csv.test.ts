import { describe, expect, it } from "vitest";
import { toCsv } from "./csv";

describe("toCsv", () => {
  it("quotes values and escapes embedded quotes", () => {
    expect(toCsv([["Nama", 'Pakan "Premium"']])).toBe(
      '"Nama","Pakan ""Premium"""',
    );
  });

  it("neutralizes spreadsheet formulas", () => {
    expect(toCsv([['=HYPERLINK("x")']])).toBe('"\'=HYPERLINK(""x"")"');
  });
});
