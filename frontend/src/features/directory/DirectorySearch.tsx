import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Alert } from "../../components/Alert.tsx";
import { Button } from "../../components/Button.tsx";
import { Field } from "../../components/Field.tsx";
import { CheckIcon, CrossIcon } from "../../components/icons.tsx";
import { searchPublicKeys } from "../../lib/apiClient.ts";
import { COPY } from "../../lib/copy.ts";
import { type AppError, toAppError } from "../../lib/errors.ts";
import type { PublicKeyRecord } from "../../types/api.ts";
import { KeyRecordCard } from "./KeyRecordCard.tsx";
import {
  buildPaginationSummary,
  compareFingerprintsStrict,
  validateDirectorySearchTerm,
} from "./directoryUtils.ts";

const PAGE_SIZE = 20;

export function DirectorySearch() {
  const navigate = useNavigate();

  const [inputQuery, setInputQuery] = useState("");
  const [activeQuery, setActiveQuery] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<AppError | null>(null);
  const [records, setRecords] = useState<readonly PublicKeyRecord[]>([]);
  const [total, setTotal] = useState(0);

  // Pembanding fingerprint manual (Could, FR-03.15).
  const [expectedFpInput, setExpectedFpInput] = useState("");
  const [selectedForCompare, setSelectedForCompare] =
    useState<PublicKeyRecord | null>(null);

  const loadPage = useCallback(async (q: string, targetPage: number) => {
    setLoading(true);
    setError(null);
    try {
      const resp = await searchPublicKeys(q, targetPage, PAGE_SIZE);
      setRecords(resp.data);
      setTotal(resp.total);
      setPage(resp.page);
      setActiveQuery(q);
    } catch (err) {
      setError(toAppError(err));
      setRecords([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPage("", 1);
  }, [loadPage]);

  const queryCheck = validateDirectorySearchTerm(inputQuery);

  function handleSearchSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!queryCheck.ok) {
      setError(queryCheck.error);
      return;
    }
    void loadPage(queryCheck.value, 1);
  }

  function handleUseForVerification(record: PublicKeyRecord) {
    // Bawa record lewat router state di memori, bukan query string atau penyimpanan (UX §4.2).
    navigate("/verifikasi", {
      state: { selectedKeyRecord: record },
    });
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const comparisonResult =
    selectedForCompare && expectedFpInput.trim().length > 0
      ? compareFingerprintsStrict(
          expectedFpInput,
          selectedForCompare.fingerprint,
        )
      : null;

  return (
    <div className="space-y-6">
      {/* Banner self-asserted selalu terlihat di atas hasil direktori (UX §8.5, §9.5). */}
      <Alert
        variant="warning"
        title="Peringatan identitas direktori"
        message={COPY.directory.selfAssertedBanner}
      />

      <form
        onSubmit={handleSearchSubmit}
        className="flex flex-col gap-3 rounded-lg border border-slate-300 bg-white p-4 sm:flex-row sm:items-end sm:p-6"
      >
        <div className="flex-1">
          <Field
            label="Cari nama pemilik"
            value={inputQuery}
            placeholder="Ketik nama (maks. 64 karakter), kosongkan untuk semua"
            errorText={!queryCheck.ok ? queryCheck.error.message : undefined}
            onChange={(e) => setInputQuery(e.target.value)}
          />
        </div>
        <Button
          type="submit"
          variant="primary"
          busy={loading}
          busyLabel="Memuat…"
          disabled={!queryCheck.ok}
          fullWidthMobile
        >
          {COPY.buttons.search}
        </Button>
      </form>

      {error ? (
        <Alert
          variant={error.id === "ERR-24" ? "error" : "warning"}
          title={
            error.id === "ERR-24"
              ? "Data direktori tidak konsisten"
              : "Direktori tidak dapat diakses"
          }
          code={`${error.id} · ${error.code}`}
          message={
            error.id === "ERR-17" && error.retryAfterSeconds !== undefined
              ? `Terlalu banyak permintaan. Coba lagi dalam ${error.retryAfterSeconds} detik.`
              : error.message
          }
          hint={
            error.id === "ERR-16"
              ? "Fitur tanda tangan dan verifikasi dengan berkas kunci lokal tetap dapat digunakan."
              : error.hint
          }
        />
      ) : null}

      {loading ? (
        <p role="status" aria-live="polite" className="text-sm text-slate-700">
          Memuat…
        </p>
      ) : !error && records.length === 0 ? (
        <div className="rounded-lg border border-slate-300 bg-white p-6 text-sm text-slate-800">
          {activeQuery.length > 0 ? (
            <p>
              Tidak ada kunci yang cocok dengan &lsquo;
              <bdi dir="auto">{activeQuery}</bdi>&rsquo;.
            </p>
          ) : (
            <p>Belum ada public key yang dipublikasikan di direktori.</p>
          )}
        </div>
      ) : records.length > 0 ? (
        <div className="space-y-4">
          <p className="text-sm font-medium text-slate-700">
            {buildPaginationSummary(page, totalPages, total)}
          </p>

          <div className="space-y-4">
            {records.map((rec) => (
              <div key={rec.id} className="space-y-2">
                <KeyRecordCard
                  record={rec}
                  selected={selectedForCompare?.id === rec.id}
                  onSelect={handleUseForVerification}
                />
                <div className="flex justify-end">
                  <Button
                    variant="link"
                    onClick={() => setSelectedForCompare(rec)}
                  >
                    Bandingkan fingerprint kunci ini
                  </Button>
                </div>
              </div>
            ))}
          </div>

          {totalPages > 1 ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-300 bg-white p-4">
              <Button
                variant="secondary"
                disabled={page <= 1 || loading}
                onClick={() => {
                  void loadPage(activeQuery, page - 1);
                }}
              >
                Sebelumnya
              </Button>
              <span className="text-sm text-slate-800">
                Halaman {page} dari {totalPages}
              </span>
              <Button
                variant="secondary"
                disabled={page >= totalPages || loading}
                onClick={() => {
                  void loadPage(activeQuery, page + 1);
                }}
              >
                Berikutnya
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Pembanding fingerprint manual (Could, FR-03.15). */}
      <section className="space-y-3 rounded-lg border border-slate-300 bg-white p-4 sm:p-6">
        <h2 className="text-lg font-semibold text-slate-900">
          Pembanding fingerprint manual (opsional)
        </h2>
        <p className="text-sm text-slate-700">
          Tempel fingerprint yang Anda terima lewat kanal tepercaya, lalu pilih
          &ldquo;Bandingkan fingerprint kunci ini&rdquo; pada salah satu kartu
          di atas.
        </p>

        <Field
          label="Fingerprint yang diharapkan (64 hex lowercase)"
          value={expectedFpInput}
          placeholder="Contoh: 7e4ad5a8beb683eceade0e4b4d596a3f2bb4e200119de4b538cdd5c00daa93e4"
          onChange={(e) => setExpectedFpInput(e.target.value)}
        />

        {selectedForCompare ? (
          <p className="text-sm text-slate-800">
            Dibandingkan dengan:{" "}
            <strong className="font-semibold">
              <bdi dir="auto">{selectedForCompare.displayName}</bdi>
            </strong>{" "}
            (<code className="font-mono text-xs">{selectedForCompare.fingerprint.slice(0, 8)}…</code>)
          </p>
        ) : null}

        {comparisonResult !== null ? (
          <div
            role="status"
            className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium ${
              comparisonResult === "match"
                ? "border-green-700 bg-green-50 text-green-900"
                : "border-red-700 bg-red-50 text-red-900"
            }`}
          >
            {comparisonResult === "match" ? (
              <>
                <CheckIcon className="h-4 w-4" />
                <span>Cocok (64 karakter hex identik)</span>
              </>
            ) : (
              <>
                <CrossIcon className="h-4 w-4" />
                <span>
                  {comparisonResult === "invalid-format"
                    ? "Tidak cocok (masukan harus 64 karakter hex lowercase)"
                    : "Tidak cocok"}
                </span>
              </>
            )}
          </div>
        ) : null}
      </section>
    </div>
  );
}
