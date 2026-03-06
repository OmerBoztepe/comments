// ─────────────────────────────────────────────────────────────
// FILE: app/home/home-page.tsx
// SPRINT 2 — Checkbox Selection Feature (partial)
//
// The Career History page. This file does NOT have checkboxes —
// the checkbox feature lives in the Resume Builder (resume-client.tsx).
//
// Sprint 2 change: Initially added checkbox selection here by mistake,
// then removed it after the team confirmed that item selection should
// only live in the Resume Builder, not Career History.
//
// What remains: a clean CRUD page for managing career items.
// CanonList is rendered WITHOUT isSelected/toggleItem props,
// so no checkboxes appear here.
// ─────────────────────────────────────────────────────────────

"use client"

import Link from "next/link"
import { useCanon } from "@/lib/canon/useCanon"
import { CanonForm } from "@/lib/canon/components/CanonForm"
import { CanonList } from "@/lib/canon/components/CanonList"
import { Timeline } from "@/lib/homepage/Timeline"
import { Spinner } from "@/lib/components/Spinner"
import { PageHeader } from "@/lib/components/PageHeader"
import { DeleteItemModal } from "@/lib/homepage/DeleteItemModal"

export default function HomeClient({ userName, userId }: { userName: string; userId: string }) {
  // useCanon manages all the CRUD logic for career items
  const {
    items, itemTypes, selectedTypeId, setSelectedTypeId, stats, loading, saving, error,
    isAddingItem, editingItem, deletingItem, isDeleting, formRef,
    getLastEditedDate, startAdd, startEdit, cancel, submit, del, cancelDelete, confirmDelete,
  } = useCanon()

  return (
    <div className="page-container">
      <div className="page-bg-gradient"></div>
      <div className="page-accent-light"></div>

      {/* Delete confirmation modal — only shows when deletingItem is set */}
      {deletingItem && (
        <DeleteItemModal
          itemTitle={deletingItem.title}
          onConfirm={confirmDelete}
          onClose={cancelDelete}
          deleting={isDeleting}
        />
      )}

      <div className="relative z-10 pt-32 pb-16 px-4">
        <div className="max-w-4xl mx-auto space-y-6">

          {/* ── Page header with Add Item and Resume Builder buttons ── */}
          <div className="bg-white rounded-2xl border border-gray-200 p-8 shadow-sm">
            <PageHeader
              title="My Career History"
              subtitle="Add, edit, and manage your career items."
              actions={
                <>
                  {/* Add Item button — disabled while loading or saving */}
                  <button
                    onClick={startAdd}
                    className="btn-primary flex items-center gap-2 rounded-lg"
                    disabled={saving || loading || itemTypes.length === 0}
                  >
                    Add Item
                    {(saving || loading) ? (
                      <Spinner size={20} color="white" inline />
                    ) : (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                      </svg>
                    )}
                  </button>
                  {/* Link to Resume Builder where selection actually happens */}
                  <Link href="/resume">
                    <button className="btn-secondary rounded-lg flex items-center gap-2">
                      Resume Builder
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                  </Link>
                </>
              }
            >
              {/* Timeline visualization of career items */}
              <div className="pt-4 border-t" style={{ borderColor: "var(--grid)" }}>
                <Timeline items={items} itemTypes={itemTypes} />
                {getLastEditedDate() && (
                  <p className="text-xs text-right" style={{ color: "var(--ink)", opacity: 0.4 }}>
                    Last edited: {getLastEditedDate()}
                  </p>
                )}
              </div>
            </PageHeader>
          </div>

          {/* Add / Edit form — only shown when isAddingItem is true */}
          {isAddingItem && (
            <div ref={formRef}>
              <CanonForm
                itemTypes={itemTypes}
                editing={editingItem}
                defaultTypeId={selectedTypeId ?? undefined}
                onCancel={cancel}
                onSubmit={submit}
                saving={saving}
                error={error}
              />
            </div>
          )}

          {/* Item list with type filter tabs */}
          <div className="bg-white rounded-2xl border border-gray-200 p-8 shadow-sm">
            {/* Filter tabs: All, Work Experience, Education, etc. */}
            <div className="flex flex-wrap gap-2 mb-6">
              <button
                onClick={() => setSelectedTypeId(null)}
                className={`tab-button ${selectedTypeId === null ? "tab-button-active" : ""}`}
              >
                All ({items.length})
              </button>
              {itemTypes.map((t) => {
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

            <div className="mb-6">
              <h3>
                {selectedTypeId ? itemTypes.find((t) => t.id === selectedTypeId)?.display_name : "All Items"}
                {" "}({loading ? <Spinner size={12} inline /> : items.length})
              </h3>
            </div>

            {/* NOTE: No isSelected or toggleItem passed here —
                so cards render WITHOUT checkboxes on this page */}
            <CanonList
              items={items}
              itemTypes={itemTypes}
              onEdit={startEdit}
              onDelete={del}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
