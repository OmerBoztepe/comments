// ─────────────────────────────────────────────────────────────
// FILE: app/home/home-page.tsx
// PURPOSE: The Career History page — where users manage all their career items.
//          Users can add, edit, and delete items (jobs, education, projects, etc.).
//          This page shows a timeline, filter tabs, a form (when adding/editing),
//          and the list of all career items.
// ─────────────────────────────────────────────────────────────

// "use client": this component runs in the browser (uses React state and events)
"use client"

// Link: for navigation between pages without full page reload
import Link from "next/link"

// useCanon: the hook that loads career items from the database and
// provides create/patch/remove functions
import { useCanon } from "@/lib/canon/useCanon"

// CanonForm: the add/edit form component
import { CanonForm } from "@/lib/canon/components/CanonForm"

// CanonList: the list of career item cards
import { CanonList } from "@/lib/canon/components/CanonList"

// Timeline: shows a visual timeline of career items (built by teammates)
import { Timeline } from "@/lib/homepage/Timeline"

// CanonItem: TypeScript type for a single career item
import type { CanonItem } from "@/lib/types"

// React hooks
import { useEffect, useRef, useState } from "react"

// Spinner: a loading animation circle
import { Spinner } from "@/lib/components/Spinner"

// PageHeader: a reusable header component with title, subtitle, and action buttons
import { PageHeader } from "@/lib/components/PageHeader"

// DeleteItemModal: the confirmation popup when deleting an item
import { DeleteItemModal } from "@/lib/homepage/DeleteItemModal"

// HomeClient receives two props: the user's name and their user ID
export default function HomeClient({ userName, userId }: { userName: string; userId: string }) {

  // Destructure everything we need from useCanon:
  // items: the list of career items
  // itemTypes: the type categories (Work Experience, Education, etc.)
  // selectedTypeId: which type filter is active (null = show all)
  // setSelectedTypeId: function to change the filter
  // stats: counts per type
  // loading/saving: loading/saving states
  // error/setError: error state
  // create/patch/remove: the CRUD (Create/Read/Update/Delete) functions
  const { items, itemTypes, selectedTypeId, setSelectedTypeId, stats, loading, saving, error, setError, create, patch, remove } = useCanon()

  // ── LOCAL STATE ──────────────────────────────────────────────────────────

  // isAddingItem: whether the add/edit form is currently open
  const [isAddingItem, setIsAddingItem] = useState(false)

  // editingItem: if we're editing, this holds the item being edited.
  // null means we're adding a new item (not editing an existing one).
  const [editingItem, setEditingItem] = useState<CanonItem<unknown> | null>(null)

  // deletingItem: the item that the user clicked Delete on.
  // Shows the confirmation modal while set. null = modal closed.
  const [deletingItem, setDeletingItem] = useState<CanonItem<unknown> | null>(null)

  // isDeleting: true while the delete API call is in progress
  const [isDeleting, setIsDeleting] = useState(false)

  // ── HELPER: getLastEditedDate ─────────────────────────────────────────────
  // Finds the most recently edited item and formats its date as "Jan 20, 2024".
  // Returns null if there are no items.
  const getLastEditedDate = () => {
    if (items.length === 0) return null

    // .reduce() compares items one by one to find the one with the most recent updated_at
    const mostRecent = items.reduce((latest, item) => {
      const itemDate = new Date(item.updated_at)
      return itemDate > new Date(latest.updated_at) ? item : latest
    })

    // Format the date to a human-readable string like "Jan 20, 2024"
    return new Date(mostRecent.updated_at).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric"
    })
  }

  // ── FORM REF ──────────────────────────────────────────────────────────────
  // formRef gives us a direct reference to the form's DOM element.
  // We use it to scroll the page to the form when it opens.
  const formRef = useRef<HTMLDivElement>(null)

  // ── FORM HANDLERS ─────────────────────────────────────────────────────────

  // Open the form in "add new item" mode
  const startAdd = () => {
    setEditingItem(null)    // not editing anything
    setError(null)          // clear any previous errors
    setIsAddingItem(true)   // show the form
  }

  // Open the form in "edit existing item" mode
  const startEdit = (item: CanonItem<unknown>) => {
    setEditingItem(item)    // remember which item we're editing
    setError(null)          // clear previous errors
    setIsAddingItem(true)   // show the form
  }

  // Close the form and reset all form-related state
  const cancel = () => {
    setIsAddingItem(false)
    setEditingItem(null)
    setError(null)
  }

  // Called when the user submits the form (either adding or editing)
  // payload: the form data (type, title, position, content)
  const submit = async (payload: { item_type_id: string; title: string; position: number; content: Record<string, unknown> }) => {
    try {
      if (editingItem) {
        // EDIT MODE: update the existing item (don't change its type or position)
        await patch(editingItem.id, {
          title: payload.title,
          position: payload.position,
          content: payload.content,
        })
      } else {
        // ADD MODE: create a brand new item
        await create(payload)
      }
      // On success, close the form
      cancel()
    } catch {
      // Error is already stored in the hook's error state
      // The form stays open so the user can see and fix the error
    }
  }

  // Called when the user clicks Delete on a card.
  // Instead of deleting immediately, we show a confirmation modal.
  const del = async (id: string) => {
    // Find the item with this ID and store it as deletingItem to show in the modal
    const item = items.find((i) => i.id === id) ?? null
    setDeletingItem(item)
  }

  // Called when the user confirms deletion in the modal
  const confirmDelete = async () => {
    if (!deletingItem) return
    setIsDeleting(true)
    try {
      await remove(deletingItem.id)   // call the delete API
      setDeletingItem(null)           // close the modal
    } finally {
      setIsDeleting(false)
    }
  }

  // ── AUTO-SCROLL TO FORM ───────────────────────────────────────────────────
  // useEffect runs whenever isAddingItem changes.
  // When the form opens (isAddingItem becomes true), scroll it into view.
  useEffect(() => {
    if (isAddingItem && formRef.current) {
      // scrollIntoView: browser API that scrolls the element into the visible area
      // behavior: "smooth" = animated scroll, block: "start" = align to top
      formRef.current.scrollIntoView({ behavior: "smooth", block: "start" })
    }
  }, [isAddingItem]) // only re-run when isAddingItem changes

  // ── RENDER ────────────────────────────────────────────────────────────────
  return (
    // Outer page wrapper with background layers
    <div className="page-container">
      <div className="page-bg-gradient"></div>
      <div className="page-accent-light"></div>

      {/* DeleteItemModal: only rendered when deletingItem is set (not null) */}
      {deletingItem && (
        <DeleteItemModal
          itemTitle={deletingItem.title}    // shown in the modal: "Delete 'Software Engineer at Tech Corp'?"
          onConfirm={confirmDelete}          // called when user clicks the red Delete button
          onClose={() => setDeletingItem(null)} // called when user clicks Cancel
          deleting={isDeleting}              // shows a spinner if delete is in progress
        />
      )}

      {/* Main content: relative z-10 puts it above background layers */}
      {/* pt-32: top padding to clear the fixed navbar. pb-16 px-4: bottom/side padding */}
      <div className="relative z-10 pt-32 pb-16 px-4">
        <div className="max-w-4xl mx-auto space-y-6">

          {/* ── HEADER CARD ──────────────────────────────────────────────── */}
          <div className="bg-white rounded-2xl border border-gray-200 p-8 shadow-sm">
            <PageHeader
              title="My Career History"
              subtitle="Add, edit, and manage your career items."
              // "actions" slot: buttons shown on the right side of the header
              actions={
                <>
                  {/* ADD ITEM BUTTON */}
                  {/* disabled when saving, loading, or no item types have loaded yet */}
                  <button onClick={startAdd} className="btn-primary flex items-center gap-2 rounded-lg" disabled={saving || loading || itemTypes.length === 0}>
                    Add Item
                    {/* Show spinner while loading/saving, otherwise show + icon */}
                    {(saving || loading) ? (
                      <Spinner size={20} color="white" inline />
                    ) : (
                      // SVG + icon drawn with paths
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                      </svg>
                    )}
                  </button>
                  {/* RESUME BUILDER LINK */}
                  <Link href="/resume">
                    <button className="btn-secondary rounded-lg flex items-center gap-2">
                      Resume Builder
                      {/* Chevron right (→) arrow icon */}
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                  </Link>
                </>
              }
            >
              {/* Content inside the PageHeader — the timeline and last-edited date */}
              {/* border-t: a dividing line above this section */}
              <div className="pt-4 border-t" style={{ borderColor: "var(--grid)" }}>
                {/* Timeline: visual representation of career history (built by teammates) */}
                <Timeline items={items} itemTypes={itemTypes} />
                {/* Only show last-edited if there are items */}
                {getLastEditedDate() && (
                  // text-xs: tiny text. text-right: aligned to the right. opacity 0.4: faded
                  <p className="text-xs text-right" style={{ color: "var(--ink)", opacity: 0.4 }}>
                    Last edited: {getLastEditedDate()}
                  </p>
                )}
              </div>
            </PageHeader>
          </div>

          {/* ── FORM ─────────────────────────────────────────────────────── */}
          {/* Only rendered when isAddingItem is true */}
          {isAddingItem && (
            // ref={formRef}: gives us a handle to scroll to this div
            <div ref={formRef}>
              <CanonForm
                itemTypes={itemTypes}
                editing={editingItem}                    // null = adding, item = editing
                defaultTypeId={selectedTypeId ?? undefined} // pre-select the active filter type
                onCancel={cancel}
                onSubmit={submit}
                saving={saving}
                error={error}
              />
            </div>
          )}

          {/* ── ITEM LIST ─────────────────────────────────────────────────── */}
          <div className="bg-white rounded-2xl border border-gray-200 p-8 shadow-sm">

            {/* TYPE FILTER TABS — one button per item type (plus "All") */}
            <div className="flex flex-wrap gap-2 mb-6">
              {/* "All" tab — active when selectedTypeId is null */}
              <button
                onClick={() => setSelectedTypeId(null)}
                // tab-button-active adds active styling if this tab is selected
                className={`tab-button ${selectedTypeId === null ? "tab-button-active" : ""}`}
              >
                All ({items.length})
              </button>
              {/* One tab per item type */}
              {itemTypes.map((t) => {
                // Find how many items of this type exist from the stats
                const count = stats.byType.find((s) => s.id === t.id)?.count ?? 0
                return (
                  <button
                    key={t.id}
                    onClick={() => setSelectedTypeId(t.id)}
                    className={`tab-button ${selectedTypeId === t.id ? "tab-button-active" : ""}`}
                  >
                    {t.display_name} ({count})
                  </button>
                )
              })}
            </div>

            {/* LIST HEADER — shows the active type name and item count */}
            <div className="mb-6">
              <h3>
                {/* Show type name if a filter is active, otherwise "All Items" */}
                {selectedTypeId ? itemTypes.find((t) => t.id === selectedTypeId)?.display_name : "All Items"}{" "}
                {/* Show spinner while loading, otherwise show the count */}
                ({loading ? <Spinner size={12} inline /> : items.length})
              </h3>
            </div>

            {/* The actual list of cards — note: NO isSelected/toggleItem passed here.
                The Career History page doesn't have checkboxes. Those are on Resume Builder. */}
            <CanonList items={items} itemTypes={itemTypes} onEdit={startEdit} onDelete={del} />
          </div>

        </div>
      </div>
    </div>
  )
}
