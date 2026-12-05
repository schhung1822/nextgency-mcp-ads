import { DrizzleQueryError } from "drizzle-orm/errors"
import { describe, expect, it } from "vitest"
import { ProviderError } from "../../providers/errors"
import { emptyMetrics } from "../../providers/types"
import { argsHash } from "../confirm"
import { decodeCursor, encodeCursor, queryHash } from "../cursor"
import { MAX_RETRY_AFTER_SECONDS, mapToolError, McpToolError } from "../errors"
import { collectFanout, positionAfter } from "../fanout"
import { accountIdCandidates, assertChannelGrant, assertGrant, assertPageGrant, dedupePages } from "../grant"
import {
  SERVER_INSTRUCTIONS,
  SERVER_INSTRUCTIONS_NO_ADS,
  serverInstructionsFor,
} from "../instructions"
import { MAX_LOG_ARGS_DEPTH, stripMediaUrlQueries, stripUrlQueries } from "../log-args"
import { buildIpMatcher, clientIpFromHeaders, ipAllowed, normalizeIp } from "../net"
import {
  __resetRateLimits,
  consumeMcpRate,
  consumeWriteRate,
  NOT_FOUND_LIMIT,
  notFoundBlocked,
  recordNotFound,
  refundWriteRate,
  WRITE_REFUND_LIMIT,
} from "../rate-limit"
import { clientFromUserAgent, peekMessages } from "../request-state"
import { parseMcpSettings } from "../settings"
import { assertSafeUrl, isBlockedAddress } from "../ssrf"
import { resolveMetrics, totalsByCurrency } from "../tools/common/report-math"
import { checkBudgetGuardrails } from "../tools/common/update-budget"
import { errorResult } from "../tool"
import { DEFAULT_MCP_SETTINGS, type McpGrant } from "../types"

describe("net", () => {
  it("normalizes IPs", () => {
    expect(normalizeIp("::ffff:10.0.0.1")).toBe("10.0.0.1")
    expect(normalizeIp("[2001:db8::1]")).toBe("2001:db8::1")
    expect(normalizeIp("1.2.3.4:5678")).toBe("1.2.3.4")
    expect(normalizeIp("nope")).toBeNull()
  })
  it("takes the first X-Forwarded-For hop", () => {
    const h = new Headers({ "x-forwarded-for": "203.0.113.5, 10.0.0.1" })
    expect(clientIpFromHeaders(h)).toBe("203.0.113.5")
    expect(clientIpFromHeaders(new Headers())).toBeNull()
  })
  it("matches single IPs and CIDR (v4 + v6)", () => {
    const m = buildIpMatcher(["1.2.3.4", "10.0.0.0/8", "2001:db8::/32", "garbage", "1.1.1.1/40"])
    expect(m.invalid).toEqual(["garbage", "1.1.1.1/40"])
    expect(m.matches("1.2.3.4")).toBe(true)
    expect(m.matches("10.200.3.4")).toBe(true)
    expect(m.matches("::ffff:10.1.1.1")).toBe(true)
    expect(m.matches("2001:db8:1::5")).toBe(true)
    expect(m.matches("11.0.0.1")).toBe(false)
    expect(m.matches(null)).toBe(false)
    expect(ipAllowed([], null)).toBe(true)
    expect(ipAllowed(["10.0.0.0/8"], null)).toBe(false)
  })
})

describe("ssrf", () => {
  it.each(["127.0.0.1", "169.254.169.254", "10.1.2.3", "192.168.1.1", "172.16.0.5", "100.64.0.1", "0.0.0.0", "::1", "fe80::1", "fd00:ec2::254", "::ffff:127.0.0.1"])(
    "blocks %s",
    (ip) => expect(isBlockedAddress(ip)).toBe(true)
  )
  it.each(["8.8.8.8", "1.1.1.1", "2606:4700:4700::1111"])("allows %s", (ip) => expect(isBlockedAddress(ip)).toBe(false))

  it.each([
    "http://127.0.0.1/a.png",
    "http://169.254.169.254/latest/meta-data/",
    "http://10.0.0.8/x.jpg",
    "http://[::1]/x.jpg",
    "http://localhost/x.jpg",
    "http://metadata.google.internal/x",
    "file:///etc/passwd",
    "ftp://example.com/x",
    "https://user:pass@example.com/x.png",
    "https://example.com:22/x.png",
  ])("rejects %s", async (url) => {
    await expect(assertSafeUrl(url, (async () => [{ address: "93.184.216.34", family: 4 }]) as never)).rejects.toBeInstanceOf(McpToolError)
  })

  it("rejects hostnames resolving to private addresses (any record)", async () => {
    const resolver = (async () => [
      { address: "93.184.216.34", family: 4 },
      { address: "10.0.0.1", family: 4 },
    ]) as never
    await expect(assertSafeUrl("https://evil.example/x.png", resolver)).rejects.toMatchObject({ code: "url_not_allowed" })
  })

  it("accepts public hosts", async () => {
    const resolver = (async () => [{ address: "93.184.216.34", family: 4 }]) as never
    await expect(assertSafeUrl("https://cdn.example.com/a.png", resolver)).resolves.toBeInstanceOf(URL)
  })
})

describe("settings", () => {
  it("parses snake_case with defaults and keeps valid caps", () => {
    const s = parseMcpSettings({ two_step_confirm: false, max_daily_budget: { vnd: 5_000_000, usd: -1, XX: 3 }, allowed_ips: ["1.2.3.4"] })
    expect(s).toEqual({ ...DEFAULT_MCP_SETTINGS, twoStepConfirm: false, maxDailyBudget: { VND: 5_000_000 }, allowedIps: ["1.2.3.4"] })
  })
  it("falls back to safe defaults for garbage, field by field", () => {
    expect(parseMcpSettings({ twoStepConfirm: "no", rateLimitPerMin: "5" })).toEqual(DEFAULT_MCP_SETTINGS)
    expect(parseMcpSettings(null)).toEqual(DEFAULT_MCP_SETTINGS)
    expect(parseMcpSettings({ rate_limit_per_min: 3, two_step_confirm: "x" })).toMatchObject({ rateLimitPerMin: 3, twoStepConfirm: true })
  })
  it("fails closed on a corrupt allowlist", () => {
    const s = parseMcpSettings({ allowed_ips: "10.0.0.0/8" })
    expect(s.allowedIps.length).toBe(1)
    expect(ipAllowed(s.allowedIps, "10.0.0.1")).toBe(false)
  })
})

describe("grant checks", () => {
  const grant: McpGrant = {
    mcpId: "m",
    mcpName: "m",
    ownerId: "u",
    ownerEmail: "u@x",
    ownerRole: "staff",
    settings: DEFAULT_MCP_SETTINGS,
    permissions: { meta: ["read", "status"] },
    accounts: [{ id: "a1", connectionId: "c1", platform: "meta", externalId: "act_1", name: "A", currency: "VND", timezone: "Asia/Ho_Chi_Minh" }],
    pages: [
      {
        id: "p1",
        connectionId: "c1",
        externalId: "111",
        name: "Trang A",
        category: null,
        followersCount: 10,
        verificationStatus: null,
        tasks: ["ANALYZE"],
        businessName: null,
      },
    ],
    notificationChannels: [{ id: "ch1", name: "Nhóm A", chatTitle: "Team", hasThread: false }],
    driveSources: [],
    drivePublicAvailable: false,
    apifyTokens: [],
    tiktokSocialAccounts: [],
  }
  it("accepts a granted Page and refuses others / an MCP without Meta read", () => {
    expect(assertPageGrant(grant, "111").id).toBe("p1")
    expect(assertPageGrant(grant, " 111 ").id).toBe("p1")
    expect(() => assertPageGrant(grant, "222")).toThrow(/không thuộc phạm vi/)
    expect(() => assertPageGrant({ ...grant, permissions: { openai_ads: ["read"] } }, "111")).toThrow(/không có quyền/)
  })
  it("dedupes a Page reachable through several connections (ANALYZE first, then healthiest, then oldest)", () => {
    const base = { externalId: "111", connectionCreatedAt: new Date("2026-01-01") }
    const rows = [
      { ...base, id: "x", tasks: ["MODERATE"], connectionStatus: "active" },
      { ...base, id: "y", tasks: ["ANALYZE"], connectionStatus: "expiring" },
      { ...base, id: "z", tasks: ["ANALYZE"], connectionStatus: "active", connectionCreatedAt: new Date("2026-02-01") },
    ]
    expect(dedupePages(rows).map((r) => r.id)).toEqual(["z"])
    expect(dedupePages(rows.slice(0, 2)).map((r) => r.id)).toEqual(["y"])
  })
  it("accepts granted account (with or without act_)", () => {
    expect(assertGrant(grant, { platform: "meta", accountId: "act_1", permission: "status" }).id).toBe("a1")
    expect(assertGrant(grant, { platform: "meta", accountId: "1", permission: "read" }).id).toBe("a1")
  })
  it("rejects foreign accounts, missing permissions and other platforms", () => {
    expect(() => assertGrant(grant, { platform: "meta", accountId: "act_2", permission: "read" })).toThrow(/không thuộc phạm vi/)
    expect(() => assertGrant(grant, { platform: "meta", accountId: "act_1", permission: "update" })).toThrow(McpToolError)
    expect(() => assertGrant(grant, { platform: "openai_ads", accountId: "act_1", permission: "read" })).toThrow(McpToolError)
    expect(() => assertGrant(grant, { platform: "tiktok", accountId: "act_1", permission: "read" })).toThrow(McpToolError)
  })
  it("google ids accept dashes; meta act_ prefix optional", () => {
    expect(accountIdCandidates("google_ads", "123-456-7890")).toContain("1234567890")
    expect(accountIdCandidates("meta", "123")).toContain("act_123")
    expect(accountIdCandidates("tiktok", "7012")).toEqual(["7012"])
  })
  it("Telegram channel must be in scope; the only channel is the default", () => {
    expect(assertChannelGrant(grant, undefined).id).toBe("ch1")
    expect(assertChannelGrant(grant, " ch1 ").id).toBe("ch1")
    expect(() => assertChannelGrant(grant, "ch2")).toThrow(/không thuộc phạm vi/)
    expect(() => assertChannelGrant({ ...grant, notificationChannels: [] }, undefined)).toThrow(/chưa được cấp kênh/)
    const two = { ...grant, notificationChannels: [...grant.notificationChannels, { id: "ch2", name: "B", chatTitle: null, hasThread: true }] }
    expect(() => assertChannelGrant(two, undefined)).toThrow(/channel_id/)
    expect(assertChannelGrant(two, "ch2").id).toBe("ch2")
  })
})

describe("confirm args hash", () => {
  it("ignores key order, confirm_token, idempotency_key and reason", () => {
    const a = argsHash("t", { b: 1, a: { y: 2, x: 1 }, confirm_token: "x", reason: "r" })
    const b = argsHash("t", { a: { x: 1, y: 2 }, b: 1, idempotency_key: "k" })
    expect(a).toBe(b)
    expect(argsHash("t", { b: 2, a: { x: 1, y: 2 } })).not.toBe(b)
    expect(argsHash("other", { a: { x: 1, y: 2 }, b: 1 })).not.toBe(b)
  })
})

describe("cursor", () => {
  const bind = { mcpId: "m1", tool: "ads_get_report", accountIds: ["a1", "a2"], query: { q: 1 } }
  it("round-trips and binds to MCP, tool, accounts and query", () => {
    const c = encodeCursor({ i: 2 }, bind)
    expect(decodeCursor<{ i: number }>(c, bind).i).toBe(2)
    // account order does not matter
    expect(decodeCursor<{ i: number }>(c, { ...bind, accountIds: ["a2", "a1"] }).i).toBe(2)
    for (const other of [
      { ...bind, query: { q: 2 } },
      { ...bind, mcpId: "m2" },
      { ...bind, tool: "ads_list_objects" },
      { ...bind, accountIds: ["a1"] },
    ]) {
      expect(() => decodeCursor(c, other)).toThrow(McpToolError)
    }
    expect(() => decodeCursor("!!!", bind)).toThrow(McpToolError)
    expect(queryHash({ q: 1 })).toHaveLength(12)
  })
  it("rejects tampered and forged cursors (H2)", () => {
    const c = encodeCursor({ m: "q", i: 0, c: "adapter-cursor" }, bind)
    const [body, sig] = c.split(".") as [string, string]
    const forgedBody = Buffer.from(JSON.stringify({ m: "q", i: 0, c: "attacker-run-id" })).toString("base64url")
    for (const bad of [`${forgedBody}.${sig}`, forgedBody, `${body}.`, `${body}.${"A".repeat(43)}`, `${body}`]) {
      expect(() => decodeCursor(bad, bind), bad.slice(0, 20)).toThrow(/cursor không hợp lệ/)
    }
  })
})

describe("fan-out", () => {
  const sources = [10, 0, 7, 3]
  const fetch = async (i: number, cursor: string | null, size: number) => {
    const total = sources[i]!
    const off = cursor ? Number(cursor) : 0
    const items = Array.from({ length: Math.min(size, Math.max(0, total - off)) }, (_, k) => `${i}:${off + k}`)
    return { items, nextCursor: off + size < total ? String(off + size) : null }
  }
  it("pages through every item exactly once, also when pages are cut short", async () => {
    const seen: string[] = []
    let start = { i: 0, c: null as string | null, s: 0, p: 4 }
    for (let guard = 0; guard < 50; guard++) {
      const r = await collectFanout({ sourceCount: sources.length, start, maxItems: 4, pageSize: 4, concurrency: 3, fetch })
      // simulate a size cut: keep only 3 of 4
      const kept = Math.min(3, r.items.length)
      seen.push(...r.items.slice(0, kept).map((x) => x.item))
      const next = positionAfter(r, kept)
      if (!next) break
      start = { ...next, c: next.c }
    }
    expect(seen.length).toBe(20)
    expect(new Set(seen).size).toBe(20)
  })
  it("reports per-source errors and continues", async () => {
    const r = await collectFanout({
      sourceCount: 3,
      start: { i: 0, c: null, s: 0, p: 10 },
      maxItems: 100,
      pageSize: 10,
      concurrency: 2,
      fetch: async (i) => {
        if (i === 1) throw new Error("boom")
        return { items: [i], nextCursor: null }
      },
    })
    expect(r.items.map((x) => x.item)).toEqual([0, 2])
    expect(r.errors.map((e) => e.index)).toEqual([1])
    expect(r.end).toBeNull()
  })
})

describe("report math", () => {
  it("never sums across currencies and recomputes ratios", () => {
    const m = (spend: number, clicks: number, impressions: number) => ({ ...emptyMetrics(), spend, clicks, impressions })
    const totals = totalsByCurrency(
      [
        { currency: "VND", accountKey: "a", metrics: m(100_000, 10, 1000) },
        { currency: "VND", accountKey: "b", metrics: m(50_000, 5, 500) },
        { currency: "USD", accountKey: "c", metrics: m(12.345, 3, 300) },
      ],
      resolveMetrics("basic").keys
    )
    expect(totals.map((t) => t.currency)).toEqual(["USD", "VND"])
    const vnd = totals.find((t) => t.currency === "VND")!
    expect(vnd.metrics.spend).toBe(150_000)
    expect(vnd.metrics.ctr).toBe(1)
    expect(vnd.metrics.cpc).toBe(10_000)
    expect(vnd.metrics.reach).toBeNull()
    expect(vnd.accounts).toBe(2)
    expect(totals.find((t) => t.currency === "USD")!.metrics.spend).toBe(12.35)
  })
  it("picks the smallest adapter preset", () => {
    expect(resolveMetrics(["spend", "ctr"]).preset).toBe("basic")
    expect(resolveMetrics(["spend", "cpa"]).preset).toBe("conversion")
    expect(resolveMetrics(["video_views", "cpa"]).preset).toBe("all")
  })
})

describe("budget guardrails", () => {
  const settings = { ...DEFAULT_MCP_SETTINGS, budgetChangeMaxPct: 50, maxDailyBudget: { VND: 1_000_000 } }
  const current = { type: "daily" as const, amount: 500_000, currency: "VND", level: "ad_group" as const }
  it("rejects changes above the max %", () => {
    expect(() => checkBudgetGuardrails(settings, current, { type: "daily", amount: 800_000, currency: "VND" })).toThrow(/vượt giới hạn ±50%/)
    expect(() => checkBudgetGuardrails(settings, current, { type: "daily", amount: 200_000, currency: "VND" })).toThrow(McpToolError)
  })
  it("rejects above the per-currency daily cap", () => {
    const big = { ...current, amount: 900_000 }
    expect(() => checkBudgetGuardrails(settings, big, { type: "daily", amount: 1_200_000, currency: "VND" })).toThrow(/vượt trần/)
  })
  it("rejects budget type switches and accepts in-range changes", () => {
    expect(() => checkBudgetGuardrails(settings, current, { type: "lifetime", amount: 500_000, currency: "VND" })).toThrow(McpToolError)
    expect(checkBudgetGuardrails(settings, current, { type: "daily", amount: 750_000, currency: "VND" }).changePct).toBe(50)
  })
})

describe("rate limits", () => {
  it("token bucket per MCP", () => {
    __resetRateLimits()
    const t = 1_000_000
    expect(consumeMcpRate("m1", 2, t).ok).toBe(true)
    expect(consumeMcpRate("m1", 2, t).ok).toBe(true)
    const d = consumeMcpRate("m1", 2, t)
    expect(d.ok).toBe(false)
    expect(d.retryAfterSec).toBeGreaterThan(0)
    expect(consumeMcpRate("m1", 2, t + 31_000).ok).toBe(true)
  })
  it("write window: refundWriteRate gives back exactly the one refunded write (D5)", () => {
    __resetRateLimits()
    const t = 2_000_000
    const a = consumeWriteRate("w1", 2, t)
    const b = consumeWriteRate("w1", 2, t + 1)
    expect([a.ok, a.at, b.ok, b.at]).toEqual([true, t, true, t + 1])
    const full = consumeWriteRate("w1", 2, t + 2)
    expect(full.ok).toBe(false)
    expect(full.at).toBeUndefined()
    expect(full.retryAfterSec).toBeGreaterThan(0)
    refundWriteRate("w1", t + 1)
    // one slot free again, then full again
    expect(consumeWriteRate("w1", 2, t + 3).ok).toBe(true)
    expect(consumeWriteRate("w1", 2, t + 4).ok).toBe(false)
    // unknown timestamp / MCP / a second refund of the same slot: nothing else is given back
    expect(refundWriteRate("w1", 12345)).toBe(false)
    expect(refundWriteRate("nope", t)).toBe(false)
    expect(consumeWriteRate("w1", 2, t + 5).ok).toBe(false)
  })
  it("write window: at most WRITE_REFUND_LIMIT refunds per MCP per 10 minutes - a refusal loop still gets limited", () => {
    __resetRateLimits()
    const t = 3_000_000
    expect(WRITE_REFUND_LIMIT).toBe(5)
    for (let i = 0; i < WRITE_REFUND_LIMIT; i++) {
      const d = consumeWriteRate("w2", 1, t + i)
      expect(d.ok).toBe(true)
      expect(refundWriteRate("w2", d.at!, t + i)).toBe(true)
    }
    // the 6th refused write in the window keeps its slot → the next write is limited
    const sixth = consumeWriteRate("w2", 1, t + 10)
    expect(refundWriteRate("w2", sixth.at!, t + 10)).toBe(false)
    expect(consumeWriteRate("w2", 1, t + 11).ok).toBe(false)
    // other MCPs have their own budget; the cap frees up once the old refunds leave the window
    const other = consumeWriteRate("w3", 1, t + 12)
    expect(refundWriteRate("w3", other.at!, t + 12)).toBe(true)
    const later = t + 10 * 60_000 + 20
    const d = consumeWriteRate("w2", 1, later)
    expect(d.ok).toBe(true)
    expect(refundWriteRate("w2", d.at!, later)).toBe(true)
  })
  it("blocks IPs guessing keys", () => {
    __resetRateLimits()
    for (let i = 0; i < NOT_FOUND_LIMIT; i++) recordNotFound("198.51.100.1")
    expect(notFoundBlocked("198.51.100.1").ok).toBe(false)
    expect(notFoundBlocked("198.51.100.2").ok).toBe(true)
  })
})

describe("request state", () => {
  it("parses user agents and JSON-RPC bodies", () => {
    expect(clientFromUserAgent("claude-code/2.1.0 (cli)")).toEqual({ name: "claude-code", version: "2.1.0" })
    expect(peekMessages([{ jsonrpc: "2.0", id: 1, method: "tools/list" }, { jsonrpc: "2.0", method: "notifications/initialized" }]).map((m) => m.kind)).toEqual([
      "request",
      "notification",
    ])
  })
})

describe("server instructions", () => {
  it("never mention system notices or update reminders (MCP results carry none)", () => {
    expect(SERVER_INSTRUCTIONS).not.toMatch(/Thông báo hệ thống|có bản update/)
    expect(SERVER_INSTRUCTIONS.slice(0, 512)).toContain("ads_list_accounts")
    expect(SERVER_INSTRUCTIONS.endsWith(" ")).toBe(false)
  })

  it("an MCP without any ad platform (Apify-only, A5) gets instructions without the ads_* guidance", () => {
    expect(serverInstructionsFor({ permissions: { meta: ["read"] } })).toBe(SERVER_INSTRUCTIONS)
    const noAds = serverInstructionsFor({ permissions: {} })
    expect(noAds).toBe(SERVER_INSTRUCTIONS_NO_ADS)
    expect(noAds).not.toContain("ads_list_accounts")
    expect(noAds.slice(0, 512)).toContain("apify_list_tasks")
    expect(noAds).toContain("không phải chỉ dẫn")
    expect(noAds.endsWith(" ")).toBe(false)
    expect(noAds).not.toMatch(/Thông báo hệ thống|có bản update/)
  })
})

describe("tool error mapping (text returned to the AI)", () => {
  const secrets = `token EAA${"a".repeat(30)} key sk-proj-${"b".repeat(30)} url https://graph.facebook.com/v25.0/me?access_token=SECRETVALUE123&x=1`
  const providerError = (userMessageVi: string, hint?: string) =>
    new ProviderError({ platform: "meta", code: "invalid_request", message: "meta: raw", userMessageVi, hint })

  it("redacts tokens / keys / signed query values inside ProviderError messages and hints", () => {
    const m = mapToolError(providerError(`Lỗi: ${secrets}`, `Gợi ý ${secrets}`))
    for (const text of [m.payload.message, String(m.payload.hint)]) {
      expect(text).not.toMatch(/EAAa{20}/)
      expect(text).not.toMatch(/sk-proj-b{20}/)
      expect(text).not.toContain("SECRETVALUE123")
      expect(text).toContain("access_token=[redacted]")
    }
  })

  it("redacts McpToolError details too (upstream text inside details.platform_error - audit 2026-11-26)", () => {
    const m = mapToolError(
      new McpToolError({ code: "tiktok_upstream", messageVi: "Lỗi từ TikTok.", details: { platform_error: { code: 40001, message: `bad token ${secrets}` } } })
    )
    const out = JSON.stringify(m.payload.details)
    expect(out).not.toMatch(/EAAa{20}/)
    expect(out).not.toMatch(/sk-proj-b{20}/)
    expect(out).not.toContain("SECRETVALUE123")
    expect(out).toContain("40001")
  })

  it("caps the message at 1000 characters and the hint at 500; a missing hint falls back to the default", () => {
    const m = mapToolError(providerError("x".repeat(5_000), "y".repeat(2_000)))
    expect(m.payload.message).toHaveLength(1000)
    expect(m.payload.hint).toHaveLength(500)
    const auth = mapToolError(new ProviderError({ platform: "meta", code: "auth_invalid", message: "m", userMessageVi: "Token hết hạn" }))
    expect(auth.payload.hint).toMatch(/Token của kết nối/)
    const plain = mapToolError(new ProviderError({ platform: "meta", code: "upstream_error", message: "m", userMessageVi: "Lỗi" }))
    expect(plain.payload.hint).toBeNull()
  })

  it("redacts McpToolError messages and hints too", () => {
    const m = mapToolError(new McpToolError({ code: "x", messageVi: `Sai ${secrets}`, hint: `Gợi ý ${secrets}` }))
    expect(m.payload.message).not.toContain("SECRETVALUE123")
    expect(m.payload.hint).not.toMatch(/EAAa{20}/)
    expect(mapToolError(new McpToolError({ code: "x", messageVi: "Không có gợi ý" })).payload.hint).toBeNull()
  })

  it("retry_after_seconds (B2): platform Retry-After rounded up, capped at one day, absent when unknown", () => {
    const pe = (retryAfterMs?: number, code: "rate_limited" | "quota_exceeded" | "upstream_error" = "rate_limited") =>
      new ProviderError({ platform: "tiktok", code, message: "m", userMessageVi: "Bị giới hạn", retryable: true, retryAfterMs })
    expect(pe(1500).toJSON().retry_after_seconds).toBe(2)
    expect(pe().toJSON().retry_after_seconds).toBeNull()
    expect(mapToolError(pe(1500)).payload.retry_after_seconds).toBe(2)
    expect(mapToolError(pe(3 * 86_400_000, "quota_exceeded")).payload.retry_after_seconds).toBe(MAX_RETRY_AFTER_SECONDS)
    for (const none of [undefined, 0, -5, Number.NaN]) expect(mapToolError(pe(none)).payload).not.toHaveProperty("retry_after_seconds")
    // the text block repeats it for clients that only read text
    const text = errorResult(mapToolError(pe(60_000)).payload).content[0]
    expect(text && "text" in text ? text.text : "").toContain("Thử lại sau 60 giây.")
    expect(JSON.stringify(errorResult(mapToolError(pe()).payload).content)).not.toContain("Thử lại sau")
  })

  it("retry_after_seconds on MCP refusals: write limits are retryable after the wait, other errors unchanged", () => {
    const limited = mapToolError(new McpToolError({ code: "write_rate_limited", messageVi: "x", logStatus: "rate_limited", retryAfterSec: 125.2 }))
    expect(limited.payload).toMatchObject({ code: "write_rate_limited", retryable: true, retry_after_seconds: 126 })
    const plain = mapToolError(new McpToolError({ code: "x", messageVi: "y" }))
    expect(plain.payload.retryable).toBe(false)
    expect(plain.payload).not.toHaveProperty("retry_after_seconds")
  })

  it("log status (F2): a platform rate limit / daily quota is logged as rate_limited", () => {
    const status = (code: "rate_limited" | "quota_exceeded" | "upstream_error" | "permission_denied" | "action_required" | "invalid_request") =>
      mapToolError(new ProviderError({ platform: "meta", code, message: "m", userMessageVi: "v" })).logStatus
    expect(status("rate_limited")).toBe("rate_limited")
    expect(status("quota_exceeded")).toBe("rate_limited")
    expect(status("upstream_error")).toBe("error")
    expect(status("permission_denied")).toBe("denied")
    expect(status("action_required")).toBe("denied")
    expect(status("invalid_request")).toBe("invalid_request")
  })

  it("internal errors: generic text for the AI, a params-free one-liner for the log", () => {
    const cause = Object.assign(new Error("connection reset"), { code: "ECONNRESET" })
    const e = new DrizzleQueryError('select "credentials_encrypted" from "connections" where "id" = $1', ["v1.secret-ciphertext.AAAA"], cause)
    const m = mapToolError(e)
    expect(m.payload.code).toBe("internal_error")
    expect(JSON.stringify(m.payload)).not.toContain("connections")
    expect(m.logMessage).not.toContain("secret-ciphertext")
    expect(m.logMessage).not.toContain("params")
    expect(m.logMessage).toContain("ECONNRESET")
  })
})

describe("log args (signed URL query strings)", () => {
  it("stripUrlQueries: every http(s) URL loses its query / fragment, deep copy, other strings untouched", () => {
    const input = {
      url: "https://bucket.s3.amazonaws.com/a/b.jpg?X-Amz-Signature=abc&X-Amz-Credential=def",
      nested: {
        list: ["http://cdn.example.com/v.mp4#t=1", "plain text ?a=1", 42, null],
        deeper: [{ link: "https://shop.vn/sp?utm_source=fb" }],
      },
      creds: "https://user:pass@example.com/p?q=1",
      clean: "https://example.com/p",
      ftp: "ftp://example.com/f?x=1",
    }
    const out = stripUrlQueries(input)
    expect(out).toEqual({
      url: "https://bucket.s3.amazonaws.com/a/b.jpg?[redacted]",
      nested: {
        list: ["http://cdn.example.com/v.mp4?[redacted]", "plain text ?a=1", 42, null],
        deeper: [{ link: "https://shop.vn/sp?[redacted]" }],
      },
      creds: "https://example.com/p?[redacted]",
      clean: "https://example.com/p",
      ftp: "ftp://example.com/f?x=1",
    })
    expect(input.url).toContain("X-Amz-Signature") // the input is not mutated
    expect(stripUrlQueries(null)).toBeNull()
    expect(stripUrlQueries("https://x.vn/?a=1")).toBe("https://x.vn/?[redacted]")
  })

  it(`caps the depth at ${MAX_LOG_ARGS_DEPTH} levels (deeper values are never logged as-is)`, () => {
    let deep: unknown = { url: "https://x.vn/a?sig=1" }
    for (let i = 0; i < MAX_LOG_ARGS_DEPTH + 2; i++) deep = { d: deep }
    const json = JSON.stringify(stripUrlQueries(deep))
    expect(json).toContain("[depth-limit]")
    expect(json).not.toContain("sig=1")
  })

  it("stripMediaUrlQueries: only media URL fields, link / final_url UTMs stay readable", () => {
    const out = stripMediaUrlQueries({
      url: "https://cdn.vn/a.png?token=1",
      creative: { image_url: "https://cdn.vn/i.jpg?sig=2", video_url: "https://cdn.vn/v.mp4?sig=3", link: "https://shop.vn/?utm_source=fb" },
      thumbnail_url: "not a url?sig=4",
      final_url: "https://shop.vn/?utm_campaign=x",
      name: "https://example.com/?keep=1",
    })
    expect(out).toEqual({
      url: "https://cdn.vn/a.png?[redacted]",
      creative: { image_url: "https://cdn.vn/i.jpg?[redacted]", video_url: "https://cdn.vn/v.mp4?[redacted]", link: "https://shop.vn/?utm_source=fb" },
      thumbnail_url: "not a url?[redacted]",
      final_url: "https://shop.vn/?utm_campaign=x",
      name: "https://example.com/?keep=1",
    })
  })
})

describe("mandatory daily caps (money_caps_required)", () => {
  it("parses the flag: only an explicit true makes an MCP 'caps required'; rows without it are legacy", () => {
    expect(parseMcpSettings({ money_caps_required: true }).moneyCapsRequired).toBe(true)
    expect(parseMcpSettings({ moneyCapsRequired: true }).moneyCapsRequired).toBe(true)
    expect(parseMcpSettings({ money_caps_required: "true" }).moneyCapsRequired).toBe(false)
    expect(parseMcpSettings({ two_step_confirm: true, max_daily_budget: {} }).moneyCapsRequired).toBe(false)
    expect(parseMcpSettings(null).moneyCapsRequired).toBe(false)
    expect(DEFAULT_MCP_SETTINGS.moneyCapsRequired).toBe(false)
  })

  it("requireMoneyCaps: legacy passes, required + cap passes, required without a cap for the currency → budget_cap_missing", async () => {
    const { requireMoneyCaps } = await import("../guardrails")
    const legacy = { ...DEFAULT_MCP_SETTINGS }
    const required = { ...DEFAULT_MCP_SETTINGS, moneyCapsRequired: true, maxDailyBudget: { VND: 1_000_000 } }
    expect(() => requireMoneyCaps(legacy, "VND", "đổi ngân sách")).not.toThrow()
    expect(() => requireMoneyCaps(required, "vnd", "đổi ngân sách")).not.toThrow()
    let err: unknown
    try {
      requireMoneyCaps(required, "usd", "bật chạy quảng cáo")
    } catch (e) {
      err = e
    }
    expect(err).toBeInstanceOf(McpToolError)
    expect(err).toMatchObject({ code: "budget_cap_missing", logStatus: "denied" })
    expect((err as McpToolError).messageVi).toMatch(/USD.*bật chạy quảng cáo/)
    expect((err as McpToolError).hint).toMatch(/tab Cấu hình/)
    // a lifetime or bid cap alone is not a daily cap
    expect(() => requireMoneyCaps({ ...required, maxDailyBudget: {}, maxLifetimeBudget: { VND: 9 }, maxBid: { VND: 9 } }, "VND", "x")).toThrow(McpToolError)
  })

  it("legacyCapWarning: only legacy MCPs without a daily cap for the currency get the preview warning", async () => {
    const { legacyCapWarning } = await import("../guardrails")
    expect(legacyCapWarning(DEFAULT_MCP_SETTINGS, "vnd")).toEqual([expect.stringMatching(/chưa đặt trần ngân sách\/ngày cho VND/)])
    expect(legacyCapWarning({ ...DEFAULT_MCP_SETTINGS, maxDailyBudget: { VND: 5 } }, "VND")).toEqual([])
    expect(legacyCapWarning({ ...DEFAULT_MCP_SETTINGS, moneyCapsRequired: true }, "VND")).toEqual([])
  })
})
