import { Alert } from "../../components/Alert.tsx";
import { HexValue } from "../../components/HexValue.tsx";
import { CheckIcon, CrossIcon } from "../../components/icons.tsx";
import type { ErrorInfo } from "../../crypto/errors.ts";
import type { InspectionData } from "../../crypto/inspect.ts";
import type { VerificationStatus } from "../../crypto/verify.ts";
import { COPY } from "../../lib/copy.ts";
import { formatFileSize } from "../../lib/fileGuard.ts";
import { HashDiff } from "./HashDiff.tsx";

export interface InspectionPanelProps {
  readonly data: InspectionData;
  readonly verificationStatus?: VerificationStatus;
  readonly verificationReasons?: readonly ErrorInfo[];
}

export function InspectionPanel({
  data,
  verificationStatus,
  verificationReasons = [],
}: InspectionPanelProps) {
  return (
    <section
      aria-labelledby="inspeksi-heading"
      className="space-y-6 rounded-lg border border-slate-300 bg-white p-4 sm:p-6"
    >
      <h2 id="inspeksi-heading" className="text-xl font-semibold text-slate-900">
        Panel Inspeksi Kriptografi
      </h2>

      <Alert
        variant="info"
        title="Cara membaca panel"
        message={COPY.inspection.howToRead}
      />

      {/* 1. Dokumen */}
      <section className="space-y-2 border-t border-slate-200 pt-4">
        <h3 className="text-lg font-semibold text-slate-900">1. Dokumen</h3>
        <dl className="grid gap-2 text-sm sm:grid-cols-2">
          <div>
            <dt className="font-medium text-slate-700">Nama berkas</dt>
            <dd className="break-all text-slate-900">
              <bdi dir="auto">{data.document.name}</bdi>
            </dd>
          </div>
          <div>
            <dt className="font-medium text-slate-700">Ukuran</dt>
            <dd className="text-slate-900">
              {formatFileSize(data.document.sizeBytes)}
            </dd>
          </div>
        </dl>
      </section>

      {/* 2. Hash SHA-256 */}
      <section className="space-y-2 border-t border-slate-200 pt-4">
        <h3 className="text-lg font-semibold text-slate-900">
          2. Hash SHA-256 dokumen
        </h3>
        {data.mode === "verification" &&
        data.documentHash.expectedHex &&
        data.documentHash.computedHex ? (
          <HashDiff
            expectedHex={data.documentHash.expectedHex}
            computedHex={data.documentHash.computedHex}
          />
        ) : data.documentHash.computedHex ? (
          <HexValue
            label="SHA-256 hasil hitung"
            value={data.documentHash.computedHex}
            copyable
          />
        ) : (
          <p className="text-sm text-slate-700">
            Hash dokumen tidak dihitung karena format signature tidak didukung.
          </p>
        )}
      </section>

      {/* 3. Public key */}
      <section className="space-y-3 border-t border-slate-200 pt-4">
        <h3 className="text-lg font-semibold text-slate-900">3. Public key</h3>
        <p className="text-sm text-slate-800">
          <span className="font-medium">Sumber kunci:</span>{" "}
          {data.publicKey.sourceLabel}
        </p>

        {data.mode === "verification" &&
        data.publicKey.expectedFingerprint !== null ? (
          <div className="space-y-3">
            {data.publicKey.fingerprintMatch !== null ? (
              <div className="flex items-center gap-1.5 text-sm font-medium">
                {data.publicKey.fingerprintMatch ? (
                  <span className="inline-flex items-center gap-1.5 text-green-900">
                    <CheckIcon className="h-4 w-4" />
                    <span>Fingerprint cocok dengan signature</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-red-900">
                    <CrossIcon className="h-4 w-4" />
                    <span>Fingerprint tidak cocok dengan signature</span>
                  </span>
                )}
              </div>
            ) : null}

            <HexValue
              label="Fingerprint diharapkan (dari signature)"
              value={data.publicKey.expectedFingerprint}
              grouped
              copyable
            />

            {data.publicKey.computedFingerprint ? (
              <HexValue
                label="Fingerprint hasil hitung (dari kunci yang dipakai)"
                value={data.publicKey.computedFingerprint}
                grouped
                copyable
              />
            ) : null}
          </div>
        ) : data.publicKey.computedFingerprint ? (
          <HexValue
            label="Fingerprint public key (SHA-256 DER SPKI)"
            value={data.publicKey.computedFingerprint}
            grouped
            copyable
          />
        ) : null}

        {data.publicKey.publicKeyPem ? (
          <details className="rounded-lg border border-slate-300 bg-slate-50 p-3">
            <summary className="cursor-pointer text-sm font-medium text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700">
              Lihat public key (PEM SPKI)
            </summary>
            <pre className="mt-2 overflow-x-auto font-mono text-xs leading-relaxed text-slate-900">
              {data.publicKey.publicKeyPem}
            </pre>
          </details>
        ) : null}
      </section>

      {/* 4. Algoritma */}
      <section className="space-y-2 border-t border-slate-200 pt-4">
        <h3 className="text-lg font-semibold text-slate-900">4. Algoritma</h3>
        {data.algorithms ? (
          <dl className="grid gap-2 text-sm sm:grid-cols-3">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <dt className="font-medium text-slate-700">Tanda tangan</dt>
              <dd className="mt-1 font-mono font-semibold text-slate-900">
                {data.algorithms.signatureAlgorithm}
              </dd>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <dt className="font-medium text-slate-700">Hash</dt>
              <dd className="mt-1 font-mono font-semibold text-slate-900">
                {data.algorithms.hashAlgorithm}
              </dd>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <dt className="font-medium text-slate-700">Kurva</dt>
              <dd className="mt-1 font-mono font-semibold text-slate-900">
                {data.algorithms.curve}
              </dd>
            </div>
          </dl>
        ) : (
          <p className="text-sm text-slate-700">
            Operasi algoritma kripto tidak dijalankan.
          </p>
        )}
      </section>

      {/* 5. Waktu */}
      <section className="space-y-2 border-t border-slate-200 pt-4">
        <h3 className="text-lg font-semibold text-slate-900">5. Waktu</h3>
        {data.timestamp ? (
          <div className="text-sm">
            <p className="text-slate-700">
              Waktu (klaim penandatangan, dari jam browser):
            </p>
            <p className="mt-1 font-mono text-slate-900">{data.timestamp}</p>
          </div>
        ) : (
          <p className="text-sm text-slate-700">Tidak tersedia.</p>
        )}
        {data.signerDisplayName !== null ? (
          <p className="text-sm text-slate-800">
            <span className="font-medium">Nama tampilan penandatangan:</span>{" "}
            <bdi dir="auto">{data.signerDisplayName}</bdi>
          </p>
        ) : null}
      </section>

      {/* 6. Signature */}
      <section className="space-y-3 border-t border-slate-200 pt-4">
        <h3 className="text-lg font-semibold text-slate-900">
          6. Signature (IEEE P1363)
        </h3>
        {data.signature.base64url ? (
          <HexValue
            label="Signature (Base64url tanpa padding, 86 karakter)"
            value={data.signature.base64url}
            copyable
          />
        ) : (
          <p className="text-sm text-slate-700">Nilai signature tidak tersedia.</p>
        )}

        {data.signature.rHex && data.signature.sHex ? (
          <div className="space-y-3">
            <HexValue
              label="r (32 byte pertama)"
              value={data.signature.rHex}
              copyable
            />
            <HexValue
              label="s (32 byte berikutnya)"
              value={data.signature.sHex}
              copyable
            />
          </div>
        ) : null}
      </section>

      {/* 7. Payload kanonis */}
      <section className="space-y-2 border-t border-slate-200 pt-4">
        <h3 className="text-lg font-semibold text-slate-900">
          7. Payload kanonis
        </h3>
        {data.canonicalPayload.text ? (
          <HexValue
            label="String payload UTF-8 yang ditandatangani/diverifikasi"
            value={data.canonicalPayload.text}
            copyable
          />
        ) : (
          <p className="text-sm text-slate-700">
            Payload kanonis tidak dapat dibangun.
          </p>
        )}

        {data.canonicalPayload.sha256Hex ? (
          <div className="pt-1">
            <HexValue
              label="Digest SHA-256 payload (dihitung terpisah untuk inspeksi; sign/verify menghitung hash payload secara internal)"
              value={data.canonicalPayload.sha256Hex}
              copyable
            />
          </div>
        ) : null}
      </section>

      {/* 8. Status dan alasan */}
      <section className="space-y-2 border-t border-slate-200 pt-4">
        <h3 className="text-lg font-semibold text-slate-900">
          8. Status dan alasan
        </h3>
        {data.mode === "signing" ? (
          <p className="inline-flex items-center gap-1.5 text-sm font-medium text-green-900">
            <CheckIcon className="h-4 w-4" />
            <span>Verifikasi mandiri: lulus</span>
          </p>
        ) : (
          <div className="space-y-2 text-sm">
            <p className="font-medium text-slate-900">
              Status akhir: {verificationStatus ?? "—"}
            </p>
            {verificationReasons.length > 0 ? (
              <ul className="list-disc space-y-1 pl-5 text-red-900">
                {verificationReasons.map((reason, idx) => (
                  <li key={`${reason.id}-${idx}`}>
                    <span className="font-mono font-semibold">{reason.id}</span>
                    {` (${reason.code}): `}
                    {reason.message}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-green-900">Tidak ada kesalahan yang tercatat.</p>
            )}
          </div>
        )}
      </section>
    </section>
  );
}
