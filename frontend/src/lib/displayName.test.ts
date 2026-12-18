import { describe, expect, it } from "vitest";
import { validateAndNormalizeDisplayName } from "./displayName.ts";

describe("lib/displayName", () => {
  it("menormalkan trim + NFC dan menolak input melanggar DR-05 dengan ERR-23", () => {
    const ok = validateAndNormalizeDisplayName("  e\u0301  ");
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.value).toBe("\u00e9");
    }

    const empty = validateAndNormalizeDisplayName("   ");
    expect(empty.ok).toBe(false);
    if (!empty.ok) {
      expect(empty.error.id).toBe("ERR-23");
    }

    const ctrl = validateAndNormalizeDisplayName("Alice\nBob");
    expect(ctrl.ok).toBe(false);
    if (!ctrl.ok) {
      expect(ctrl.error.id).toBe("ERR-23");
    }
  });
});
