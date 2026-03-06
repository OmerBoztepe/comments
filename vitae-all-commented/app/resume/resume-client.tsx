// ─────────────────────────────────────────────────────────────
// FILE: app/resume/resume-client.tsx
// PURPOSE: The Resume Builder page — the most complex page in the whole app.
//          It has TWO side-by-side columns that each scroll independently:
//            LEFT COLUMN:  All career items, grouped by type (Work, Education, etc.)
//                          Each item has a checkbox, drag handle, and position number.
//                          You can drag sections and items to reorder them.
//                          There's a pencil icon to edit an item just for this resume version.
//            RIGHT COLUMN: A live preview of the resume showing only checked items.
//          The header has a Save button and an Export PDF button.
// ─────────────────────────────────────────────────────────────

"use client"

// Link: navigate between pages without reloading
import Link from "next/link"

// useCanon: loads all career items from the database
import { useCanon } from "@/lib/canon/useCanon"

// React hooks
import { useState, useMemo, useCallback, useEffect, useRef } from "react"

// toast: pop-up notification messages
// Toaster: the container that actually shows the toasts on screen
import toast, { Toaster } from "react-hot-toast"

// DragSection: the draggable section container component (Work Experience, Education, etc.)
import { DragSection } from "../../lib/resume-builder/DragSection"

// Spinner: loading animation
import { Spinner } from "@/lib/components/Spinner"

// PageHeader: the reusable title/subtitle header
import { PageHeader } from "@/lib/components/PageHeader"

// useWorkingState: the hook that manages which items are selected and overrides
import { useWorkingState } from "@/lib/working-state/useWorkingState"

// SaveResumeButton: the button that opens the "Save Resume Version" modal
import { SaveResumeButton } from "@/lib/versions/SaveResumeButton"

// Icon components from lucide-react
import { ChevronLeft, Download } from "lucide-react"

// ResumePreview: the right column showing the formatted resume
import { ResumePreview } from "./ResumePreview"

// useDragState: manages which item/section is currently being dragged
import { useDragState } from "@/lib/resume-builder/useDragState"

// useResumeSections: builds the sections data structure from items + working state
import { useResumeSections } from "@/lib/resume-builder/useResumeSection"

// EditOverrideModal: popup to edit an item's content just for this resume version
import { EditOverrideModal } from "@/lib/resume-builder/edit/EditOverrideModal"

// TypeScript types
import type { CanonItem, ItemType } from "@/lib/types"

// formatDateTime: turns a timestamp into "Jan 20, 2024 3:45 PM"
// formatDate: turns "YYYY-MM-DD" into "MM-DD-YYYY"
import { formatDateTime, formatDate } from "@/lib/utils"

// ── PROPS ─────────────────────────────────────────────────────────────────
// What ResumeClient needs from its parent (the page.tsx server component)
export default function ResumeClient({
  userName,
  versionName,       // name of the restored version (if user came from Version History)
  versionSavedAt,    // when that version was saved
  parentVersionId,   // which version future saves should branch from
}: {
  userName: string
  userId: string
  versionName: string | null
  versionSavedAt: string | null
  parentVersionId: string | null
}) {

  // allItems: every career item in the database
  // itemTypes: Work Experience, Education, etc.
  // loading: true while fetching items from server
  const { allItems, itemTypes, loading } = useCanon()

  // editingItem: when the user clicks the pencil icon, this stores which item to edit.
  // null = no override modal open.
  const [editingItem, setEditingItem] = useState<CanonItem<unknown> | null>(null)

  // Destructure everything from useWorkingState (what items are checked + any custom edits)
  const {
    state: workingState,          // full state: { sections: [...], overrides: {...} }
    loading: workingStateLoading, // true while loading saved working state from server
    saving: workingStateSaving,   // true while saving to server
    isDirty,                      // true if there are unsaved local changes
    isSelected,                   // function: is this item checked?
    toggleItem,                   // function: check/uncheck an item (local only)
    updateStateLocally,           // function: replace state without saving (used for drag reorder)
    syncToBackend,                // function: save to server (called when Save Resume is pressed)
    updatedAt,                    // when working state was last saved
    getOverride,                  // function: get custom edit for an item
    saveOverride,                 // function: save a custom edit (saves to server immediately)
    clearOverride,                // function: remove a custom edit
  } = useWorkingState()

  // ── getTypeName ───────────────────────────────────────────────────────────
  // Helper: given a type ID, return its display name ("Work Experience", etc.)
  // useCallback with [itemTypes] dependency means this function is recreated
  // only when itemTypes changes, not on every render.
  const getTypeName = useCallback(
    (typeId: string) => itemTypes.find((t) => t.id === typeId)?.display_name ?? "Unknown",
    [itemTypes]
  )

  // ── sections / setSections ────────────────────────────────────────────────
  // useResumeSections builds the grouped sections from all items + working state.
  // sections: [ { typeId, typeName, items: [...] }, ... ]
  // setSections: update the sections order (used when dragging)
  const { sections, setSections } = useResumeSections(allItems, itemTypes, workingState, workingStateLoading, updateStateLocally)

  // ── filteredSections ──────────────────────────────────────────────────────
  // Same as sections but with unchecked items removed.
  // This is what the RIGHT COLUMN preview shows.
  // useMemo: only recalculate when sections or workingState.sections changes.
  const filteredSections = useMemo(() => {
    // Make a Set of all selected item IDs for fast lookup
    const selectedIds = new Set(workingState.sections.flatMap((s) => s.item_ids))
    if (selectedIds.size === 0) return []   // no items selected → empty preview
    return sections
      .map((section) => ({
        ...section,
        // Keep only items that are in the selectedIds set
        items: section.items.filter((item) => selectedIds.has(item.id)),
      }))
      // Remove sections that have no selected items
      .filter((section) => section.items.length > 0)
  }, [sections, workingState.sections])

  // previewProfile: the name shown at the top of the resume preview
  // useMemo with [userName] means only recalculate if userName changes
  const previewProfile = useMemo(() => ({ name: userName }), [userName])

  // saveItemPosition: called after dragging an item to a new position.
  // Currently does nothing (the position is stored locally via sections state).
  // useCallback([]) = stable function reference that never changes
  const saveItemPosition = useCallback(async (_itemId: string, _position: number) => { }, [])

  // ── PDF EXPORT ────────────────────────────────────────────────────────────
  // Sends the resume data to a server endpoint that generates a PDF using Typst,
  // then downloads the file in the user's browser.
  const [exportingPdf, setExportingPdf] = useState(false)

  const handleExportPdf = useCallback(async () => {
    setExportingPdf(true)
    try {
      // Send resume data to the PDF generation API
      const data = {
        profile: previewProfile,
        // Use filtered (checked-only) sections if any items are selected;
        // otherwise use all sections (for a "full" preview)
        sections: filteredSections.length > 0 ? filteredSections : sections,
      }
      const res = await fetch("/api/typst/pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(typeof err.error === "string" ? err.error : "Export failed")
      }
      // The server returns binary PDF data (a "blob")
      const blob = await res.blob()
      // Create a temporary URL for the blob
      const url = URL.createObjectURL(blob)
      // Create a hidden <a> tag and click it to trigger download
      const a = document.createElement("a")
      a.href = url
      a.download = "resume.pdf"
      a.click()
      // Clean up the temporary URL from memory
      URL.revokeObjectURL(url)
    } catch (e) {
      console.error("PDF export error:", e)
    } finally {
      setExportingPdf(false)
    }
  }, [previewProfile, filteredSections, sections])

  // ── DRAG STATE ─────────────────────────────────────────────────────────────
  // useDragState manages which item and which section are currently being dragged.
  // draggedItem: { sectionIndex, itemIndex } or null
  // draggedSection: sectionIndex number or null
  // handleItemDragEnd: called when an item drag ends (cleans up state)
  // isDragging: true if anything is currently being dragged
  const { draggedItem, setDraggedItem, draggedSection, setDraggedSection, handleItemDragEnd, isDragging } = useDragState(sections, saveItemPosition)

  // ── SAVING TOAST ──────────────────────────────────────────────────────────
  // Shows a "Saving..." loading toast while the working state is being saved.
  // Dismisses the toast when saving finishes.
  // useRef lets us store the toast ID without causing re-renders.
  const savingToastId = useRef<string | null>(null)

  useEffect(() => {
    if (workingStateSaving) {
      if (!savingToastId.current) {
        // Show the loading toast and save its ID so we can dismiss it later
        savingToastId.current = toast.loading("Saving...", { position: "top-center" })
      }
    } else {
      if (savingToastId.current) {
        // Dismiss the toast when saving stops
        toast.dismiss(savingToastId.current)
        savingToastId.current = null
      }
    }
  }, [workingStateSaving]) // re-run every time workingStateSaving changes

  // ── LOADING STATE ──────────────────────────────────────────────────────────
  // Both career items AND working state need to load before we can show the page.
  const isLoading = loading || workingStateLoading
  if (isLoading) {
    return (
      <div className="page-container">
        <div className="page-bg-gradient"></div>
        <div className="relative z-10 pt-32 pb-16 px-4">
          <div className="max-w-4xl mx-auto text-center">
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "1rem" }}>
              <Spinner size={40} />
              <p style={{ color: "var(--ink-light)" }}>Loading your resume...</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ── MAIN RENDER ───────────────────────────────────────────────────────────
  return (
    // The outer container takes up the FULL viewport height.
    // overflow: "hidden" prevents the outer page from scrolling.
    // Each column scrolls independently inside.
    <div
      className="page-container"
      style={{ height: "100dvh", overflow: "hidden", display: "flex", flexDirection: "column" }}
    >
      {/* Toaster: where toast notifications appear on screen */}
      <Toaster
        position="top-center"
        containerStyle={{ zIndex: 99999 }}
        toastOptions={{ style: { zIndex: 99999 } }}
      />

      {/* Background gradient — position: fixed so it stays behind everything */}
      <div className="page-bg-gradient" style={{ position: "fixed", inset: 0, pointerEvents: "none" }} />

      {/* ── TWO-COLUMN BODY ────────────────────────────────────────────────────
          flex: side by side. min-h-0: allows the columns to shrink.
          paddingTop: push content below the fixed navbar. */}
      <div
        className="relative z-10 flex flex-1 min-h-0 gap-6 px-8"
        style={{ paddingTop: "calc(var(--navbar-height, 4rem) + 4rem)", paddingBottom: "1.5rem" }}
      >

        {/* ══════════════════════════════════════════════════════════════
            LEFT COLUMN — the sections + items list (scrolls independently)
            overflow-y-auto: shows a scrollbar if content is taller than the column
            ══════════════════════════════════════════════════════════════ */}
        <div className="flex-1 min-w-0 overflow-y-auto" style={{ scrollbarGutter: "stable" }}>
          <div className="space-y-6 pb-8">

            {/* ── HEADER CARD ─────────────────────────────────────────── */}
            <div className="bg-white rounded-2xl border border-gray-200 p-8 shadow-sm flex flex-row justify-between items-center gap-4">

              {/* Left: back button + page title */}
              <div className="flex flex-row items-center gap-6">
                {/* ChevronLeft: the ← arrow that goes back to Career History */}
                <Link href="/home">
                  <ChevronLeft className="h-6 w-6 cursor-pointer text-gray-500 hover:text-gray-900 transition-colors" />
                </Link>
                <PageHeader title="Resume Builder" subtitle="Drag to reorder sections and items." />
              </div>

              {/* Right: unsaved indicator + save + export buttons */}
              <div className="flex flex-row items-center gap-4">
                {/* isDirty: shows "Unsaved changes" text when the user has unchecked/checked
                    something but hasn't pressed Save Resume yet */}
                {isDirty && (
                  <span className="text-xs" style={{ color: "var(--ink-fade)" }}>Unsaved changes</span>
                )}
                <div className="flex flex-row items-center justify-center">
                  {/* SaveResumeButton opens the save modal + handles the whole save flow */}
                  <SaveResumeButton
                    workingState={workingState}
                    parentVersionId={parentVersionId}
                    syncToBackend={syncToBackend}
                  />
                  {/* PDF Export button */}
                  <button
                    type="button"
                    onClick={handleExportPdf}
                    disabled={exportingPdf}
                    className="btn-secondary rounded-md px-2 py-1 text-sm flex items-center gap-1"
                    title="Download resume as PDF"
                  >
                    {exportingPdf ? (
                      <Spinner size={16} />    // spinner while generating PDF
                    ) : (
                      <Download className="w-6 h-6" />   // download icon
                    )}
                    Export PDF
                  </button>
                </div>
              </div>
            </div>

            {/* ── DRAGGING HINT BANNER ──────────────────────────────────── */}
            {/* Only shows while actively dragging something */}
            {isDragging && (
              <div
                className="rounded-xl p-4"
                style={{ backgroundColor: "var(--accent)", borderColor: "var(--accent-hover)" }}
              >
                <p className="text-sm" style={{ color: "var(--paper)" }}>
                  <strong>Drop to reorder.</strong> Item order will be saved automatically.
                </p>
              </div>
            )}

            {/* ── SECTIONS LIST ─────────────────────────────────────────── */}
            {sections.length === 0 ? (
              // No items at all — show an empty state prompt
              <div
                className="bg-white rounded-2xl border p-12 text-center shadow-sm"
                style={{ borderColor: "var(--grid)" }}
              >
                <p style={{ color: "var(--ink-fade)" }}>No items yet. Add some items to your Career History to get started!</p>
              </div>
            ) : (
              // Render one DragSection per type (Work Experience, Education, etc.)
              <div className="space-y-6">
                {sections.map((section, sectionIndex) => (
                  <DragSection
                    key={section.typeId}
                    section={section}                // the data for this section
                    sectionIndex={sectionIndex}       // its position in the list (0, 1, 2...)
                    sections={sections}               // all sections (needed for reorder math)
                    setSections={setSections}         // update sections after drag
                    draggedSection={draggedSection}   // which section is being dragged right now
                    setDraggedSection={setDraggedSection}
                    draggedItem={draggedItem}         // which item is being dragged right now
                    setDraggedItem={setDraggedItem}
                    saveItemPosition={saveItemPosition}
                    formatDate={formatDate}           // date formatting helper
                    handleItemDragEnd={handleItemDragEnd}
                    isSelected={isSelected}           // is this item checked?
                    toggleItem={toggleItem}           // check/uncheck an item
                    onEditOverride={(item: CanonItem<unknown>) => setEditingItem(item)} // open pencil modal
                    getOverride={getOverride}         // get custom edit for an item
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════════════
            RIGHT COLUMN — the resume preview (scrolls independently)
            ══════════════════════════════════════════════════════════════ */}
        <div className="flex-1 min-w-0 overflow-y-auto" style={{ scrollbarGutter: "stable" }}>
          <div
            className="bg-white rounded-2xl border shadow-sm flex flex-col"
            style={{ borderColor: "var(--grid)", minHeight: "100%" }}
          >
            {/* Preview header: title + version info */}
            <div className="p-8 border-b flex-shrink-0" style={{ borderColor: "var(--grid)" }}>
              <div className="flex justify-between items-center">
                <h3
                  className="text-2xl font-semibold"
                  style={{ color: "var(--ink)", fontFamily: "var(--font-serif)" }}
                >
                  Resume Preview
                </h3>
                {/* Version name and save time — only shown when restoring a version */}
                <div className="flex flex-col items-start gap-1">
                  {versionName && (
                    <p className="text-sm font-medium" style={{ color: "var(--ink)" }}>
                      Version: {versionName}
                    </p>
                  )}
                  {/* (versionSavedAt || updatedAt) checks either the restored-version time
                      or the last auto-save time — whichever is available */}
                  {(versionSavedAt || updatedAt) && (
                    <p className="text-sm" style={{ color: "var(--ink-fade)" }}>
                      Updated at: {formatDateTime((versionSavedAt || updatedAt)!)}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* The actual resume preview content */}
            {/* rounded-b-2xl: rounded bottom corners. overflow-clip: clip content to corners */}
            <div className="rounded-b-2xl overflow-clip">
              <ResumePreview
                // If some items are checked, show only those. Otherwise show everything.
                sections={filteredSections.length > 0 ? filteredSections : sections}
                profile={previewProfile}
              />
            </div>
          </div>
        </div>

      </div>

      {/* ── EDIT OVERRIDE MODAL ────────────────────────────────────────────── */}
      {/* Only rendered when editingItem is not null (user clicked pencil icon) */}
      {editingItem && (
        <EditOverrideModal
          item={editingItem}                           // the item being edited
          typeName={getTypeName(editingItem.item_type_id)} // "Work Experience", etc.
          itemTypes={itemTypes}
          override={getOverride(editingItem.id)}       // existing custom edit if any
          onSave={saveOverride}                         // save custom edit to server
          onReset={clearOverride}                       // remove custom edit
          onClose={() => setEditingItem(null)}          // close the modal
          saving={workingStateSaving}
        />
      )}
    </div>
  )
}
