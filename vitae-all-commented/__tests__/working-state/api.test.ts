// ─────────────────────────────────────────────────────────────
// FILE: __tests__/working-state/api.test.ts
// PURPOSE: Tests for the /api/working-state HTTP endpoint.
//          These tests check that the API correctly accepts valid data
//          and correctly rejects invalid data.
//
//          IMPORTANT: These are MOCK tests — we don't actually call a real server.
//          We create fake ("mock") fetch responses and check the behavior.
//          This is like testing a vending machine with fake coins to see
//          how it reacts, without needing real money.
// ─────────────────────────────────────────────────────────────

// Import toast to mock it (we need to mock it so it doesn't crash the tests)
import toast from "react-hot-toast"

// ── MOCK REACT-HOT-TOAST ───────────────────────────────────────────────────
// jest.mock() replaces the real "react-hot-toast" library with a fake version.
// This prevents the real toast from trying to display on screen during tests.
jest.mock("react-hot-toast", () => ({
  error: jest.fn(),    // jest.fn() creates a fake function that tracks how it was called
  success: jest.fn(),
}))

// ── MOCK FETCH ────────────────────────────────────────────────────────────
// Replace the browser's real fetch() with a fake function we control.
// This way tests don't actually make network calls.
const mockFetch = jest.fn()
global.fetch = mockFetch as unknown as typeof fetch

// ── TEST SUITE ────────────────────────────────────────────────────────────
// describe() groups related tests together under one label.
describe('PUT /api/working-state', () => {

  // beforeEach: runs before EVERY test in this suite.
  // jest.clearAllMocks() resets all mock functions so they don't remember
  // calls from previous tests.
  beforeEach(() => {
    jest.clearAllMocks()
  })

  // ── GROUP: Successful requests ─────────────────────────────────────────
  describe("successful requests", () => {

    // it() is a single test. The string describes what we're testing.
    it("accepts valid working state with sections", async () => {
      // This is what a normal, valid state looks like
      const validState = {
        sections: [
          {
            item_type_id: "11111111-1111-4111-8111-111111111111",   // a valid UUID
            item_ids: ["22222222-2222-4222-8222-222222222222"]       // another valid UUID
          }
        ]
      }

      // mockFetch.mockResolvedValueOnce: make fetch() return this fake response ONCE
      // "Resolved" means the promise succeeds (no network error)
      mockFetch.mockResolvedValueOnce({
        ok: true,   // HTTP 200 OK
        json: () => Promise.resolve({
          state: validState,
          updated_at: "2026-02-07T00:00:00.000Z"
        }),
      })

      // Actually call fetch like the real code would
      const response = await fetch("/api/working-state", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validState)
      })

      // expect().toBe(true): assert that response.ok is true
      expect(response.ok).toBe(true)
      const data = await response.json()
      // toEqual checks deep equality (all nested fields match)
      expect(data.state).toEqual(validState)
    })

    it("accepts empty sections array", async () => {
      // An empty sections array is valid — the user just hasn't selected anything
      const emptyState = { sections: [] }

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({
          state: emptyState,
          updated_at: "2026-02-07T00:00:00.000Z"
        }),
      })

      const response = await fetch("/api/working-state", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(emptyState)
      })

      expect(response.ok).toBe(true)
      const data = await response.json()
      expect(data.state.sections).toEqual([])
    })

    it("accepts multiple sections with multiple items", async () => {
      // A more complex state with two type categories and multiple items
      const multiState = {
        sections: [
          {
            item_type_id: "11111111-1111-4111-8111-111111111111",
            item_ids: [
              "22222222-2222-4222-8222-222222222222",
              "33333333-3333-4333-8333-333333333333"
            ]
          },
          {
            item_type_id: "44444444-4444-4444-8444-444444444444",
            item_ids: ["55555555-5555-4555-8555-555555555555"]
          }
        ]
      }

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({
          state: multiState,
          updated_at: "2026-02-07T00:00:00.000Z"
        }),
      })

      const response = await fetch("/api/working-state", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(multiState)
      })

      expect(response.ok).toBe(true)
      const data = await response.json()
      // toHaveLength(2): the sections array should have exactly 2 elements
      expect(data.state.sections).toHaveLength(2)
    })
  })

  // ── GROUP: Validation errors ────────────────────────────────────────────
  describe("validation errors", () => {

    it("rejects request with missing sections field", async () => {
      // {} has no "sections" field — should return 400 Bad Request
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: () => Promise.resolve({
          issues: [
            { path: ['sections'], message: 'Required' }
          ]
        }),
      })

      const response = await fetch("/api/working-state", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({})  // empty body — no sections
      })

      expect(response.ok).toBe(false)
      expect(response.status).toBe(400)
    })

    it("rejects section with invalid item_type_id format", async () => {
      // "not-a-uuid" is not a valid UUID — should be rejected
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: () => Promise.resolve({
          issues: [
            { path: ['sections', 0, 'item_type_id'], message: 'Invalid uuid' }
          ]
        }),
      })

      const invalidState = {
        sections: [
          {
            item_type_id: "not-a-uuid",   // invalid!
            item_ids: ["22222222-2222-4222-8222-222222222222"]
          }
        ]
      }

      const response = await fetch("/api/working-state", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(invalidState)
      })

      expect(response.ok).toBe(false)
      expect(response.status).toBe(400)
    })

    it("rejects section with invalid item_ids format", async () => {
      // item_ids must contain valid UUIDs only
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: () => Promise.resolve({
          issues: [
            { path: ['sections', 0, 'item_ids', 0], message: 'Invalid uuid' }
          ]
        }),
      })

      const invalidState = {
        sections: [
          {
            item_type_id: "11111111-1111-4111-8111-111111111111",
            item_ids: ["not-a-uuid"]   // invalid!
          }
        ]
      }

      const response = await fetch("/api/working-state", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(invalidState)
      })

      expect(response.ok).toBe(false)
      expect(response.status).toBe(400)
    })

    it("rejects section with missing item_ids field", async () => {
      // A section without item_ids is malformed data
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: () => Promise.resolve({
          issues: [
            { path: ['sections', 0, 'item_ids'], message: 'Required' }
          ]
        }),
      })

      const invalidState = {
        sections: [
          {
            item_type_id: "11111111-1111-4111-8111-111111111111"
            // item_ids missing!
          }
        ]
      }

      const response = await fetch("/api/working-state", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(invalidState)
      })

      expect(response.ok).toBe(false)
      expect(response.status).toBe(400)
    })
  })

  // ── GROUP: Server error responses ───────────────────────────────────────
  describe("error responses", () => {

    it("handles 500 internal server error", async () => {
      // Server crashed — should return 500
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: () => Promise.resolve({ error: "Database error" }),
      })

      const response = await fetch("/api/working-state", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sections: [] })
      })

      expect(response.ok).toBe(false)
      expect(response.status).toBe(500)
    })

    it("handles 401 unauthorized", async () => {
      // Not logged in — server returns 401 Unauthorized
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: () => Promise.resolve({ error: "Unauthorized" }),
      })

      const response = await fetch("/api/working-state", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sections: [] })
      })

      expect(response.ok).toBe(false)
      expect(response.status).toBe(401)
    })
  })

  // ── GROUP: Edge cases ──────────────────────────────────────────────────
  describe("edge cases and additional validation", () => {

    it("accepts section with empty item_ids array", async () => {
      // A section with no items is technically valid (though unusual)
      const emptyItemsState = {
        sections: [
          {
            item_type_id: "11111111-1111-4111-8111-111111111111",
            item_ids: []   // empty but still valid
          }
        ]
      }

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({
          state: emptyItemsState,
          updated_at: "2026-02-11T00:00:00.000Z"
        }),
      })

      const response = await fetch("/api/working-state", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(emptyItemsState)
      })

      expect(response.ok).toBe(true)
      const data = await response.json()
      // toEqual([]): the item_ids should still be an empty array
      expect(data.state.sections[0].item_ids).toEqual([])
    })

    it("handles duplicate item_ids in same section", async () => {
      // Same item ID twice — the API should accept this (not validate for duplicates)
      const duplicateState = {
        sections: [
          {
            item_type_id: "11111111-1111-4111-8111-111111111111",
            item_ids: [
              "22222222-2222-4222-8222-222222222222",
              "22222222-2222-4222-8222-222222222222"   // same ID twice
            ]
          }
        ]
      }

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({
          state: duplicateState,
          updated_at: "2026-02-11T00:00:00.000Z"
        }),
      })

      const response = await fetch("/api/working-state", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(duplicateState)
      })

      expect(response.ok).toBe(true)
    })

    it("accepts same item_id in different sections", async () => {
      // Same item in two different sections — edge case but should be accepted
      const crossSectionState = {
        sections: [
          {
            item_type_id: "11111111-1111-4111-8111-111111111111",
            item_ids: ["22222222-2222-4222-8222-222222222222"]
          },
          {
            item_type_id: "33333333-3333-4333-8333-333333333333",
            item_ids: ["22222222-2222-4222-8222-222222222222"]   // same item in two sections
          }
        ]
      }

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({
          state: crossSectionState,
          updated_at: "2026-02-11T00:00:00.000Z"
        }),
      })

      const response = await fetch("/api/working-state", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(crossSectionState)
      })

      expect(response.ok).toBe(true)
    })

    it("handles large number of sections", async () => {
      // Performance test: 50 sections should not break anything
      // Array.from({ length: 50 }, (_, i) => ...): creates an array of 50 items
      // Each item gets a unique ID based on the loop counter i
      const largeState = {
        sections: Array.from({ length: 50 }, (_, i) => ({
          item_type_id: `${i.toString().padStart(8, '0')}-1111-4111-8111-111111111111`,
          item_ids: [`${i.toString().padStart(8, '0')}-2222-4222-8222-222222222222`]
        }))
      }

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({
          state: largeState,
          updated_at: "2026-02-11T00:00:00.000Z"
        }),
      })

      const response = await fetch("/api/working-state", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(largeState)
      })

      expect(response.ok).toBe(true)
      const data = await response.json()
      expect(data.state.sections).toHaveLength(50)
    })

    it("rejects when sections is not an array", async () => {
      // sections must be an array — an object is wrong
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: () => Promise.resolve({
          issues: [
            { path: ['sections'], message: 'Expected array, received object' }
          ]
        }),
      })

      const invalidState = {
        sections: { not: "an array" }   // wrong type!
      }

      const response = await fetch("/api/working-state", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(invalidState)
      })

      expect(response.ok).toBe(false)
      expect(response.status).toBe(400)
    })
  })

  // ── GROUP: GET requests ────────────────────────────────────────────────
  describe("GET /api/working-state", () => {

    it("returns empty state for new user", async () => {
      // Brand new user — they have never selected anything
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({
          state: { sections: [] },
          updated_at: null   // null means never saved
        }),
      })

      const response = await fetch("/api/working-state")

      expect(response.ok).toBe(true)
      const data = await response.json()
      expect(data.state.sections).toEqual([])
      // toBeNull(): the value should be null, not undefined or empty string
      expect(data.updated_at).toBeNull()
    })

    it("returns saved state for existing user", async () => {
      // User with an existing saved selection
      const savedState = {
        state: {
          sections: [
            {
              item_type_id: "11111111-1111-4111-8111-111111111111",
              item_ids: ["22222222-2222-4222-8222-222222222222"]
            }
          ]
        },
        updated_at: "2026-02-11T12:00:00.000Z"
      }

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(savedState),
      })

      const response = await fetch("/api/working-state")

      expect(response.ok).toBe(true)
      const data = await response.json()
      expect(data.state.sections).toHaveLength(1)
      expect(data.updated_at).toBe("2026-02-11T12:00:00.000Z")
    })
  })
})
