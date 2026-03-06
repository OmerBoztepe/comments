// ─────────────────────────────────────────────────────────────
// FILE: lib/resume-builder/DragSection.tsx
// SPRINT 2 — Checkbox Selection Feature
//
// GOAL: Pass isSelected and toggleItem down through the section
// container to each DragItem so checkboxes work on individual items.
//
// This component's PRIMARY job is handling section-level drag-and-drop
// (reordering entire sections like "Work Experience" above "Education").
// The checkbox feature is wired through here but not implemented here.
// ─────────────────────────────────────────────────────────────

import { useState, useEffect, useRef } from "react"
import { GripVertical } from "./GripVertical"
import { DragItem } from "./DragItem"

export function DragSection({
  section,
  sectionIndex,
  sections,
  setSections,
  draggedSection,
  setDraggedSection,
  draggedItem,
  setDraggedItem,
  saveItemPosition,
  formatDate,
  handleItemDragEnd,
  isSelected,      // ← SPRINT 2: passed down from resume-client.tsx
  toggleItem,      // ← SPRINT 2: passed down from resume-client.tsx
  onEditOverride,
  getOverride
}: any) {

  // ── Drop indicator state ──────────────────────────────────
  // "above" or "below" shows a colored line showing where the section will land
  const [dropPosition, setDropPosition] = useState<"above" | "below" | null>(null)

  // Position input for manual reordering via number field
  const [editingPosition, setEditingPosition] = useState("")
  const [editingKey, setEditingKey] = useState<string | null>(null)

  // Ref so dragover always reads the current draggedSection value without
  // re-registering the event listener on every render
  const draggedSectionRef = useRef(draggedSection)
  draggedSectionRef.current = draggedSection

  // Throttle: only call setSections when the target slot actually changes
  // (prevents 60fps state updates that made dragging feel broken)
  const lastMoveRef = useRef<{ from: number; to: number } | null>(null)

  // Clear the drop indicator when any drag ends globally
  useEffect(() => {
    const clear = () => setDropPosition(null)
    window.addEventListener("dragend", clear)
    window.addEventListener("drop", clear)
    return () => {
      window.removeEventListener("dragend", clear)
      window.removeEventListener("drop", clear)
    }
  }, [])

  const validatePosition = (position: number, max: number) =>
    position >= 1 && position <= max && !isNaN(position)

  // Reorder the sections array by moving fromIndex to toIndex
  const moveSection = (fromIndex: number, toIndex: number) => {
    const newSections = [...sections]
    const [removed] = newSections.splice(fromIndex, 1)
    newSections.splice(toIndex, 0, removed)
    return newSections
  }

  // Called when user types a number in the "Section order:" input
  const handleSectionPositionChange = (newPosition: number) => {
    if (!validatePosition(newPosition, sections.length)) return
    const targetIndex = newPosition - 1
    const newSections = moveSection(sectionIndex, targetIndex)
    setSections(newSections)
    setEditingKey(null)
  }

  const handlePositionFocus = (key: string, currentValue: number) => {
    setEditingKey(key)
    setEditingPosition(String(currentValue))
  }

  const handlePositionBlur = () => {
    setEditingKey(null)
    setEditingPosition("")
  }

  const handleSectionDragOver = (e: React.DragEvent) => {
    e.preventDefault()

    // If this is an item drag (not a section drag), let it pass to DragItem
    if (e.dataTransfer.types.includes("application/drag-type-item")) return

    const current = draggedSectionRef.current
    if (current === null || current === undefined) return
    if (current === sectionIndex) { setDropPosition(null); return }

    // Show drop indicator on the correct half of the section
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
    const pos = e.clientY < rect.top + rect.height / 2 ? "above" : "below"
    setDropPosition(pos)

    // Only reorder when the target slot actually changes
    const last = lastMoveRef.current
    if (last?.from === current && last?.to === sectionIndex) return
    lastMoveRef.current = { from: current, to: sectionIndex }

    const newSections = moveSection(current, sectionIndex)
    setSections(newSections)
    setDraggedSection(sectionIndex)
  }

  const handleSectionDragLeave = (e: React.DragEvent) => {
    // Only clear if we're truly leaving this element (not entering a child)
    if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node)) {
      setDropPosition(null)
    }
  }

  const handleSectionDragEnd = () => {
    setDraggedSection(null)
    setDropPosition(null)
    lastMoveRef.current = null
  }

  const isSectionDragging = draggedSection === sectionIndex

  return (
    <div
      className="relative"
      onDragOver={handleSectionDragOver}
      onDragLeave={handleSectionDragLeave}
      onDrop={(e) => { e.preventDefault(); setDropPosition(null) }}
    >
      {/* Drop indicator line — shown ABOVE this section */}
      {dropPosition === "above" && (
        <div className="absolute left-0 right-0 z-20 pointer-events-none flex items-center gap-1" style={{ top: "-6px" }}>
          <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: "var(--accent)" }} />
          <div className="flex-1 h-1 rounded-full" style={{ backgroundColor: "var(--accent)" }} />
        </div>
      )}

      {/* Section card — dims when being dragged */}
      <div
        className={`rounded-2xl border shadow-sm transition-all duration-150 ${
          isSectionDragging ? "opacity-40 scale-[0.99]" : "opacity-100"
        }`}
        style={{
          borderColor: isSectionDragging ? "var(--accent)" : "var(--grid)",
          backgroundColor: "var(--paper-dark)",
        }}
      >
        {/* Section header — the only draggable surface for section reorder */}
        <div
          draggable
          onDragStart={(e) => {
            // If the user clicked inside an item, block the section drag
            if ((e.target as HTMLElement).closest("[data-item-draggable]")) {
              e.preventDefault()
              return
            }
            // Tag this as a section drag so DragItem can ignore it
            e.dataTransfer.setData("application/drag-type-section", "true")
            e.dataTransfer.effectAllowed = "move"
            setDraggedSection(sectionIndex)
            lastMoveRef.current = null
          }}
          onDragEnd={handleSectionDragEnd}
          className="p-6 border-b flex items-center gap-3 rounded-t-2xl cursor-grab active:cursor-grabbing hover:bg-gray-50 transition-colors select-none"
          style={{ borderColor: "var(--grid)" }}
        >
          <div className="shrink-0">
            <GripVertical className="w-5 h-5" style={{ color: "var(--ink-light)" }} />
          </div>

          <div className="flex-1">
            {/* e.g. "Work Experience", "Education" */}
            <h3 className="text-xl font-semibold" style={{ color: "var(--ink)", fontFamily: "var(--font-serif)" }}>
              {section.typeName}
            </h3>
            <p className="text-sm mt-1" style={{ color: "var(--ink-light)" }}>
              {section.items.length} item{section.items.length !== 1 ? "s" : ""}
            </p>
          </div>

          {/* Manual position input — type a number to jump the section there */}
          <div className="flex items-center gap-2" onMouseDown={(e) => e.stopPropagation()}>
            <label className="text-xs" style={{ color: "var(--ink-light)" }}>Section order:</label>
            <input
              type="text"
              value={editingKey === `section-${sectionIndex}` ? editingPosition : sectionIndex + 1}
              onFocus={() => handlePositionFocus(`section-${sectionIndex}`, sectionIndex + 1)}
              onChange={(e) => setEditingPosition(e.target.value)}
              onBlur={(e) => {
                handlePositionBlur()
                const val = parseInt(e.target.value)
                if (!isNaN(val)) handleSectionPositionChange(val)
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  const val = parseInt(editingPosition)
                  if (!isNaN(val)) handleSectionPositionChange(val)
                  e.currentTarget.blur()
                }
              }}
              onClick={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
              onDragStart={(e) => e.preventDefault()}
              draggable={false}
              className="w-16 px-2 py-1 text-sm border rounded text-center focus:outline-none cursor-text"
              style={{ borderColor: "var(--grid)", color: "var(--ink)", backgroundColor: "var(--paper)" }}
            />
          </div>
        </div>

        {/* Items inside this section */}
        <div className="p-6 space-y-3">
          {section.items.map((item: any, itemIndex: number) => (
            // ── SPRINT 2 GOAL: isSelected and toggleItem are passed to each DragItem ──
            // DragItem renders the checkbox and calls toggleItem when clicked.
            <DragItem
              key={item.id}
              item={item}
              section={section}
              sectionIndex={sectionIndex}
              itemIndex={itemIndex}
              sections={sections}
              setSections={setSections}
              draggedItem={draggedItem}
              setDraggedItem={setDraggedItem}
              saveItemPosition={saveItemPosition}
              formatDate={formatDate}
              handleItemDragEnd={handleItemDragEnd}
              isSelected={isSelected}      // ← SPRINT 2: forwarded from resume-client
              toggleItem={toggleItem}      // ← SPRINT 2: forwarded from resume-client
              onEditOverride={onEditOverride}
              hasOverride={!!getOverride?.(item.id)}
            />
          ))}
        </div>
      </div>

      {/* Drop indicator line — shown BELOW this section */}
      {dropPosition === "below" && (
        <div className="absolute left-0 right-0 z-20 pointer-events-none flex items-center gap-1" style={{ bottom: "-6px" }}>
          <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: "var(--accent)" }} />
          <div className="flex-1 h-1 rounded-full" style={{ backgroundColor: "var(--accent)" }} />
        </div>
      )}
    </div>
  )
}
