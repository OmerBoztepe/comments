// ─────────────────────────────────────────────────────────────
// FILE: __tests__/working-state/interaction.test.tsx
// PURPOSE: Integration tests for the checkbox select/deselect flow.
//          Tests the useWorkingState hook by rendering a real React component
//          that uses it, then simulating real user clicks.
//
//          KEY THING THESE TESTS VERIFY:
//          Since we refactored the hook, clicking a checkbox does NOT immediately
//          save to the server. It only updates local state.
//          The PUT to /api/working-state ONLY happens when syncToBackend() is
//          called explicitly (e.g. when user clicks "Save Resume").
//          These tests verify BOTH local behavior AND the explicit sync path.
// ─────────────────────────────────────────────────────────────

// render: render a React component in the test environment
// screen: query what's currently on screen (getByTestId, queryByText, etc.)
// waitFor: wait for async changes in the UI
import { render, screen, waitFor } from "@testing-library/react"

// userEvent: simulates realistic user interactions (like a real click)
// More realistic than fireEvent — handles focus, keyboard events, etc.
import userEvent from "@testing-library/user-event"

// The hook we're testing
import { useWorkingState } from "@/lib/working-state/useWorkingState"

// act: wraps state updates so React processes them before we check the result
import { act } from "react"

// ── MOCK FETCH ─────────────────────────────────────────────────────────────
const mockFetch = jest.fn()
global.fetch = mockFetch as unknown as typeof fetch

// ── TEST COMPONENT ─────────────────────────────────────────────────────────
// This is a minimal React component that uses the hook.
// We render THIS component in our tests (not the real resume builder).
// It exposes two checkboxes and a Sync button so we can simulate user actions.
function TestComponent() {
  const { isSelected, toggleItem, syncToBackend, loading } = useWorkingState()

  // Show loading indicator while hook is fetching initial state
  if (loading) return <div>Loading...</div>

  return (
    <div>
      {/* Checkbox for item-1 */}
      <input
        type="checkbox"
        data-testid="checkbox-item-1"      // data-testid: used in tests to find this element
        checked={isSelected("item-1")}      // controlled: React owns the value
        onChange={() => toggleItem("item-1", "type-1")}  // toggle when clicked
      />
      {/* Checkbox for item-2 */}
      <input
        type="checkbox"
        data-testid="checkbox-item-2"
        checked={isSelected("item-2")}
        onChange={() => toggleItem("item-2", "type-1")}
      />
      {/* Sync button: explicitly saves to backend */}
      <button onClick={() => syncToBackend()} data-testid="sync-btn">
        Sync
      </button>
    </div>
  )
}

// ── TEST SUITE ─────────────────────────────────────────────────────────────
describe("Select/Deselect Integration Flow", () => {

  // Before each test: clear mock call history and suppress console output
  beforeEach(() => {
    jest.clearAllMocks()
    // mockImplementation(() => {}) makes the console methods do nothing
    // (prevents test output from being cluttered with expected log messages)
    jest.spyOn(console, "log").mockImplementation(() => {})
    jest.spyOn(console, "error").mockImplementation(() => {})
  })

  // ── TEST 1: Loading initial state ─────────────────────────────────────
  it("loads initial state from API on mount", async () => {
    // Fake server response: item-1 is already selected, item-2 is not
    const initialState = {
      state: {
        sections: [{ item_type_id: "type-1", item_ids: ["item-1"] }],
      },
      updated_at: "2026-02-07T00:00:00.000Z",
    }

    // Tell mockFetch what to return when called
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve(initialState),
    })

    // Render the test component
    render(<TestComponent />)

    // Wait until the "Loading..." text disappears (loading finished)
    // queryByText returns null if not found (unlike getByText which throws)
    await waitFor(() => {
      expect(screen.queryByText("Loading...")).not.toBeInTheDocument()
    })

    // Verify that fetch was called with the correct URL
    expect(mockFetch).toHaveBeenCalledWith("/api/working-state")

    // Find the checkboxes by their test ID
    const checkbox1 = screen.getByTestId("checkbox-item-1") as HTMLInputElement
    const checkbox2 = screen.getByTestId("checkbox-item-2") as HTMLInputElement

    // item-1 was in the initial state → should be checked
    expect(checkbox1.checked).toBe(true)
    // item-2 was NOT in the initial state → should be unchecked
    expect(checkbox2.checked).toBe(false)
  })

  // ── TEST 2: Toggle is LOCAL ONLY (no PUT fired) ────────────────────────
  it("toggles checkbox local state when clicked — no PUT fired", async () => {
    // Start with empty state (no items selected)
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ state: { sections: [] }, updated_at: "2026-02-07T00:00:00.000Z" }),
    })

    render(<TestComponent />)

    // Wait for loading to finish
    await waitFor(() => {
      expect(screen.queryByText("Loading...")).not.toBeInTheDocument()
    })

    const checkbox1 = screen.getByTestId("checkbox-item-1") as HTMLInputElement
    // Initially unchecked
    expect(checkbox1.checked).toBe(false)

    // Simulate a real user click on the checkbox
    // act() ensures React processes all state updates before we check
    await act(async () => {
      await userEvent.click(checkbox1)
    })

    // Checkbox should now be checked (local state updated immediately)
    await waitFor(() => {
      expect(checkbox1.checked).toBe(true)
    })

    // CRITICAL CHECK: no PUT should have been made to the server
    // .filter() finds all fetch calls where the method was PUT
    const putCalls = mockFetch.mock.calls.filter((c) => c[1]?.method === "PUT")
    expect(putCalls).toHaveLength(0)   // toHaveLength(0) = no PUT calls happened
  })

  // ── TEST 3: Unchecking is also LOCAL ONLY ─────────────────────────────
  it("unchecks checkbox in local state when clicked again — no PUT fired", async () => {
    // Start with item-1 already selected
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () =>
        Promise.resolve({
          state: { sections: [{ item_type_id: "type-1", item_ids: ["item-1"] }] },
          updated_at: "2026-02-07T00:00:00.000Z",
        }),
    })

    render(<TestComponent />)

    await waitFor(() => {
      expect(screen.queryByText("Loading...")).not.toBeInTheDocument()
    })

    const checkbox1 = screen.getByTestId("checkbox-item-1") as HTMLInputElement
    // Starts checked
    expect(checkbox1.checked).toBe(true)

    // Click to uncheck
    await act(async () => {
      await userEvent.click(checkbox1)
    })

    // Should now be unchecked
    await waitFor(() => {
      expect(checkbox1.checked).toBe(false)
    })

    // Still no PUT to server
    const putCalls = mockFetch.mock.calls.filter((c) => c[1]?.method === "PUT")
    expect(putCalls).toHaveLength(0)
  })

  // ── TEST 4: Multiple checkboxes work independently ─────────────────────
  it("handles multiple checkboxes independently in local state", async () => {
    // Both start unchecked
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ state: { sections: [] }, updated_at: "2026-02-07T00:00:00.000Z" }),
    })

    render(<TestComponent />)

    await waitFor(() => {
      expect(screen.queryByText("Loading...")).not.toBeInTheDocument()
    })

    const checkbox1 = screen.getByTestId("checkbox-item-1") as HTMLInputElement
    const checkbox2 = screen.getByTestId("checkbox-item-2") as HTMLInputElement

    // Both start unchecked
    expect(checkbox1.checked).toBe(false)
    expect(checkbox2.checked).toBe(false)

    // Check item-1
    await act(async () => {
      await userEvent.click(checkbox1)
    })

    // item-1 checked, item-2 still unchecked
    await waitFor(() => {
      expect(checkbox1.checked).toBe(true)
      expect(checkbox2.checked).toBe(false)
    })

    // Check item-2 as well
    await act(async () => {
      await userEvent.click(checkbox2)
    })

    // Both should now be checked
    await waitFor(() => {
      expect(checkbox1.checked).toBe(true)
      expect(checkbox2.checked).toBe(true)
    })
  })

  // ── TEST 5: syncToBackend sends the current local state ────────────────
  it("syncToBackend sends PUT with current local state", async () => {
    // Start empty
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ state: { sections: [] }, updated_at: "2026-02-07T00:00:00.000Z" }),
    })

    render(<TestComponent />)

    await waitFor(() => {
      expect(screen.queryByText("Loading...")).not.toBeInTheDocument()
    })

    const checkbox1 = screen.getByTestId("checkbox-item-1") as HTMLInputElement

    // Check item-1 locally
    await act(async () => {
      await userEvent.click(checkbox1)
    })

    await waitFor(() => {
      expect(checkbox1.checked).toBe(true)
    })

    // Verify no PUT happened yet (local change only)
    expect(mockFetch.mock.calls.filter((c) => c[1]?.method === "PUT")).toHaveLength(0)

    // Now set up the mock response for the upcoming PUT
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ updated_at: "2026-02-07T00:01:00.000Z" }),
    })

    // Click the Sync button to explicitly save
    await act(async () => {
      await userEvent.click(screen.getByTestId("sync-btn"))
    })

    // Verify the PUT happened and sent the correct data
    await waitFor(() => {
      // .find() searches the calls array for a PUT call
      const putCall = mockFetch.mock.calls.find((c) => c[1]?.method === "PUT")
      // toBeDefined(): the value should exist (not undefined)
      expect(putCall).toBeDefined()
      expect(putCall![0]).toBe("/api/working-state")  // correct URL
      // JSON.parse: the body was sent as a string, parse it back to an object
      const body = JSON.parse(putCall![1].body)
      expect(body.sections).toHaveLength(1)
      // toContain: the array should include "item-1"
      expect(body.sections[0].item_ids).toContain("item-1")
    })
  })

  // ── TEST 6: Sync after unchecking sends empty sections ─────────────────
  it("syncToBackend sends empty sections after all items unchecked", async () => {
    // Start with item-1 selected
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () =>
        Promise.resolve({
          state: { sections: [{ item_type_id: "type-1", item_ids: ["item-1"] }] },
          updated_at: "2026-02-07T00:00:00.000Z",
        }),
    })

    render(<TestComponent />)

    await waitFor(() => {
      expect(screen.queryByText("Loading...")).not.toBeInTheDocument()
    })

    const checkbox1 = screen.getByTestId("checkbox-item-1") as HTMLInputElement
    expect(checkbox1.checked).toBe(true)

    // Uncheck item-1
    await act(async () => {
      await userEvent.click(checkbox1)
    })

    await waitFor(() => {
      expect(checkbox1.checked).toBe(false)
    })

    // Sync to backend — should send empty sections
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ updated_at: "2026-02-07T00:01:00.000Z" }),
    })

    await act(async () => {
      await userEvent.click(screen.getByTestId("sync-btn"))
    })

    await waitFor(() => {
      const putCall = mockFetch.mock.calls.find((c) => c[1]?.method === "PUT")
      expect(putCall).toBeDefined()
      const body = JSON.parse(putCall![1].body)
      // sections should be empty because we unchecked everything
      expect(body.sections).toHaveLength(0)
    })
  })
})
