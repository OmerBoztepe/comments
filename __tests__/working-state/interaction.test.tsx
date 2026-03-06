// ─────────────────────────────────────────────────────────────
// FILE: __tests__/working-state/interaction.test.tsx
// SPRINT 2 — Checkbox Selection Feature (Testing)
//
// GOAL: Verify the actual checkbox behavior end-to-end:
//   - Checking a box updates local state immediately
//   - Checking a box does NOT fire a PUT to the server
//   - Only clicking "Sync" (Save Resume equivalent) fires the PUT
//   - Unchecking works correctly
//   - Multiple items can be independently checked
//
// These are integration tests — they render a real component that
// uses the real useWorkingState hook, just with fetch() mocked.
// ─────────────────────────────────────────────────────────────

import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { useWorkingState } from "@/lib/working-state/useWorkingState"
import { act } from "react"

const mockFetch = jest.fn()
global.fetch = mockFetch as unknown as typeof fetch

// A minimal test component that uses the real useWorkingState hook.
// It renders two checkboxes and a Sync button — enough to test all the behavior.
function TestComponent() {
  const { isSelected, toggleItem, syncToBackend, loading } = useWorkingState()

  if (loading) return <div>Loading...</div>

  return (
    <div>
      <input
        type="checkbox"
        data-testid="checkbox-item-1"
        checked={isSelected("item-1")}
        onChange={() => toggleItem("item-1", "type-1")}
      />
      <input
        type="checkbox"
        data-testid="checkbox-item-2"
        checked={isSelected("item-2")}
        onChange={() => toggleItem("item-2", "type-1")}
      />
      <button onClick={() => syncToBackend()} data-testid="sync-btn">
        Sync
      </button>
    </div>
  )
}

describe("Select/Deselect Integration Flow", () => {
  beforeEach(() => {
    jest.clearAllMocks()
    jest.spyOn(console, "log").mockImplementation(() => {})
    jest.spyOn(console, "error").mockImplementation(() => {})
  })

  // ── SPRINT 2 GOAL: Saved state loads on mount ────────────────
  it("loads initial state from API on mount", async () => {
    // Mock the GET that runs on page load — item-1 was previously saved as checked
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({
        state: { sections: [{ item_type_id: "type-1", item_ids: ["item-1"] }] },
        updated_at: "2026-02-07T00:00:00.000Z",
      }),
    })

    render(<TestComponent />)
    await waitFor(() => { expect(screen.queryByText("Loading...")).not.toBeInTheDocument() })

    // item-1 should be checked, item-2 should not
    expect((screen.getByTestId("checkbox-item-1") as HTMLInputElement).checked).toBe(true)
    expect((screen.getByTestId("checkbox-item-2") as HTMLInputElement).checked).toBe(false)
  })

  // ── SPRINT 2 GOAL: Checking a box updates state but NOT the server ──
  it("toggles checkbox local state when clicked — no PUT fired", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ state: { sections: [] }, updated_at: "2026-02-07T00:00:00.000Z" }),
    })

    render(<TestComponent />)
    await waitFor(() => { expect(screen.queryByText("Loading...")).not.toBeInTheDocument() })

    const checkbox1 = screen.getByTestId("checkbox-item-1") as HTMLInputElement
    expect(checkbox1.checked).toBe(false)

    await act(async () => { await userEvent.click(checkbox1) })

    // ✅ Local state updated immediately
    await waitFor(() => { expect(checkbox1.checked).toBe(true) })

    // ✅ No PUT was made — toggleItem is local-only
    const putCalls = mockFetch.mock.calls.filter((c) => c[1]?.method === "PUT")
    expect(putCalls).toHaveLength(0)
  })

  // ── SPRINT 2 GOAL: Unchecking works ─────────────────────────
  it("unchecks checkbox when clicked again — no PUT fired", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({
        state: { sections: [{ item_type_id: "type-1", item_ids: ["item-1"] }] },
        updated_at: "2026-02-07T00:00:00.000Z",
      }),
    })

    render(<TestComponent />)
    await waitFor(() => { expect(screen.queryByText("Loading...")).not.toBeInTheDocument() })

    const checkbox1 = screen.getByTestId("checkbox-item-1") as HTMLInputElement
    expect(checkbox1.checked).toBe(true)  // starts checked

    await act(async () => { await userEvent.click(checkbox1) })
    await waitFor(() => { expect(checkbox1.checked).toBe(false) })  // now unchecked

    // Still no PUT
    expect(mockFetch.mock.calls.filter((c) => c[1]?.method === "PUT")).toHaveLength(0)
  })

  // ── SPRINT 2 GOAL: Multiple items track independently ────────
  it("handles multiple checkboxes independently in local state", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ state: { sections: [] }, updated_at: "2026-02-07T00:00:00.000Z" }),
    })

    render(<TestComponent />)
    await waitFor(() => { expect(screen.queryByText("Loading...")).not.toBeInTheDocument() })

    const checkbox1 = screen.getByTestId("checkbox-item-1") as HTMLInputElement
    const checkbox2 = screen.getByTestId("checkbox-item-2") as HTMLInputElement

    await act(async () => { await userEvent.click(checkbox1) })
    await waitFor(() => { expect(checkbox1.checked).toBe(true); expect(checkbox2.checked).toBe(false) })

    await act(async () => { await userEvent.click(checkbox2) })
    await waitFor(() => { expect(checkbox1.checked).toBe(true); expect(checkbox2.checked).toBe(true) })
  })

  // ── SPRINT 2 GOAL: Sync sends the accumulated local state ────
  it("syncToBackend sends PUT with current local state", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ state: { sections: [] }, updated_at: "2026-02-07T00:00:00.000Z" }),
    })

    render(<TestComponent />)
    await waitFor(() => { expect(screen.queryByText("Loading...")).not.toBeInTheDocument() })

    // Check item-1 locally
    await act(async () => { await userEvent.click(screen.getByTestId("checkbox-item-1")) })
    await waitFor(() => { expect((screen.getByTestId("checkbox-item-1") as HTMLInputElement).checked).toBe(true) })

    // Still no PUT
    expect(mockFetch.mock.calls.filter((c) => c[1]?.method === "PUT")).toHaveLength(0)

    // Now explicitly sync
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ updated_at: "2026-02-07T00:01:00.000Z" }),
    })

    await act(async () => { await userEvent.click(screen.getByTestId("sync-btn")) })

    await waitFor(() => {
      const putCall = mockFetch.mock.calls.find((c) => c[1]?.method === "PUT")
      expect(putCall).toBeDefined()
      expect(putCall![0]).toBe("/api/working-state")
      const body = JSON.parse(putCall![1].body)
      expect(body.sections).toHaveLength(1)
      expect(body.sections[0].item_ids).toContain("item-1")
    })
  })

  // ── SPRINT 2 GOAL: Syncing after unchecking sends empty sections ─
  it("syncToBackend sends empty sections after all items unchecked", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({
        state: { sections: [{ item_type_id: "type-1", item_ids: ["item-1"] }] },
        updated_at: "2026-02-07T00:00:00.000Z",
      }),
    })

    render(<TestComponent />)
    await waitFor(() => { expect(screen.queryByText("Loading...")).not.toBeInTheDocument() })

    const checkbox1 = screen.getByTestId("checkbox-item-1") as HTMLInputElement
    expect(checkbox1.checked).toBe(true)

    await act(async () => { await userEvent.click(checkbox1) })
    await waitFor(() => { expect(checkbox1.checked).toBe(false) })

    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ updated_at: "2026-02-07T00:01:00.000Z" }),
    })

    await act(async () => { await userEvent.click(screen.getByTestId("sync-btn")) })

    await waitFor(() => {
      const putCall = mockFetch.mock.calls.find((c) => c[1]?.method === "PUT")
      const body = JSON.parse(putCall![1].body)
      expect(body.sections).toHaveLength(0)
    })
  })
})
