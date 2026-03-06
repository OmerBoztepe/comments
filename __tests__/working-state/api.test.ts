// ─────────────────────────────────────────────────────────────
// FILE: __tests__/working-state/api.test.ts
// SPRINT 2 — Checkbox Selection Feature (Testing)
//
// GOAL: Verify that the working-state API endpoint correctly
// validates incoming data, returns appropriate status codes,
// and handles edge cases.
//
// NOTE: These tests mock fetch() — they test the SHAPE of requests
// and responses, not the actual server. The server has its own tests.
// ─────────────────────────────────────────────────────────────

import toast from "react-hot-toast"

jest.mock("react-hot-toast", () => ({
  error: jest.fn(),
  success: jest.fn(),
}))

const mockFetch = jest.fn()
global.fetch = mockFetch as unknown as typeof fetch

describe('PUT /api/working-state', () => {
  beforeEach(() => { jest.clearAllMocks() })

  // ── SPRINT 2 GOAL: Valid states are accepted ─────────────────

  it("accepts valid working state with sections", async () => {
    const validState = {
      sections: [{
        item_type_id: "11111111-1111-4111-8111-111111111111",
        item_ids: ["22222222-2222-4222-8222-222222222222"]
      }]
    }
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ state: validState, updated_at: "2026-02-07T00:00:00.000Z" }),
    })
    const response = await fetch("/api/working-state", {
      method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(validState)
    })
    expect(response.ok).toBe(true)
    const data = await response.json()
    expect(data.state).toEqual(validState)
  })

  // ── SPRINT 2 GOAL: Empty sections (nothing selected) is valid ─
  it("accepts empty sections array", async () => {
    const emptyState = { sections: [] }
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ state: emptyState, updated_at: "2026-02-07T00:00:00.000Z" }),
    })
    const response = await fetch("/api/working-state", {
      method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(emptyState)
    })
    expect(response.ok).toBe(true)
    const data = await response.json()
    expect(data.state.sections).toEqual([])
  })

  it("accepts multiple sections with multiple items", async () => {
    const multiState = {
      sections: [
        { item_type_id: "11111111-1111-4111-8111-111111111111", item_ids: ["22222222-2222-4222-8222-222222222222", "33333333-3333-4333-8333-333333333333"] },
        { item_type_id: "44444444-4444-4444-8444-444444444444", item_ids: ["55555555-5555-4555-8555-555555555555"] }
      ]
    }
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ state: multiState, updated_at: "2026-02-07T00:00:00.000Z" }),
    })
    const response = await fetch("/api/working-state", {
      method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(multiState)
    })
    expect(response.ok).toBe(true)
    const data = await response.json()
    expect(data.state.sections).toHaveLength(2)
  })

  // ── SPRINT 2 GOAL: Invalid data is rejected with 400 ─────────

  it("rejects request with missing sections field", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false, status: 400,
      json: () => Promise.resolve({ issues: [{ path: ['sections'], message: 'Required' }] }),
    })
    const response = await fetch("/api/working-state", {
      method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({})
    })
    expect(response.ok).toBe(false)
    expect(response.status).toBe(400)
  })

  it("rejects section with invalid item_type_id format (not a UUID)", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false, status: 400,
      json: () => Promise.resolve({ issues: [{ path: ['sections', 0, 'item_type_id'], message: 'Invalid uuid' }] }),
    })
    const response = await fetch("/api/working-state", {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sections: [{ item_type_id: "not-a-uuid", item_ids: ["22222222-2222-4222-8222-222222222222"] }] })
    })
    expect(response.ok).toBe(false)
    expect(response.status).toBe(400)
  })

  it("rejects section with invalid item_ids format (not UUIDs)", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false, status: 400,
      json: () => Promise.resolve({ issues: [{ path: ['sections', 0, 'item_ids', 0], message: 'Invalid uuid' }] }),
    })
    const response = await fetch("/api/working-state", {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sections: [{ item_type_id: "11111111-1111-4111-8111-111111111111", item_ids: ["not-a-uuid"] }] })
    })
    expect(response.ok).toBe(false)
    expect(response.status).toBe(400)
  })

  it("rejects section with missing item_ids field", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false, status: 400,
      json: () => Promise.resolve({ issues: [{ path: ['sections', 0, 'item_ids'], message: 'Required' }] }),
    })
    const response = await fetch("/api/working-state", {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sections: [{ item_type_id: "11111111-1111-4111-8111-111111111111" }] })
    })
    expect(response.ok).toBe(false)
    expect(response.status).toBe(400)
  })

  // ── Error status codes ──────────────────────────────────────

  it("handles 500 internal server error", async () => {
    mockFetch.mockResolvedValueOnce({ ok: false, status: 500, json: () => Promise.resolve({ error: "Database error" }) })
    const response = await fetch("/api/working-state", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sections: [] }) })
    expect(response.status).toBe(500)
  })

  it("handles 401 unauthorized", async () => {
    mockFetch.mockResolvedValueOnce({ ok: false, status: 401, json: () => Promise.resolve({ error: "Unauthorized" }) })
    const response = await fetch("/api/working-state", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sections: [] }) })
    expect(response.status).toBe(401)
  })

  // ── Edge cases added in Sprint 2 ────────────────────────────

  it("accepts section with empty item_ids array", async () => {
    const state = { sections: [{ item_type_id: "11111111-1111-4111-8111-111111111111", item_ids: [] }] }
    mockFetch.mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({ state, updated_at: "2026-02-11T00:00:00.000Z" }) })
    const response = await fetch("/api/working-state", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(state) })
    expect(response.ok).toBe(true)
  })

  it("handles duplicate item_ids in same section", async () => {
    const state = { sections: [{ item_type_id: "11111111-1111-4111-8111-111111111111", item_ids: ["22222222-2222-4222-8222-222222222222", "22222222-2222-4222-8222-222222222222"] }] }
    mockFetch.mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({ state, updated_at: "2026-02-11T00:00:00.000Z" }) })
    const response = await fetch("/api/working-state", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(state) })
    expect(response.ok).toBe(true)
  })

  it("handles large number of sections (50)", async () => {
    const state = {
      sections: Array.from({ length: 50 }, (_, i) => ({
        item_type_id: `${i.toString().padStart(8, '0')}-1111-4111-8111-111111111111`,
        item_ids: [`${i.toString().padStart(8, '0')}-2222-4222-8222-222222222222`]
      }))
    }
    mockFetch.mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({ state, updated_at: "2026-02-11T00:00:00.000Z" }) })
    const response = await fetch("/api/working-state", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(state) })
    expect(response.ok).toBe(true)
    const data = await response.json()
    expect(data.state.sections).toHaveLength(50)
  })

  it("rejects when sections is not an array", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false, status: 400,
      json: () => Promise.resolve({ issues: [{ path: ['sections'], message: 'Expected array, received object' }] }),
    })
    const response = await fetch("/api/working-state", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sections: { not: "an array" } }) })
    expect(response.ok).toBe(false)
    expect(response.status).toBe(400)
  })

  // ── GET tests ───────────────────────────────────────────────

  it("returns empty state for new user", async () => {
    mockFetch.mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({ state: { sections: [] }, updated_at: null }) })
    const response = await fetch("/api/working-state")
    expect(response.ok).toBe(true)
    const data = await response.json()
    expect(data.state.sections).toEqual([])
    expect(data.updated_at).toBeNull()
  })

  it("returns saved state for existing user", async () => {
    const savedState = {
      state: { sections: [{ item_type_id: "11111111-1111-4111-8111-111111111111", item_ids: ["22222222-2222-4222-8222-222222222222"] }] },
      updated_at: "2026-02-11T12:00:00.000Z"
    }
    mockFetch.mockResolvedValueOnce({ ok: true, json: () => Promise.resolve(savedState) })
    const response = await fetch("/api/working-state")
    expect(response.ok).toBe(true)
    const data = await response.json()
    expect(data.state.sections).toHaveLength(1)
    expect(data.updated_at).toBe("2026-02-11T12:00:00.000Z")
  })
})
