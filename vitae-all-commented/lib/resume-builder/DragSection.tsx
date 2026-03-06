// ─────────────────────────────────────────────────────────────
// FILE: lib/resume-builder/DragSection.tsx
// PURPOSE: A draggable section container (e.g. "Work Experience", "Education").
//          It does two things:
//            1. Lets the USER drag the ENTIRE SECTION to a new position
//               (to reorder Work Experience before Education, for example).
//            2. Renders all DragItem children inside it, which handle
//               item-level dragging within the section.
//          It also has a position number input so you can type a number
//          to jump a section to that spot.
// ─────────────────────────────────────────────────────────────

import { useState, useEffect, useRef } from "react"

// GripVertical: the ⠿ drag handle icon
import { GripVertical } from "./GripVertical"

// DragItem: the individual item row inside a section
import { DragItem } from "./DragItem"

// Note: this component uses "any" types for its props (quick shortcut during development)
// In production code, these would be typed with proper TypeScript interfaces
export function DragSection({
  section,             // the section data: { typeId, typeName, items: [...] }
  sectionIndex,        // this section's position in the list (0, 1, 2...)
  sections,            // ALL sections (needed to calculate reorder moves)
  setSections,         // function to update the sections array
  draggedSection,      // index of the section currently being dragged (or null)
  setDraggedSection,   // function to update which section is being dragged
  draggedItem,         // { sectionIndex, itemIndex } of item being dragged (or null)
  setDraggedItem,      // function to update which item is being dragged
  saveItemPosition,    // function called after an item is moved (currently a no-op)
  formatDate,          // date formatting helper passed down to DragItem
  handleItemDragEnd,   // cleanup function called when an item drag ends
  isSelected,          // function: is this item checked?
  toggleItem,          // function: check/uncheck an item
  onEditOverride,      // function: open the pencil edit modal for an item
  getOverride          // function: get any custom edit for an item
}: any) {

  // editingPosition: the text inside the position input while the user is typing
  const [editingPosition, setEditingPosition] = useState("")

  // editingKey: which input field is currently being edited.
  // Format: "section-{sectionIndex}". null = no input is focused.
  const [editingKey, setEditingKey] = useState<string | null>(null)

  // dropPosition: whether to show a blue drop indicator line above or below this section.
  // null = no indicator visible
  const [dropPosition, setDropPosition] = useState<"above" | "below" | null>(null)

  // draggedSectionRef: a ref copy of draggedSection.
  // Why? The dragover event fires 60 times per second while dragging.
  // Using a ref instead of state means dragover always reads the LATEST value
  // without causing re-renders on every mouse move.
  const draggedSectionRef = useRef(draggedSection)
  draggedSectionRef.current = draggedSection   // update ref every render

  // lastMoveRef: remembers the last drag move we processed.
  // This prevents calling setSections redundantly when the mouse hasn't
  // moved to a new slot (which would cause jittery/flickery behavior).
  const lastMoveRef = useRef<{ from: number; to: number } | null>(null)

  // ── CLEAR DROP INDICATOR ON DRAG END ────────────────────────────────────
  // When ANY drag ends (globally), hide the drop indicator line.
  // useEffect with [] runs once on mount and cleans up on unmount.
  useEffect(() => {
    const clear = () => setDropPosition(null)
    window.addEventListener("dragend", clear)
    window.addEventListener("drop", clear)
    return () => {
      // Cleanup: remove event listeners when component is removed from the page
      window.removeEventListener("dragend", clear)
      window.removeEventListener("drop", clear)
    }
  }, [])

  // ── validatePosition ──────────────────────────────────────────────────────
  // Check that the typed position number is valid (between 1 and max).
  const validatePosition = (position: number, max: number) =>
    position >= 1 && position <= max && !isNaN(position)

  // ── moveSection ───────────────────────────────────────────────────────────
  // Returns a new sections array with the section at fromIndex moved to toIndex.
  // splice(fromIndex, 1): removes 1 element at fromIndex, returns it as "removed"
  // splice(toIndex, 0, removed): inserts "removed" at toIndex without removing anything
  const moveSection = (fromIndex: number, toIndex: number) => {
    const newSections = [...sections]
    const [removed] = newSections.splice(fromIndex, 1)
    newSections.splice(toIndex, 0, removed)
    return newSections
  }

  // ── handleSectionPositionChange ───────────────────────────────────────────
  // Called when user types a number and presses Enter or blurs the position input.
  // Moves this section to the typed position.
  const handleSectionPositionChange = (newPosition: number) => {
    if (!validatePosition(newPosition, sections.length)) return  // ignore invalid input
    const targetIndex = newPosition - 1    // positions are 1-based, indices are 0-based
    const newSections = moveSection(sectionIndex, targetIndex)
    setSections(newSections)
    setEditingKey(null)   // exit editing mode
  }

  // ── handlePositionFocus / handlePositionBlur ──────────────────────────────
  // When the position input is focused: store the current value to edit it.
  // When blurred: clear editing state.
  const handlePositionFocus = (key: string, currentValue: number) => {
    setEditingKey(key)
    setEditingPosition(String(currentValue))
  }

  const handlePositionBlur = () => {
    setEditingKey(null)
    setEditingPosition("")
  }

  // ── handleSectionDragOver ─────────────────────────────────────────────────
  // Called continuously while something is being dragged OVER this section.
  // Determines whether to show the drop indicator above or below,
  // and reorders sections live as the user drags.
  const handleSectionDragOver = (e: React.DragEvent) => {
    // e.preventDefault() tells the browser: "yes, dropping here is allowed"
    e.preventDefault()

    // If this is an ITEM drag (not a section drag), ignore it here.
    // DragItem components handle item drags themselves.
    if (e.dataTransfer.types.includes("application/drag-type-item")) return

    const current = draggedSectionRef.current
    if (current === null || current === undefined) return

    // If we're hovering over ourselves, just hide the indicator
    if (current === sectionIndex) {
      setDropPosition(null)
      return
    }

    // Determine if the mouse is in the top or bottom half of this section
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
    const pos = e.clientY < rect.top + rect.height / 2 ? "above" : "below"
    setDropPosition(pos)

    // THROTTLE: only call setSections if we moved to a new target slot
    const last = lastMoveRef.current
    if (last?.from === current && last?.to === sectionIndex) return  // same slot, skip
    lastMoveRef.current = { from: current, to: sectionIndex }

    // Actually reorder the sections
    const newSections = moveSection(current, sectionIndex)
    setSections(newSections)
    // Update which section is now being dragged (it moved!)
    setDraggedSection(sectionIndex)
  }

  // ── handleSectionDragLeave ────────────────────────────────────────────────
  // Called when the dragged item leaves this section's area.
  // Only hides the indicator if we truly left (not just entered a child element).
  const handleSectionDragLeave = (e: React.DragEvent) => {
    // e.relatedTarget: the element the mouse is moving INTO
    // .contains(): check if the target is still inside this section element
    if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node)) {
      setDropPosition(null)
    }
  }

  // ── handleSectionDragEnd ──────────────────────────────────────────────────
  // Called when the user releases the drag for a section.
  // Cleans up all drag state.
  const handleSectionDragEnd = () => {
    setDraggedSection(null)
    setDropPosition(null)
    lastMoveRef.current = null
  }

  // isSectionDragging: true when THIS section is the one being dragged.
  // Used to show a faded/scaled appearance while dragging.
  const isSectionDragging = draggedSection === sectionIndex

  // ── RENDER ────────────────────────────────────────────────────────────────
  return (
    // Outer wrapper handles section drag events
    <div
      className="relative"
      onDragOver={handleSectionDragOver}
      onDragLeave={handleSectionDragLeave}
      // When something is dropped on this section, clear the indicator
      onDrop={(e) => { e.preventDefault(); setDropPosition(null) }}
    >
      {/* DROP INDICATOR — ABOVE: a blue line + dot shown when dragging above this section */}
      {dropPosition === "above" && (
        <div className="absolute left-0 right-0 z-20 pointer-events-none flex items-center gap-1" style={{ top: "-6px" }}>
          {/* Small circle dot */}
          <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: "var(--accent)" }} />
          {/* Horizontal line */}
          <div className="flex-1 h-1 rounded-full" style={{ backgroundColor: "var(--accent)" }} />
        </div>
      )}

      {/* THE SECTION CARD */}
      <div
        className={`rounded-2xl border shadow-sm transition-all duration-150 ${
          // While dragging: fade out and slightly shrink. Otherwise: full opacity.
          isSectionDragging ? "opacity-40 scale-[0.99]" : "opacity-100"
        }`}
        style={{
          // Accent border while dragging, normal border otherwise
          borderColor: isSectionDragging ? "var(--accent)" : "var(--grid)",
          backgroundColor: "var(--paper-dark)",
        }}
      >
        {/* ── SECTION HEADER (the draggable handle) ─────────────────────── */}
        {/* draggable: makes this element draggable by HTML5 drag API */}
        <div
          draggable
          onDragStart={(e) => {
            // Don't start a section drag if the user clicked on an ITEM inside
            if ((e.target as HTMLElement).closest("[data-item-draggable]")) {
              e.preventDefault()   // cancel the drag
              return
            }
            // Tag this as a section drag so DragItem can ignore it
            e.dataTransfer.setData("application/drag-type-section", "true")
            e.dataTransfer.effectAllowed = "move"   // show move cursor
            setDraggedSection(sectionIndex)
            lastMoveRef.current = null
          }}
          onDragEnd={handleSectionDragEnd}
          // cursor-grab: hand icon. active:cursor-grabbing: closed hand while dragging
          // select-none: prevent text from being highlighted during drag
          className="p-6 border-b flex items-center gap-3 rounded-t-2xl cursor-grab active:cursor-grabbing hover:bg-gray-50 transition-colors select-none"
          style={{ borderColor: "var(--grid)" }}
        >
          {/* Grip icon on the left */}
          <div className="shrink-0">
            <GripVertical className="w-5 h-5" style={{ color: "var(--ink-light)" }} />
          </div>

          {/* Section title and item count */}
          <div className="flex-1">
            <h3
              className="text-xl font-semibold"
              style={{ color: "var(--ink)", fontFamily: "var(--font-serif)" }}
            >
              {section.typeName}
            </h3>
            <p className="text-sm mt-1" style={{ color: "var(--ink-light)" }}>
              {section.items.length} item{section.items.length !== 1 ? "s" : ""}
            </p>
          </div>

          {/* SECTION POSITION INPUT — type a number to move this section */}
          {/* onMouseDown stops the click from triggering the parent section drag */}
          <div className="flex items-center gap-2" onMouseDown={(e) => e.stopPropagation()}>
            <label className="text-xs" style={{ color: "var(--ink-light)" }}>Section order:</label>
            <input
              type="text"
              // When focused: show the editable text. When not focused: show current position.
              value={
                editingKey === `section-${sectionIndex}` ? editingPosition : sectionIndex + 1
              }
              onFocus={() => handlePositionFocus(`section-${sectionIndex}`, sectionIndex + 1)}
              onChange={(e) => setEditingPosition(e.target.value)}
              onBlur={(e) => {
                handlePositionBlur()
                const val = parseInt(e.target.value)
                if (!isNaN(val)) handleSectionPositionChange(val)
              }}
              onKeyDown={(e) => {
                // Also apply position when user presses Enter
                if (e.key === "Enter") {
                  const val = parseInt(editingPosition)
                  if (!isNaN(val)) handleSectionPositionChange(val)
                  e.currentTarget.blur()   // unfocus the input
                }
              }}
              // Stop these events from bubbling up to the drag handler
              onClick={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
              onDragStart={(e) => e.preventDefault()}
              draggable={false}   // the input itself should not be draggable
              className="w-16 px-2 py-1 text-sm border rounded text-center focus:outline-none cursor-text"
              style={{
                borderColor: "var(--grid)",
                color: "var(--ink)",
                backgroundColor: "var(--paper)",
              }}
            />
          </div>
        </div>

        {/* ── ITEMS LIST ───────────────────────────────────────────────────── */}
        {/* p-6: padding around items. space-y-3: vertical space between items. */}
        <div className="p-6 space-y-3">
          {section.items.map((item: any, itemIndex: number) => (
            // DragItem handles each individual career item row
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
              isSelected={isSelected}
              toggleItem={toggleItem}
              onEditOverride={onEditOverride}
              // !! converts any value to boolean (truthy → true, falsy → false)
              // This tells DragItem whether this item has a custom edit (shows a dot on pencil icon)
              hasOverride={!!getOverride?.(item.id)}
            />
          ))}
        </div>
      </div>

      {/* DROP INDICATOR — BELOW: shown when dragging below this section */}
      {dropPosition === "below" && (
        <div className="absolute left-0 right-0 z-20 pointer-events-none flex items-center gap-1" style={{ bottom: "-6px" }}>
          <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: "var(--accent)" }} />
          <div className="flex-1 h-1 rounded-full" style={{ backgroundColor: "var(--accent)" }} />
        </div>
      )}
    </div>
  )
}
