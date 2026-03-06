// ─────────────────────────────────────────────────────────────
// FILE: lib/resume-builder/DragItem.tsx
// PURPOSE: A single draggable career item row inside the Resume Builder.
//          Each row shows the item's title, subtitle, dates, bullets, and skills.
//          It has:
//            - A checkbox to include/exclude the item from the resume
//            - A ⠿ grip handle to drag it to a new position within the section
//            - A ✏ pencil button to edit the item's content just for this resume
//            - A position number input to type and jump to a position
//          When dragged, it leaves a transparent ghost and shows a blue line
//          indicator showing where it will land.
// ─────────────────────────────────────────────────────────────

import { useState, useEffect, useRef } from "react"

// GripVertical: the ⠿ drag handle icon
import { GripVertical } from "./GripVertical"

// Pencil: the ✏ edit icon from lucide-react
import { Pencil } from "lucide-react"

export function DragItem({
  item,              // the career item data from the database
  section,           // the parent section { typeId, typeName, items }
  sectionIndex,      // which section this item belongs to (0-based)
  itemIndex,         // this item's position within its section (0-based)
  sections,          // ALL sections (needed to calculate reorder moves)
  setSections,       // function to update the sections array
  draggedItem,       // { sectionIndex, itemIndex } of item currently being dragged
  setDraggedItem,    // function to set which item is being dragged
  saveItemPosition,  // function called after item is moved (currently no-op)
  formatDate,        // helper: "YYYY-MM-DD" → "MM-DD-YYYY"
  handleItemDragEnd, // cleanup from the parent when a drag ends
  isSelected,        // function: is this item's checkbox checked?
  toggleItem,        // function: check/uncheck this item
  onEditOverride,    // function: open the pencil edit modal for this item
  hasOverride        // boolean: does this item have a custom edit saved?
}: any) {

  // editingPosition: text currently typed in the position number input
  const [editingPosition, setEditingPosition] = useState("")

  // editingKey: which position input is being edited right now.
  // Format: "item-{sectionIndex}-{itemIndex}". null = none focused.
  const [editingKey, setEditingKey] = useState<string | null>(null)

  // dropPosition: show a blue line above or below this item while dragging over it.
  // null = no indicator
  const [dropPosition, setDropPosition] = useState<"above" | "below" | null>(null)

  // draggedItemRef: ref copy of draggedItem, updated every render.
  // The dragover event fires 60fps — using a ref avoids triggering re-renders constantly
  // while still always reading the latest dragged item.
  const draggedItemRef = useRef(draggedItem)
  draggedItemRef.current = draggedItem

  // lastMoveRef: remembers the last reorder we applied.
  // Prevents calling setSections multiple times for the same move (reduces jitter).
  const lastMoveRef = useRef<{ fromIndex: number; toIndex: number } | null>(null)

  // ── CLEAR DROP INDICATOR ON DRAG END ────────────────────────────────────
  // When ANY drag finishes globally, hide our drop indicator line.
  useEffect(() => {
    const clear = () => setDropPosition(null)
    window.addEventListener("dragend", clear)
    window.addEventListener("drop", clear)
    return () => {
      window.removeEventListener("dragend", clear)
      window.removeEventListener("drop", clear)
    }
  }, [])

  // content: the item's data fields (role, org, bullets, skills, etc.)
  // ?? {} means: if item.content is null, use empty object to avoid errors
  const content = (item.content ?? {}) as Record<string, unknown>

  // isItemDragging: true when THIS specific item is the one being dragged.
  // Used to show a faded/scaled appearance while dragging.
  const isItemDragging =
    draggedItem?.sectionIndex === sectionIndex && draggedItem?.itemIndex === itemIndex

  // ── validatePosition ──────────────────────────────────────────────────────
  const validatePosition = (position: number, max: number) =>
    position >= 1 && position <= max && !isNaN(position)

  // ── moveItem ──────────────────────────────────────────────────────────────
  // Returns a new sections array with the item at fromIndex moved to toIndex,
  // within this section.
  const moveItem = (fromIndex: number, toIndex: number) => {
    // .map() creates a new array. For our section, make a fresh copy of its items.
    // For all other sections, leave them unchanged.
    const newSections = sections.map((s: any, i: number) =>
      i === sectionIndex ? { ...s, items: [...s.items] } : s
    )
    // Remove the item from its current position
    const [removed] = newSections[sectionIndex].items.splice(fromIndex, 1)
    // Insert it at the new position
    newSections[sectionIndex].items.splice(toIndex, 0, removed)
    return newSections
  }

  // ── handleItemPositionChange ──────────────────────────────────────────────
  // Called when user types a number and presses Enter or unfocuses the input.
  const handleItemPositionChange = (newPosition: number) => {
    if (!validatePosition(newPosition, section.items.length)) return
    const targetIndex = newPosition - 1   // convert from 1-based to 0-based
    const newSections = moveItem(itemIndex, targetIndex)
    setSections(newSections)
    setEditingKey(null)
    saveItemPosition(item.id, targetIndex)
  }

  const handlePositionFocus = (key: string, currentValue: number) => {
    setEditingKey(key)
    setEditingPosition(String(currentValue))
  }

  const handlePositionBlur = () => {
    setEditingKey(null)
    setEditingPosition("")
  }

  // ── handleItemDragOver ────────────────────────────────────────────────────
  // Called continuously while something is dragged over THIS item.
  // Shows the drop indicator and reorders items live.
  const handleItemDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    // stopPropagation: prevent the section's dragover handler from also firing
    e.stopPropagation()

    // Ignore section drags — those are handled by DragSection
    if (e.dataTransfer.types.includes("application/drag-type-section")) return

    const current = draggedItemRef.current
    // Only respond if the drag came from OUR section (not a different section)
    if (!current || current.sectionIndex !== sectionIndex) {
      setDropPosition(null)
      return
    }

    // Determine if mouse is in top or bottom half of this item
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
    const isAbove = e.clientY < rect.top + rect.height / 2
    const newDropPos = isAbove ? "above" : "below"

    // If hovering over ourselves, no indicator
    setDropPosition(current.itemIndex === itemIndex ? null : newDropPos)

    // THROTTLE: only reorder if we moved to a new target slot
    if (current.itemIndex !== itemIndex) {
      const last = lastMoveRef.current
      if (last?.fromIndex === current.itemIndex && last?.toIndex === itemIndex) return
      lastMoveRef.current = { fromIndex: current.itemIndex, toIndex: itemIndex }
      const newSections = moveItem(current.itemIndex, itemIndex)
      setSections(newSections)
      // Update draggedItem so it reflects the item's new position
      setDraggedItem({ sectionIndex, itemIndex })
    }
  }

  // ── handleItemDragLeave ───────────────────────────────────────────────────
  // Hide the indicator when the dragged item leaves this element's area.
  const handleItemDragLeave = (e: React.DragEvent) => {
    if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node)) {
      setDropPosition(null)
    }
  }

  // ── handleLocalDragEnd ────────────────────────────────────────────────────
  // Called when THIS item's drag ends. Cleans up local state and calls parent cleanup.
  const handleLocalDragEnd = (e: React.DragEvent) => {
    setDropPosition(null)
    lastMoveRef.current = null
    handleItemDragEnd(e)
  }

  // ── extractItemContent ────────────────────────────────────────────────────
  // Reads the raw content fields and maps them to standardized display values.
  // Different item types (Work, Education, Project, etc.) store their data differently,
  // so this function normalizes them all into one consistent shape:
  // { title, subtitle, dateString, description, bullets, skills, location, technologies }
  const extractItemContent = (sectionName: string, content: Record<string, unknown>, item: any) => {
    // Start with empty defaults for all fields
    const result = {
      title: "",
      subtitle: "",
      dateString: "",
      description: "",
      bullets: [] as string[],
      skills: [] as string[],
      location: "",
      technologies: [] as string[]
    }

    if (sectionName === "Work Experience") {
      result.title = String(content.role || "")
      result.subtitle = String(content.org || "")
      // formatDate converts "YYYY-MM-DD" → "MM-DD-YYYY"
      const startDate = content.start ? formatDate(String(content.start)) : ""
      const endDate = content.end ? formatDate(String(content.end)) : ""
      result.dateString = startDate ? `${startDate} → ${endDate || "Present"}` : ""
      result.bullets = Array.isArray(content.bullets) ? content.bullets as string[] : []
      result.skills = Array.isArray(content.skills) ? content.skills as string[] : []
      result.technologies = result.skills   // for Work, skills ARE the technologies

    } else if (sectionName === "Education") {
      // Try both "institution" and "school" field names (different users may have filled either)
      result.title = String(content.institution || content.school || "")
      result.subtitle = String(content.degree || content.field || "")
      result.location = String(content.location || "")
      // Try multiple possible field name variations for dates
      const startDate = content.start || content.start_date || content.startDate
      const endDate = content.end || content.end_date || content.endDate || content.graduation_date
      if (startDate) {
        const formattedStart = formatDate(String(startDate))
        const formattedEnd = endDate ? formatDate(String(endDate)) : "Present"
        result.dateString = `${formattedStart} → ${formattedEnd}`
      }
      result.description = String(content.description || "")

    } else if (sectionName === "Project") {
      // For projects, title might be in content.title OR in item.title
      result.title = String(content.title || item.title || "")
      result.subtitle = String(content.org || content.company || "")
      const startDate = content.start || content.start_date
      const endDate = content.end || content.end_date
      if (startDate) {
        const formattedStart = formatDate(String(startDate))
        const formattedEnd = endDate ? formatDate(String(endDate)) : "Present"
        result.dateString = `${formattedStart} → ${formattedEnd}`
      }
      result.description = String(content.description || "")
      result.bullets = Array.isArray(content.bullets) ? content.bullets as string[] : []
      // If no bullets but there's a description, use description as a single bullet
      if (result.bullets.length === 0 && result.description) {
        result.bullets = [result.description]
      }
      result.skills = Array.isArray(content.skills) ? content.skills as string[] : []
      result.technologies = result.skills

    } else if (sectionName === "Skill") {
      result.title = String(content.category || content.title || item.title || "Skill")
      // Skills can be stored as array, comma-separated string, or "items" array
      if (Array.isArray(content.skills)) {
        result.skills = content.skills as string[]
      } else if (typeof content.skills === "string") {
        // "Python, JavaScript, React" → ["Python", "JavaScript", "React"]
        result.skills = content.skills.split(",").map((s: string) => s.trim())
      } else if (Array.isArray(content.items)) {
        result.skills = content.items as string[]
      }
      // Show all skills as a comma-separated subtitle
      result.subtitle = result.skills.join(", ")

    } else if (sectionName === "Link") {
      result.title = String(content.label || content.title || "")
      result.subtitle = String(content.url || "")

    } else {
      // Fallback for unknown types
      result.title = String(content.title || item.title || "Untitled")
      result.subtitle = String(content.subtitle || "")
      result.description = String(content.description || "")
    }

    return result
  }

  // Extract the display content for this item
  const extracted = extractItemContent(section.typeName, content, item)

  // ── RENDER ────────────────────────────────────────────────────────────────
  return (
    // data-item-draggable="true": a marker so DragSection can detect that a click
    // originated inside an item (preventing accidental section drags)
    <div
      data-item-draggable="true"
      onDragOver={handleItemDragOver}
      onDragLeave={handleItemDragLeave}
      onDrop={(e) => { e.preventDefault(); e.stopPropagation(); setDropPosition(null) }}
      className="relative"
    >
      {/* DROP INDICATOR — ABOVE */}
      {dropPosition === "above" && (
        <div className="absolute left-0 right-0 z-10 pointer-events-none flex items-center gap-1" style={{ top: "-5px" }}>
          <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: "var(--accent)" }} />
          <div className="flex-1 h-0.5 rounded-full" style={{ backgroundColor: "var(--accent)" }} />
        </div>
      )}

      {/* THE ITEM ROW */}
      <div
        draggable                            // makes this element draggable
        onDragStart={(e) => {
          // stopPropagation: prevent the section's dragstart from also firing
          e.stopPropagation()
          // Tag this as an ITEM drag (so DragSection ignores it)
          e.dataTransfer.setData("application/drag-type-item", "true")
          e.dataTransfer.effectAllowed = "move"
          setDraggedItem({ sectionIndex, itemIndex })
          lastMoveRef.current = null
        }}
        onDragEnd={handleLocalDragEnd}
        className={`group flex items-start gap-3 p-4 rounded-lg border transition-all duration-150 ${
          // Faded + slightly smaller while dragging
          isItemDragging ? "opacity-40 scale-[0.98]" : "opacity-100"
        }`}
        style={{
          borderColor: isItemDragging ? "var(--accent)" : "var(--grid)",
          backgroundColor: "var(--paper)",
          cursor: "grab",
        }}
      >
        {/* ── LEFT CONTROLS: checkbox + grip icon ───────────────────────── */}
        <div className="flex items-start gap-2 shrink-0">
          {/* CHECKBOX — checked = item is included in the resume */}
          <input
            type="checkbox"
            checked={!!isSelected(item.id)}
            onChange={(e) => {
              e.stopPropagation()
              toggleItem(item.id, item.item_type_id)
            }}
            onClick={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            onDragStart={(e) => e.preventDefault()}  // checkbox itself shouldn't trigger drag
            draggable={false}
            className="w-5 h-5 rounded border-gray-300 text-[#8b4513] focus:ring-[#8b4513] cursor-pointer mt-1"
            aria-label="Select item for resume"
          />
          {/* GRIP ICON — faded by default, visible on hover */}
          {/* group-hover: changes opacity when the parent div (.group) is hovered */}
          <div className="mt-1 opacity-40 group-hover:opacity-100 transition-opacity">
            <GripVertical className="w-4 h-4 shrink-0" style={{ color: "var(--ink-light)" }} />
          </div>
        </div>

        {/* ── ITEM CONTENT ──────────────────────────────────────────────── */}
        <div className="flex-1 min-w-0 space-y-2">

          {/* Title and subtitle */}
          <div>
            <div className="font-medium" style={{ color: "var(--ink)" }}>{extracted.title}</div>
            {extracted.subtitle && (
              <div className="text-sm" style={{ color: "var(--ink-fade)" }}>{extracted.subtitle}</div>
            )}
          </div>

          {/* Date range and location */}
          {(extracted.dateString || extracted.location) && (
            <div className="flex flex-wrap items-center gap-3 text-xs">
              {extracted.dateString && (
                <span style={{ color: "var(--ink-light)" }}>{extracted.dateString}</span>
              )}
              {extracted.location && (
                // • separator between date and location
                <span style={{ color: "var(--ink-light)" }}>• {extracted.location}</span>
              )}
            </div>
          )}

          {/* Bullet points */}
          {extracted.bullets.length > 0 && (
            <ul className="text-sm space-y-1 pl-4" style={{ color: "var(--ink)" }}>
              {extracted.bullets.map((bullet: string, idx: number) => (
                <li key={idx} className="flex items-start">
                  <span className="mr-2" style={{ color: "var(--ink-light)" }}>•</span>
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>
          )}

          {/* Plain description — only shown if no bullets */}
          {extracted.description && extracted.bullets.length === 0 && (
            <div className="text-sm" style={{ color: "var(--ink)" }}>{extracted.description}</div>
          )}

          {/* Skill/technology tags */}
          {(extracted.skills.length > 0 || extracted.technologies.length > 0) && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {/* Prefer technologies over skills (they're the same for Work items) */}
              {(extracted.technologies.length > 0 ? extracted.technologies : extracted.skills).map(
                (tech: string, idx: number) => (
                  // Each skill shown as a small colored pill/badge
                  <span
                    key={idx}
                    className="px-2.5 py-1 text-xs font-medium rounded-full border"
                    style={{
                      backgroundColor: "var(--accent)",
                      color: "var(--paper)",
                      borderColor: "var(--accent-hover)",
                    }}
                  >
                    {tech}
                  </span>
                )
              )}
            </div>
          )}
        </div>

        {/* ── RIGHT CONTROLS: pencil button + position input ────────────── */}
        {/* onMouseDown stops clicks from bubbling up to the drag handler */}
        <div className="flex items-center gap-2 shrink-0" onMouseDown={(e) => e.stopPropagation()}>

          {/* PENCIL BUTTON — opens override modal to edit content for this resume only */}
          <button
            onClick={(e) => {
              e.stopPropagation()
              onEditOverride?.(item)   // "?." = safe call, does nothing if onEditOverride is undefined
            }}
            onMouseDown={(e) => e.stopPropagation()}
            onDragStart={(e) => e.preventDefault()}
            draggable={false}
            className="relative p-1.5 rounded-md border transition-colors cursor-pointer"
            style={{
              // If there's a custom edit, highlight the button in accent color
              borderColor: hasOverride ? "var(--accent)" : "var(--grid)",
              color: hasOverride ? "var(--accent)" : "var(--ink-light)",
              backgroundColor: "var(--paper)"
            }}
            aria-label="Edit item for this resume"
            title={hasOverride ? "Edited for this resume (click to modify)" : "Edit for this resume"}
          >
            <Pencil className="w-3.5 h-3.5" />
            {/* Small dot indicator on the pencil button when there's an active override */}
            {hasOverride && (
              <span
                className="absolute -top-1 -right-1 w-2 h-2 rounded-full"
                style={{ backgroundColor: "var(--accent)" }}
              />
            )}
          </button>

          {/* POSITION LABEL */}
          <label className="text-xs" style={{ color: "var(--ink-light)" }}>#</label>

          {/* POSITION NUMBER INPUT */}
          <input
            type="text"
            value={
              editingKey === `item-${sectionIndex}-${itemIndex}`
                ? editingPosition           // show typed value while focused
                : itemIndex + 1             // show current position otherwise
            }
            onFocus={() => handlePositionFocus(`item-${sectionIndex}-${itemIndex}`, itemIndex + 1)}
            onChange={(e) => setEditingPosition(e.target.value)}
            onBlur={(e) => {
              handlePositionBlur()
              const val = parseInt(e.target.value)
              if (!isNaN(val)) handleItemPositionChange(val)
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                const val = parseInt(editingPosition)
                if (!isNaN(val)) handleItemPositionChange(val)
                e.currentTarget.blur()
              }
            }}
            onClick={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            onDragStart={(e) => e.preventDefault()}
            draggable={false}
            className="w-14 px-2 py-1 text-xs border rounded text-center focus:outline-none cursor-text"
            style={{
              borderColor: "var(--grid)",
              color: "var(--ink)",
              backgroundColor: "var(--paper)",
            }}
          />
        </div>
      </div>

      {/* DROP INDICATOR — BELOW */}
      {dropPosition === "below" && (
        <div className="absolute left-0 right-0 z-10 pointer-events-none flex items-center gap-1" style={{ bottom: "-5px" }}>
          <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: "var(--accent)" }} />
          <div className="flex-1 h-0.5 rounded-full" style={{ backgroundColor: "var(--accent)" }} />
        </div>
      )}
    </div>
  )
}
