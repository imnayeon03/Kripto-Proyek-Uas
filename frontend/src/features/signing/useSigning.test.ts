import { describe, expect, it } from "vitest";
import type { SignDocumentResult } from "../../crypto/sign.ts";
import { createAppError } from "../../lib/errors.ts";
import { countHexDifferences } from "../inspection/hashDiffUtils.ts";
import { INITIAL_SIGNING_STATE, signingReducer } from "./useSigning.ts";

describe("features/signing/useSigning reducer & HashDiff", () => {
  it("mengosongkan hasil dan error pada aksi INPUT_CHANGED (FR-08.08)", () => {
    const fakeResult = { documentHash: "a".repeat(64) } as SignDocumentResult;

    const working = signingReducer(INITIAL_SIGNING_STATE, { type: "START" });
    expect(working.status).toBe("working");

    const done = signingReducer(working, {
      type: "SUCCESS",
      result: fakeResult,
      documentName: "original.txt",
    });
    expect(done.status).toBe("done");
    expect(done.result).toBe(fakeResult);

    const clearedAfterDone = signingReducer(done, { type: "INPUT_CHANGED" });
    expect(clearedAfterDone).toEqual(INITIAL_SIGNING_STATE);

    const errored = signingReducer(working, {
      type: "ERROR",
      error: createAppError("ERR-03"),
    });
    expect(errored.status).toBe("error");
    expect(errored.result).toBeNull();

    const clearedAfterError = signingReducer(errored, {
      type: "INPUT_CHANGED",
    });
    expect(clearedAfterError).toEqual(INITIAL_SIGNING_STATE);
  });

  it("menghitung jumlah perbedaan karakter hex pada HashDiff", () => {
    const h1 = "e83421d09097ceda4cb574a9601f5fd49c1162bfc588cc1b59812292342a071d";
    const h2 = "2db8172786d21bdf3b2dff59d245be8135fab15521a52986274ab8ac11550520";
    expect(countHexDifferences(h1, h1)).toBe(0);
    expect(countHexDifferences(h1, h2)).toBeGreaterThan(50);
  });
});
