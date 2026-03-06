// ─────────────────────────────────────────────────────────────
// FILE: lib/working-state/useWorkingState.ts
// PURPOSE: This is the "brain" of the Resume Builder.
//          It keeps track of:
//            1. Which items the user has checked (selected for their resume)
//            2. Any custom edits the user made to specific items for THIS resume
//               (called "overrides" — like changing a job title just for this version)
//            3. Whether there are unsaved changes ("isDirty")
//          Important: clicking a checkbox does NOT immediately save to the server.
//          The server only gets updated when syncToBackend() is called explicitly
//          (e.g. when the user clicks "Save Resume").
// ─────────────────────────────────────────────────────────────

// "use client" means this code runs in the browser, not on the server.
// It uses browser features like useState and useEffect.
"use client"

// Import React hooks:
// useState: stores values that can change (like whether a checkbox is checked)
// useEffect: runs code at specific moments (like when the page first loads)
// useCallback: remembers a function so React doesn't recreate it on every render
// useRef: stores a value that doesn't cause re-renders when it changes
import { useState, useEffect, useCallback, useRef } from "react"

// Import toast for showing pop-up notification messages (success/error popups)
import toast from "react-hot-toast"

// ── TYPE DEFINITIONS ───────────────────────────────────────────────────────
// TypeScript types describe the "shape" of data — what fields it has and their types.

// SectionState: one group of selected items of the same type.
// Example: { item_type_id: "work-type-id", item_ids: ["job1-id", "job2-id"] }
type SectionState = {
  item_type_id: string  // which category this is (Work Experience, Education, etc.)
  item_ids: string[]    // list of selected item IDs in this category
}

// OverrideData: a custom edit for one specific item in this resume.
// "?" means the field is optional — overrides don't have to change both title and content.
export type OverrideData = {
  title?: string                        // optional custom title for this item
  content?: Record<string, unknown>     // optional custom content fields
}

// WorkingState: the complete state of the user's current resume work session.
// sections: which items are checked
// overrides?: custom edits per item (optional — most items have no override)
type WorkingState = {
  sections: SectionState[]
  overrides?: Record<string, OverrideData>  // key = item ID, value = the custom edit
}

// ── THE HOOK ──────────────────────────────────────────────────────────────
// A "hook" in React is a special function that starts with "use".
// It lets components share reusable logic with state and side effects.
// Any component that calls useWorkingState() gets access to all of this.
export function useWorkingState() {

  // state: the full working state (sections + overrides). Starts empty.
  const [state, setState] = useState<WorkingState>({ sections: [] })

  // loading: true while we're waiting for the server to send back saved data
  const [loading, setLoading] = useState(true)

  // saving: true while we're waiting for the server to confirm it saved our data
  const [saving, setSaving] = useState(false)

  // updatedAt: when the state was last saved to the server (a timestamp string)
  const [updatedAt, setUpdatedAt] = useState<string | null>(null)

  // isDirty: true if the user has made changes that haven't been saved to the server yet.
  // Like when a Word document shows a dot indicating unsaved changes.
  const [isDirty, setIsDirty] = useState(false)

  // stateRef: a "ref" copy of state.
  // The problem: when syncToBackend runs asynchronously, it might read an old version
  // of "state" due to how JavaScript closures work. stateRef always holds the
  // LATEST version, even inside async functions. We update it whenever state changes.
  const stateRef = useRef<WorkingState>({ sections: [] })

  // ── FETCH INITIAL STATE ON PAGE LOAD ─────────────────────────────────────
  // useEffect with [] runs ONCE when the component first mounts (like page load).
  useEffect(() => {
    async function fetchState() {
      try {
        // Ask the server: "what did this user last save?"
        const res = await fetch("/api/working-state")
        if (res.ok) {
          const data = await res.json()
          // data.state might be undefined for new users — default to empty sections
          const loaded = data.state || { sections: [] }
          // Save the loaded state into React state AND the ref
          setState(loaded)
          stateRef.current = loaded
          setUpdatedAt(data.updated_at || null)
        }
      } catch (error) {
        // If the network fails, show an error toast
        console.error("Failed to fetch working state:", error)
        toast.error("Failed to load your working state")
      } finally {
        // Whether it succeeded or failed, we're done loading
        setLoading(false)
      }
    }
    fetchState()
  }, []) // [] means "run once on mount, never again"

  // ── isSelected ────────────────────────────────────────────────────────────
  // Check if a specific item is currently checked/selected.
  // Uses stateRef (not state) so it always reads the very latest version.
  // useCallback means this function is only recreated if its dependencies change.
  // [] means no dependencies — it never needs to be recreated.
  const isSelected = useCallback((itemId: string): boolean => {
    // .some() returns true if at least one section contains the itemId
    return stateRef.current.sections.some(section =>
      section.item_ids.includes(itemId)
    )
  }, [])

  // ── syncToBackend ─────────────────────────────────────────────────────────
  // Send the current state to the server to save it permanently.
  // Called EXPLICITLY when the user wants to save (not automatically on every click).
  // Can optionally be passed a specific newState to save (used by saveOverride).
  const syncToBackend = useCallback(async (newState?: WorkingState) => {
    // Use the provided newState, or fall back to whatever is currently in the ref
    const toSave = newState ?? stateRef.current
    setSaving(true)
    try {
      // Send a PUT request with the full state as JSON
      const res = await fetch("/api/working-state", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(toSave),
      })
      if (!res.ok) {
        // Server rejected the save — show error
        console.error("Failed to save working state")
        toast.error("Failed to save your working state")
      } else {
        // Server confirmed save — update the timestamp and clear dirty flag
        const data = await res.json()
        setUpdatedAt(data.updated_at || null)
        setIsDirty(false)
      }
    } catch (error) {
      // Network failure
      console.error("Error saving working state:", error)
      toast.error("Failed to save your working state")
    } finally {
      setSaving(false)
    }
  }, [])

  // ── toggleItem ────────────────────────────────────────────────────────────
  // Check or uncheck an item. Updates LOCAL state only — does NOT call the server.
  // This is fast (instant UI update). The server only gets updated on syncToBackend().
  const toggleItem = useCallback((itemId: string, itemTypeId: string) => {
    // setState with a function receives "prev" (the previous state value)
    // This is the safe way to update state based on its previous value
    setState(prev => {
      // Create a shallow copy of state so we don't mutate the original
      const newState = { ...prev, sections: [...prev.sections] }

      // Try to find an existing section for this item type
      let section = newState.sections.find(s => s.item_type_id === itemTypeId)

      if (!section) {
        // No section for this type yet — create a new one
        section = { item_type_id: itemTypeId, item_ids: [] }
        newState.sections.push(section)
      } else {
        // Section exists — make a copy of it so we don't mutate the original
        const sectionIndex = newState.sections.indexOf(section)
        section = { ...section, item_ids: [...section.item_ids] }
        newState.sections[sectionIndex] = section
      }

      // Check if this item is already selected
      const index = section.item_ids.indexOf(itemId)
      if (index > -1) {
        // Item IS selected → remove it (uncheck)
        section.item_ids.splice(index, 1)
        // If this section is now empty, remove the whole section
        newState.sections = newState.sections.filter(s => s.item_ids.length > 0)
      } else {
        // Item is NOT selected → add it (check)
        section.item_ids.push(itemId)
      }

      // Update the ref immediately so syncToBackend reads the latest value
      stateRef.current = newState
      // Mark that there are unsaved changes
      setIsDirty(true)
      return newState
    })
  }, [])

  // ── updateStateLocally ────────────────────────────────────────────────────
  // Replace the entire state locally (used when drag-reordering items).
  // Does NOT save to server — just updates local state and marks dirty.
  const updateStateLocally = useCallback((newState: WorkingState) => {
    setState(newState)
    stateRef.current = newState
    setIsDirty(true)
  }, [])

  // ── getOverride ───────────────────────────────────────────────────────────
  // Look up whether a specific item has a custom edit (override) for this resume.
  // Returns undefined if there is no override for that item.
  const getOverride = useCallback((itemId: string): OverrideData | undefined => {
    // state.overrides is an object like { "item-id": { title: "Custom Title" } }
    // The ?. is "optional chaining" — safely accesses the property even if overrides is undefined
    return state.overrides?.[itemId]
  }, [state]) // Re-creates when state changes (because overrides live inside state)

  // ── saveOverride ──────────────────────────────────────────────────────────
  // Save a custom edit (override) for one item AND immediately persist to server.
  // Example: user edits their job title just for this specific resume version.
  const saveOverride = useCallback(async (itemId: string, override: OverrideData) => {
    // Build a new state that adds/replaces the override for this item
    const newState: WorkingState = {
      ...stateRef.current,         // keep everything else the same
      overrides: {
        ...(stateRef.current.overrides || {}),  // keep existing overrides
        [itemId]: override,         // add/replace override for this specific item
      },
    }
    setState(newState)
    stateRef.current = newState
    // Overrides save immediately — no waiting for user to click Save Resume
    await syncToBackend(newState)
  }, [syncToBackend])

  // ── clearOverride ─────────────────────────────────────────────────────────
  // Remove a custom edit for an item (go back to the original canon version).
  // Also immediately persists to server.
  const clearOverride = useCallback(async (itemId: string) => {
    // Copy the overrides object and delete the specific item's override
    const newOverrides = { ...(stateRef.current.overrides || {}) }
    delete newOverrides[itemId]

    // Build new state — if no overrides remain, remove the overrides field entirely
    const newState: WorkingState = {
      ...stateRef.current,
      overrides: Object.keys(newOverrides).length > 0 ? newOverrides : undefined,
    }
    setState(newState)
    stateRef.current = newState
    await syncToBackend(newState)
  }, [syncToBackend])

  // ── RETURN VALUE ──────────────────────────────────────────────────────────
  // Everything the hook returns becomes available to any component that calls useWorkingState()
  return {
    state,            // the full current state (sections + overrides)
    loading,          // true while fetching initial state from server
    saving,           // true while saving to server
    isDirty,          // true if there are unsaved local changes
    isSelected,       // function: check if an item is checked
    toggleItem,       // function: check/uncheck an item (local only)
    updateStateLocally, // function: replace full state locally (for drag reorder)
    syncToBackend,    // function: save current state to server (call on Save button)
    updatedAt,        // string: when the state was last saved
    getOverride,      // function: get custom edit for an item
    saveOverride,     // function: save a custom edit (saves to server immediately)
    clearOverride,    // function: remove a custom edit (saves to server immediately)
  }
}
