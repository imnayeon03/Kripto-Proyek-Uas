import { useState } from "react";
import { Alert } from "../../components/Alert.tsx";
import { Button } from "../../components/Button.tsx";
import { Field } from "../../components/Field.tsx";
import { FilePicker } from "../../components/FilePicker.tsx";
import { HexValue } from "../../components/HexValue.tsx";
import { searchPublicKeys } from "../../lib/apiClient.ts";
import { COPY } from "../../lib/copy.ts";
import { type AppError, toAppError } from "../../lib/errors.ts";
import type { PublicKeyRecord } from "../../types/api.ts";
import { KeyRecordCard } from "../directory/KeyRecordCard.tsx";

export type SelectedKeySource =
  | { readonly kind: "local"; readonly file: File | null }
  | { readonly kind: "directory"; readonly record: PublicKeyRecord | null }
  | { readonly kind: "embedded" };

export interface PublicKeySourcePickerProps {
  readonly value: SelectedKeySource;
  readonly disabled?: boolean;
  readonly onChange: (next: SelectedKeySource) => void;
}

export function PublicKeySourcePicker({
  value,
  disabled = false,
  onChange,
}: PublicKeySourcePickerProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [queryText, setQueryText] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<AppError | null>(null);
  const [results, setResults] = useState<readonly PublicKeyRecord[] | null>(
    null,
  );

  async function runDirectorySearch() {
    setSearching(true);
    setSearchError(null);
    try {
      const resp = await searchPublicKeys(queryText.trim(), 1, 10);
      setResults(resp.data);
    } catch (err) {
      setSearchError(toAppError(err));
      setResults(null);
    } finally {
      setSearching(false);
    }
  }

  return (
    <div className="space-y-4">
      <fieldset className="space-y-3" disabled={disabled}>
        <legend className="text-sm font-medium text-slate-900">
          Sumber public key verifikasi{" "}
          <span className="font-normal text-slate-700">(wajib)</span>
        </legend>

        {/* Opsi 1: Berkas lokal */}
        <div className="rounded-lg border border-slate-300 bg-slate-50 p-3">
          <label className="flex min-h-11 cursor-pointer items-center gap-3">
            <input
              type="radio"
              name="verify-key-source"
              value="local"
              checked={value.kind === "local"}
              onChange={() => onChange({ kind: "local", file: null })}
              className="h-4 w-4 accent-blue-700"
            />
            <span className="text-sm font-medium text-slate-900">
              Berkas lokal (PEM)
            </span>
          </label>

          {value.kind === "local" ? (
            <div className="mt-3 pl-1 sm:pl-7">
              <FilePicker
                kind="pem"
                label="Pilih berkas public key (PEM SPKI P-256)"
                requiredMark
                file={value.file}
                disabled={disabled}
                onSelectFile={(f) => onChange({ kind: "local", file: f })}
              />
            </div>
          ) : null}
        </div>

        {/* Opsi 2: Direktori */}
        <div className="rounded-lg border border-slate-300 bg-slate-50 p-3">
          <label className="flex min-h-11 cursor-pointer items-center gap-3">
            <input
              type="radio"
              name="verify-key-source"
              value="directory"
              checked={value.kind === "directory"}
              onChange={() => {
                onChange({ kind: "directory", record: null });
                setSearchOpen(true);
              }}
              className="h-4 w-4 accent-blue-700"
            />
            <span className="text-sm font-medium text-slate-900">
              Direktori
            </span>
          </label>

          {value.kind === "directory" ? (
            <div className="mt-3 space-y-3 pl-1 sm:pl-7">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="secondary"
                  disabled={disabled}
                  onClick={() => setSearchOpen((prev) => !prev)}
                >
                  {searchOpen ? "Tutup pencarian" : "Cari di direktori…"}
                </Button>
              </div>

              {value.record ? (
                <div className="space-y-2 rounded-lg border border-blue-700 bg-white p-3">
                  <p className="text-sm font-medium text-slate-900">
                    Kunci terpilih dari direktori:{" "}
                    <bdi dir="auto">{value.record.displayName}</bdi>
                  </p>
                  <HexValue
                    label="Fingerprint kunci terpilih"
                    value={value.record.fingerprint}
                    grouped
                  />
                  <Alert
                    variant="warning"
                    title="Catatan identitas direktori"
                    message={COPY.directory.selfAssertedBanner}
                  />
                </div>
              ) : null}

              {searchOpen ? (
                <div className="space-y-3 rounded-lg border border-slate-300 bg-white p-3">
                  <Alert
                    variant="warning"
                    title="Peringatan direktori"
                    message={COPY.directory.selfAssertedBanner}
                  />

                  <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                    <div className="flex-1">
                      <Field
                        label="Cari nama pemilik di direktori"
                        value={queryText}
                        placeholder="Kosongkan untuk melihat kunci terbaru"
                        onChange={(e) => setQueryText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            void runDirectorySearch();
                          }
                        }}
                      />
                    </div>
                    <Button
                      variant="primary"
                      busy={searching}
                      busyLabel="Mencari…"
                      onClick={() => {
                        void runDirectorySearch();
                      }}
                    >
                      {COPY.buttons.search}
                    </Button>
                  </div>

                  {searchError ? (
                    <Alert
                      variant={
                        searchError.id === "ERR-24" ? "error" : "warning"
                      }
                      title="Pencarian direktori gagal"
                      code={`${searchError.id} · ${searchError.code}`}
                      message={
                        searchError.id === "ERR-17" &&
                        searchError.retryAfterSeconds !== undefined
                          ? `Terlalu banyak permintaan. Coba lagi dalam ${searchError.retryAfterSeconds} detik.`
                          : searchError.message
                      }
                      hint={
                        searchError.id === "ERR-16"
                          ? "Gunakan berkas lokal untuk melanjutkan verifikasi tanpa direktori."
                          : searchError.hint
                      }
                    />
                  ) : null}

                  {results !== null ? (
                    results.length === 0 ? (
                      <p className="text-sm text-slate-700">
                        {queryText.trim().length > 0
                          ? `Tidak ada kunci yang cocok dengan '${queryText.trim()}'.`
                          : "Belum ada kunci di direktori."}
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {results.map((rec) => (
                          <KeyRecordCard
                            key={rec.id}
                            record={rec}
                            selected={value.record?.id === rec.id}
                            actionLabel="Pilih kunci ini"
                            onSelect={(chosen) => {
                              onChange({ kind: "directory", record: chosen });
                              setSearchOpen(false);
                            }}
                          />
                        ))}
                      </div>
                    )
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>

        {/* Opsi 3: Kunci tertanam (default bila tak ada pilihan lain) */}
        <div className="rounded-lg border border-slate-300 bg-slate-50 p-3">
          <label className="flex min-h-11 cursor-pointer items-center gap-3">
            <input
              type="radio"
              name="verify-key-source"
              value="embedded"
              checked={value.kind === "embedded"}
              onChange={() => onChange({ kind: "embedded" })}
              className="h-4 w-4 accent-blue-700"
            />
            <span className="text-sm font-medium text-slate-900">
              Kunci yang tertanam dalam signature
            </span>
          </label>

          {/* Peringatan §9.4 selalu tampil permanen di bawah opsi kunci tertanam (UX §7.10). */}
          <div className="mt-3 pl-1 sm:pl-7">
            <Alert
              variant="warning"
              title="Kunci belum dikonfirmasi"
              message={COPY.verify.embeddedKeyWarning}
            />
          </div>
        </div>
      </fieldset>
    </div>
  );
}
