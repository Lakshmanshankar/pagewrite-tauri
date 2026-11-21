import { describe, expect, it } from "vitest";
import { err, isErr, isOk, ok, unwrapResult } from "../result.js";

describe("result type utilities", () => {
  it("creates and identifies ok results", () => {
    const res = ok(42);
    expect(res.ok).toBe(true);
    expect(isOk(res)).toBe(true);
    expect(isErr(res)).toBe(false);
    expect(unwrapResult(res)).toBe(42);
  });

  it("creates and identifies err results", () => {
    const error = new Error("Failed");
    const res = err(error);
    expect(res.ok).toBe(false);
    expect(isErr(res)).toBe(true);
    expect(isOk(res)).toBe(false);
    expect(() => unwrapResult(res)).toThrow("Failed");
  });
});
