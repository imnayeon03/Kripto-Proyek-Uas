import { describe, expect, it } from "vitest";
import type { VerificationReport } from "../../crypto/verify.ts";
import { createAppError } from "../../lib/errors.ts";
import {
  INITIAL_VERIFICATION_STATE,
  verificationReducer,
} from "./useVerification.ts";

describe("features/verification/useVerification reducer", () => {
  it("mengosongkan hasil verifikasi dan error input pada INPUT_CHANGED (FR-08.08)", () => {
    const fakeReport = {
      kind: "report",
      status: "VALID",
    } as unknown as VerificationReport;

    const working = verificationReducer(INITIAL_VERIFICATION_STATE, {
      type: "START",
    });
    expect(working.status).toBe("working");

    const done = verificationReducer(working, {
      type: "REPORT",
      report: fakeReport,
    });
    expect(done.status).toBe("report");
    expect(done.report).toBe(fakeReport);

    const cleared = verificationReducer(done, { type: "INPUT_CHANGED" });
    expect(cleared).toEqual(INITIAL_VERIFICATION_STATE);

    const inputErr = verificationReducer(working, {
      type: "INPUT_ERROR",
      error: createAppError("ERR-02"),
    });
    expect(inputErr.status).toBe("input-error");
    expect(inputErr.report).toBeNull();
    expect(inputErr.error?.id).toBe("ERR-02");

    expect(
      verificationReducer(inputErr, { type: "INPUT_CHANGED" }),
    ).toEqual(INITIAL_VERIFICATION_STATE);
  });
});
