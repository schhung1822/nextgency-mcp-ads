// OpenAI Ads effective bid vs the MCP bid cap (audit 2026-11-26): max_bid × the largest audience multiplier, merged with
// the values already on the ad group, is what the cap must see.
import { describe, expect, it, vi } from "vitest"

import { effectiveBid, guardEffectiveBid } from "./bid-cap"
import type { RawBiddingConfig } from "./objects"

const fixed = (maxBid: number, ...mults: number[]): RawBiddingConfig => ({
  billing_event_type: "click",
  strategy: "fixed_bid",
  max_bid_micros: maxBid * 1_000_000,
  custom_audience_bid_multipliers: mults.map((m, i) => ({
    custom_audience_id: `a${i}`,
    bid_multiplier_micros: m * 1_000_000,
  })),
})

describe("effectiveBid", () => {
  it("max_bid × the largest multiplier (never below max_bid); null for automatic bidding", () => {
    expect(effectiveBid(fixed(2))).toBe(2)
    expect(effectiveBid(fixed(2, 3, 1.5))).toBe(6)
    expect(effectiveBid(fixed(2, 0.5))).toBe(2)
    expect(
      effectiveBid({ billing_event_type: "click", strategy: "maximize_clicks" })
    ).toBeNull()
  })
})

describe("guardEffectiveBid", () => {
  it("a multiplier-only raise is checked on the merged effective bid", () => {
    const bidCapGuard = vi.fn()
    // stored: 5 USD, no multiplier → update adds a 10× multiplier, max_bid untouched
    guardEffectiveBid({ bidCapGuard }, fixed(5), fixed(5, 10), "USD")
    expect(bidCapGuard).toHaveBeenCalledWith({
      amount: 50,
      currency: "USD",
      field: "max_bid × hệ số tệp đối tượng",
    })
  })

  it("a max_bid change keeps the stored multiplier in the check", () => {
    const bidCapGuard = vi.fn()
    guardEffectiveBid({ bidCapGuard }, fixed(4, 3), fixed(5, 3), "USD")
    expect(bidCapGuard).toHaveBeenCalledWith(
      expect.objectContaining({ amount: 15 })
    )
  })

  it("lowering (or keeping) the effective bid is not blocked; the guard's error propagates", () => {
    const bidCapGuard = vi.fn()
    guardEffectiveBid({ bidCapGuard }, fixed(5, 3), fixed(4, 3), "USD")
    guardEffectiveBid({ bidCapGuard }, fixed(5, 3), fixed(5, 3), "USD")
    expect(bidCapGuard).not.toHaveBeenCalled()
    const refuse = () => {
      throw new Error("bid_cap_exceeded")
    }
    expect(() =>
      guardEffectiveBid({ bidCapGuard: refuse }, undefined, fixed(5, 2), "USD")
    ).toThrow("bid_cap_exceeded")
  })
})
