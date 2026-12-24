import { describe, expect, it } from "vitest";
import { javaBigDecimal, javaFloating, javaInteger } from "../src/java-scalar";

describe("java-scalar with hostile input", () => {
  it("reads integers with huge exponents without computing the power", () => {
    for (const bits of [32, 64] as const) {
      expect(javaInteger("1.0e1000000000", bits)).toBe("0");
      expect(javaInteger("-1.5e-1000000000", bits)).toBe("0");
    }
  });

  it("keeps the low bits around the exponent cutoff", () => {
    expect(javaInteger("1.0e18", 64)).toBe("1000000000000000000");
    expect(javaInteger("1.0e63", 64)).toBe("-9223372036854775808");
    expect(javaInteger("1.0e64", 64)).toBe("0");
    expect(javaInteger("12.9", 32)).toBe("12");
    expect(javaInteger("1234.5e-3", 32)).toBe("1");
    expect(javaInteger("1234.5e-4", 32)).toBe("0");
  });

  // Quadratic backtracking takes well over the default test timeout here.
  it("rejects long malformed numbers in linear time", () => {
    const digits = "9".repeat(120_000);
    expect(javaBigDecimal(`${digits}x`)).toBeUndefined();
    expect(javaFloating(`${digits}x`, 64)).toBe("0.0");
    expect(javaFloating(`0x${digits}x`, 64)).toBe("0.0");
  });
});
