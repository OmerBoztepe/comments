// ─────────────────────────────────────────────────────────────
// FILE: lib/working-state/useWorkingState.ts
// SPRINT 2 — Checkbox Selection Feature
//
// GOAL: Track which items the user has checked for their resume,
// persist that selection to the server only when they explicitly save,
// and provide a way for components to check/toggle individual items.
//
// HOW: This is a React "hook" — a function that manages several
// whiteboards (state variables) for the Resume Builder page.
// Think of each useState as a named whiteboard with a value
// and a marker to change that value.
// ─────────────────────────────────────────────────────────────

"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import toast from "react-hot-toast"

// ── TypeScript types ─────────────────────────────────────────
// These define the shape of the data. Think of them as contracts:
// "a SectionState MUST have an item_type_id string and an item_ids array"

type SectionState = {
  item_type_id: string   // which category (Work, Education, etc.)
  item_ids: string[]     // which specific items are checked in that category
}

export type OverrideData = {
  title?: string
  content?: Record<string, unknown>
}

type WorkingState = {
  sections: SectionState[]
  overrides?: Record<string, OverrideData>  // per-item text overrides for this resume
  template_id?: string
}

export function useWorkingState() {

  // ── SPRINT 2 GOAL: Whiteboards for the selection feature ─────

  // state = the full selection: which items are checked, in which sections.
  // Starts empty (no sections = nothing checked).
  const [state, setState] = useState<WorkingState>({ sections: [] })

  // loading = true while we're waiting for the server to send back saved data.
  // While true, the page shows a spinner.
  const [loading, setLoading] = useState(true)

  // saving = true while a PUT request to the server is in progress.
  // While true, the Save button shows "Saving...".
  const [saving, setSaving] = useState(false)

  // updatedAt = the timestamp when data was last saved to the server.
  // Displayed as "Updated at: ..." in the Resume Builder header.
  const [updatedAt, setUpdatedAt] = useState<string | null>(null)

  // isDirty = true if the user has made checkbox changes that haven't
  // been saved yet. Like the dot in Word that means "unsaved changes".
  const [isDirty, setIsDirty] = useState(false)

  // stateRef = a backup copy of state that's ALWAYS current.
  // Needed because syncToBackend runs asynchronously, and async functions
  // can accidentally read a stale (old) copy of state due to how JavaScript
  // closures work. stateRef.current always has the latest value.
  const stateRef = useRef<WorkingState>({ sections: [] })

  // ── SPRINT 2 GOAL: Load saved selection on page open ─────────
  // useEffect with [] runs ONCE when the page first loads, never again.
  // It asks the server: "what did this user last save?"
  useEffect(() => {
    async function fetchState() {
      try {
        // GET /api/working-state — asks the server for saved data
        const res = await fetch("/api/working-state")
        if (res.ok) {
          const data = await res.json()
          // data.state might be undefined for brand-new users — default to empty
          const loaded = data.state || { sections: [] }
          // Update BOTH the whiteboard and the ref backup
          setState(loaded)
          stateRef.current = loaded
          setUpdatedAt(data.updated_at || null)
        }
      } catch (error) {
        console.error("Failed to fetch working state:", error)
        toast.error("Failed to load your working state")
      } finally {
        // Whether it succeeded or failed, we're done loading
        setLoading(false)
      }
    }
    fetchState()
  }, [])  // [] = run once on mount, never again

  // ── SPRINT 2 GOAL: isSelected — check if an item is checked ──
  // Called by every checkbox in the Resume Builder to know whether
  // to show a checkmark. Returns true if the itemId is in any section.
  //
  // useCallback means this function is only recreated if its dependencies
  // change — [] means never recreated (it's a stable function reference).
  const isSelected = useCallback((itemId: string): boolean => {
    // .some() returns true if at least one section passes the test
    // .includes() checks if this itemId is in that section's list
    return stateRef.current.sections.some(section =>
      section.item_ids.includes(itemId)
    )
  }, [])

  // ── SPRINT 2 GOAL: syncToBackend — save to server explicitly ─
  // Called ONLY when the user clicks "Save Resume".
  // NOT called on every checkbox click — that was an intentional
  // design decision to avoid spamming the server.
  const syncToBackend = useCallback(async (newState?: WorkingState) => {
    // Use the provided state, or fall back to the current ref value
    const toSave = newState ?? stateRef.current
    setSaving(true)
    try {
      // PUT /api/working-state — send the full selection to the server
      const res = await fetch("/api/working-state", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        // JSON.stringify converts the JavaScript object to text for the network
        body: JSON.stringify(toSave),
      })
      if (!res.ok) {
        console.error("Failed to save working state")
        toast.error("Failed to save your working state")
      } else {
        const data = await res.json()
        setUpdatedAt(data.updated_at || null)
        setIsDirty(false)  // Clear the "unsaved changes" flag
      }
    } catch (error) {
      console.error("Error saving working state:", error)
      toast.error("Failed to save your working state")
    } finally {
      setSaving(false)  // Always stop the saving spinner
    }
  }, [])

  // ── SPRINT 2 GOAL: toggleItem — check/uncheck an item ────────
  // Called when a user clicks a checkbox. Updates LOCAL state only —
  // no network request. The save happens later via syncToBackend.
  const toggleItem = useCallback((itemId: string, itemTypeId: string) => {
    // setState with a function gives us the PREVIOUS state to work from
    setState(prev => {
      // Make a shallow copy so we don't mutate the existing state directly
      const newState = { ...prev, sections: [...prev.sections] }

      // Find the section for this item type (e.g. "Work Experience")
      let section = newState.sections.find(s => s.item_type_id === itemTypeId)

      if (!section) {
        // No section for this type yet — create one
        section = { item_type_id: itemTypeId, item_ids: [] }
        newState.sections.push(section)
      } else {
        // Copy the section so we don't mutate
        const sectionIndex = newState.sections.indexOf(section)
        section = { ...section, item_ids: [...section.item_ids] }
        newState.sections[sectionIndex] = section
      }

      const index = section.item_ids.indexOf(itemId)
      if (index > -1) {
        // Item was checked → uncheck it (remove from list)
        section.item_ids.splice(index, 1)
        // If the section is now empty, remove the whole section
        newState.sections = newState.sections.filter(s => s.item_ids.length > 0)
      } else {
        // Item was unchecked → check it (add to list)
        section.item_ids.push(itemId)
      }

      // Update the ref backup so syncToBackend gets the latest state
      stateRef.current = newState
      setIsDirty(true)  // Mark as having unsaved changes
      return newState
    })
  }, [])

  // updateStateLocally — used by drag-and-drop reordering (not checkbox feature)
  const updateStateLocally = useCallback((newState: WorkingState) => {
    setState(newState)
    stateRef.current = newState
    setIsDirty(true)
  }, [])

  // Get override for a specific item (resume-specific text overrides)
  const getOverride = useCallback((itemId: string): OverrideData | undefined => {
    return state.overrides?.[itemId]
  }, [state])

  // Save an override for a specific item — persists immediately (not local-only)
  const saveOverride = useCallback(async (itemId: string, override: OverrideData) => {
    const newState: WorkingState = {
      ...stateRef.current,
      overrides: { ...(stateRef.current.overrides || {}), [itemId]: override },
    }
    setState(newState)
    stateRef.current = newState
    await syncToBackend(newState)
  }, [syncToBackend])

  // Remove an override for a specific item (reset to original career history text)
  const clearOverride = useCallback(async (itemId: string) => {
    const newOverrides = { ...(stateRef.current.overrides || {}) }
    delete newOverrides[itemId]
    const newState: WorkingState = {
      ...stateRef.current,
      overrides: Object.keys(newOverrides).length > 0 ? newOverrides : undefined,
    }
    setState(newState)
    stateRef.current = newState
    await syncToBackend(newState)
  }, [syncToBackend])

  // Set the resume template and persist immediately
  const setTemplate = useCallback(async (templateId: string) => {
    const newState: WorkingState = { ...stateRef.current, template_id: templateId }
    setState(newState)
    stateRef.current = newState
    await syncToBackend(newState)
  }, [syncToBackend])

  // ── What this hook exposes to components that use it ──────────
  return {
    state,
    loading,
    saving,
    isDirty,
    isSelected,      // ← SPRINT 2: check if an item is checked
    toggleItem,      // ← SPRINT 2: check/uncheck an item
    updateStateLocally,
    syncToBackend,   // ← SPRINT 2: save to server explicitly
    updatedAt,
    getOverride,
    saveOverride,
    clearOverride,
    setTemplate,
  }
}
