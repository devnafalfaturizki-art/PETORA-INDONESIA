export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "application/pdf",
];

export type UploadValidation =
  | { ok: true; mimeType: string; sizeBytes: number }
  | { ok: false; error: string };

export function validateUploadFile(
  file: File | null | undefined,
): UploadValidation {
  if (!file) return { ok: false, error: "FILE_REQUIRED" };
  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    return { ok: false, error: "INVALID_MIME" };
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return { ok: false, error: "FILE_TOO_LARGE" };
  }
  return { ok: true, mimeType: file.type, sizeBytes: file.size };
}

export function getUploadExtension(mimeType: string): string {
  switch (mimeType) {
    case "image/jpeg":
      return "jpg";
    case "image/png":
      return "png";
    case "image/gif":
      return "gif";
    default:
      return "pdf";
  }
}
