// Validasi dan pembacaan berkas lokal berbasis byte asli tanpa pratinjau/eksekusi (Arch §6.6, FR-04.01, NFR-SEC-14).

import {
  ALLOWED_DOCUMENT_EXTENSIONS,
  MAX_DOCUMENT_BYTES,
  MAX_PEM_FILE_BYTES,
  MAX_SIGNATURE_FILE_BYTES,
} from "../crypto/constants.ts";
import { utf8DecodeStrict } from "../crypto/encoding.ts";
import { AppError, createAppError } from "./errors.ts";

export type PickerFileKind = "document" | "signature" | "pem";

export interface FileValidationResult {
  readonly ok: boolean;
  readonly error?: AppError;
  readonly mimeWarning?: string;
}

const EXPECTED_DOCUMENT_MIMES: Record<string, readonly string[]> = {
  ".pdf": ["application/pdf"],
  ".docx": [
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ],
  ".png": ["image/png"],
  ".jpg": ["image/jpeg"],
  ".jpeg": ["image/jpeg"],
  ".txt": ["text/plain"],
};

export function getLastExtension(filename: string): string {
  const base = filename.split(/[/\\]/).pop() ?? filename;
  const dotIdx = base.lastIndexOf(".");
  if (dotIdx <= 0 || dotIdx === base.length - 1) {
    return "";
  }
  return base.slice(dotIdx).toLowerCase();
}

export function validateFileMeta(
  file: Pick<File, "name" | "size" | "type">,
  kind: PickerFileKind,
): FileValidationResult {
  const ext = getLastExtension(file.name);

  if (kind === "document") {
    const allowed: readonly string[] = ALLOWED_DOCUMENT_EXTENSIONS;
    if (!allowed.includes(ext)) {
      return {
        ok: false,
        error: createAppError("ERR-07"),
      };
    }
    if (file.size === 0) {
      return { ok: false, error: createAppError("ERR-09") };
    }
    if (file.size > MAX_DOCUMENT_BYTES) {
      return { ok: false, error: createAppError("ERR-08") };
    }

    const declaredMime = file.type.trim().toLowerCase();
    const expectedMimes = EXPECTED_DOCUMENT_MIMES[ext];
    if (
      declaredMime.length > 0 &&
      expectedMimes &&
      !expectedMimes.includes(declaredMime)
    ) {
      return {
        ok: true,
        mimeWarning: `Peringatan: tipe MIME browser (${declaredMime}) tidak sesuai dengan ekstensi ${ext}. Pemeriksaan tetap memakai byte asli berkas.`,
      };
    }

    return { ok: true };
  }

  if (kind === "signature") {
    if (ext !== ".json") {
      return {
        ok: false,
        error: createAppError(
          "ERR-07",
          "berkas signature harus berekstensi .json",
        ),
      };
    }
    if (file.size === 0) {
      return { ok: false, error: createAppError("ERR-09") };
    }
    if (file.size > MAX_SIGNATURE_FILE_BYTES) {
      return {
        ok: false,
        error: createAppError(
          "ERR-08",
          "berkas signature maksimal 64 KB (65.536 byte)",
        ),
      };
    }
    return { ok: true };
  }

  // kind === "pem"
  if (ext !== ".pem") {
    return {
      ok: false,
      error: createAppError("ERR-07", "berkas kunci harus berekstensi .pem"),
    };
  }
  if (file.size === 0) {
    return { ok: false, error: createAppError("ERR-09") };
  }
  if (file.size > MAX_PEM_FILE_BYTES) {
    return {
      ok: false,
      error: createAppError("ERR-08", "berkas PEM maksimal 4 KB (4.096 byte)"),
    };
  }
  return { ok: true };
}

export async function readFileBytes(file: File): Promise<Uint8Array> {
  try {
    const buffer = await file.arrayBuffer();
    return new Uint8Array(buffer);
  } catch {
    throw createAppError("ERR-22");
  }
}

export async function readPemFileText(file: File): Promise<string> {
  const bytes = await readFileBytes(file);
  try {
    return utf8DecodeStrict(bytes);
  } catch {
    throw createAppError("ERR-22");
  }
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1).replace(".", ",")} KB (${bytes.toLocaleString("id-ID")} B)`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2).replace(".", ",")} MB (${bytes.toLocaleString("id-ID")} B)`;
}
