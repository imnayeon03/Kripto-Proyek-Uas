// Pembaca dan validator konfigurasi lingkungan backend saat startup (Arch §13.2).

export interface AppConfig {
  readonly nodeEnv: string;
  readonly port: number;
  readonly databasePath: string;
  readonly frontendOrigin: string;
  readonly rateLimitReadPerMin: number;
  readonly rateLimitWritePerMin: number;
  readonly trustProxy: number | boolean;
}

function parsePositiveInt(
  raw: string | undefined,
  fallback: number,
  name: string,
): number {
  if (raw === undefined || raw.trim() === "") {
    return fallback;
  }
  if (!/^\d+$/.test(raw.trim())) {
    throw new Error(`Variabel lingkungan ${name} harus berupa bilangan bulat positif.`);
  }
  const value = Number.parseInt(raw.trim(), 10);
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new Error(`Variabel lingkungan ${name} harus >= 1.`);
  }
  return value;
}

function parseTrustProxy(raw: string | undefined): number | boolean {
  if (raw === undefined || raw.trim() === "") {
    return 0;
  }
  const trimmed = raw.trim();
  if (trimmed === "true") return true;
  if (trimmed === "false") return false;
  if (/^\d+$/.test(trimmed)) {
    return Number.parseInt(trimmed, 10);
  }
  throw new Error(
    "Variabel lingkungan TRUST_PROXY harus berupa angka hop (>= 0) atau true/false.",
  );
}

function parseOrigin(raw: string | undefined, fallback: string): string {
  const value = (raw ?? fallback).trim();
  if (value === "*" || value.length === 0) {
    throw new Error(
      "FRONTEND_ORIGIN harus berupa origin spesifik (bukan wildcard '*').",
    );
  }
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error("FRONTEND_ORIGIN bukan URL origin yang valid.");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("FRONTEND_ORIGIN harus menggunakan skema http atau https.");
  }
  return parsed.origin;
}

export function loadConfig(
  env: NodeJS.ProcessEnv = process.env,
): AppConfig {
  const nodeEnv = (env.NODE_ENV ?? "development").trim() || "development";
  const port = parsePositiveInt(env.PORT, 3000, "PORT");
  const databasePath =
    (env.DATABASE_PATH ?? "./data/directory.sqlite").trim() ||
    "./data/directory.sqlite";
  const frontendOrigin = parseOrigin(
    env.FRONTEND_ORIGIN,
    "http://localhost:5173",
  );
  const rateLimitReadPerMin = parsePositiveInt(
    env.RATE_LIMIT_READ_PER_MIN,
    60,
    "RATE_LIMIT_READ_PER_MIN",
  );
  const rateLimitWritePerMin = parsePositiveInt(
    env.RATE_LIMIT_WRITE_PER_MIN,
    10,
    "RATE_LIMIT_WRITE_PER_MIN",
  );
  const trustProxy = parseTrustProxy(env.TRUST_PROXY);

  return {
    nodeEnv,
    port,
    databasePath,
    frontendOrigin,
    rateLimitReadPerMin,
    rateLimitWritePerMin,
    trustProxy,
  };
}
