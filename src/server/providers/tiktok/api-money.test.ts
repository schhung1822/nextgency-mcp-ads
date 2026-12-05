// apiMoney (audit 2026-11-26): the amount sent to TikTok is validated AFTER rounding to the currency precision, so an
// amount that rounds to 0 is refused instead of being sent as budget / bid 0.
import { describe, expect, it } from "vitest"

import { apiMoney } from "./api"

describe("apiMoney", () => {
  it("rounds to the currency precision", () => {
    expect(apiMoney(500000.4, "VND")).toBe(500000)
    expect(apiMoney(12.345, "USD")).toBe(12.35)
  })

  it("refuses amounts that are not positive after rounding", () => {
    for (const [amount, cur] of [
      [0.4, "VND"],
      [0.004, "USD"],
      [0, "USD"],
      [-5, "USD"],
      [Number.NaN, "USD"],
      [Number.POSITIVE_INFINITY, "USD"],
    ] as const) {
      expect(() => apiMoney(amount, cur), `${amount} ${cur}`).toThrow()
    }
  })
})
