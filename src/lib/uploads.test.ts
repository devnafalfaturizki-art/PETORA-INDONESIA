import { describe, expect, it } from "vitest";
import { validateUploadFile } from "./uploads";

describe("validateUploadFile", () => {
  it("accepts allowed mime and small files", () => {
    const file = new File([new Uint8Array([1, 2, 3])], "a.png", {
      type: "image/png",
    });
    expect(validateUploadFile(file)).toMatchObject({ ok: true });
  });

  it("rejects invalid mime", () => {
    const file = new File([new Uint8Array([1])], "a.txt", { type: "text/plain" });
    expect(validateUploadFile(file)).toMatchObject({ ok: false, error: "INVALID_MIME" });
  });

  it("rejects missing file", () => {
    expect(validateUploadFile(null)).toMatchObject({ ok: false, error: "FILE_REQUIRED" });
  });
});
