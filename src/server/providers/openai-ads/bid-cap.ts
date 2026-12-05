// OpenAI Ads effective bid vs the MCP bid cap (security audit 2026-11-26). The bid actually paid for an audience is
// max_bid × its custom-audience multiplier, and an update merges the values already on the ad group: a call that only
// raises a multiplier (or only max_bid while a multiplier is stored) must still be checked. The adapter knows the
// resolved config, so it calls MutationOptions.bidCapGuard (set by mcp-core) with the effective bid in MAJOR units.
import type { MutationOptions } from "../types"
import { fromMicros } from "../money"
import type { RawBiddingConfig } from "./objects"

/** Effective maximum bid (major units) of a fixed-bid config: max_bid × the largest multiplier (≥ 1); null otherwise. */
export function effectiveBid(
  c: RawBiddingConfig | undefined | null
): number | null {
  if (!c || c.strategy !== "fixed_bid" || typeof c.max_bid_micros !== "number")
    return null
  const bid = fromMicros(c.max_bid_micros)
  if (bid === null) return null
  const mult = Math.max(
    1,
    ...(c.custom_audience_bid_multipliers ?? []).map(
      (m) => m.bid_multiplier_micros / 1_000_000
    )
  )
  return bid * mult
}

/**
 * Checks the new config's effective bid against the MCP bid cap when it RAISES the effective bid (lowering a bid that
 * is already above a cap set later stays possible). No guard (direct adapter use / tests) → not checked here; mcp-core
 * always passes one for writes.
 */
export function guardEffectiveBid(
  opts: Pick<MutationOptions, "bidCapGuard">,
  before: RawBiddingConfig | undefined | null,
  after: RawBiddingConfig | undefined | null,
  currency: string
): void {
  const next = effectiveBid(after)
  if (next === null || !opts.bidCapGuard) return
  const prev = effectiveBid(before)
  if (prev !== null && next <= prev) return
  const multiplied = (after?.custom_audience_bid_multipliers ?? []).some(
    (m) => m.bid_multiplier_micros > 1_000_000
  )
  opts.bidCapGuard({
    amount: next,
    currency,
    field: multiplied ? "max_bid × hệ số tệp đối tượng" : "max_bid",
  })
}
