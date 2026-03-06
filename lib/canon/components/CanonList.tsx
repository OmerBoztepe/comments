// ─────────────────────────────────────────────────────────────
// FILE: lib/canon/components/CanonList.tsx
// SPRINT 2 — Checkbox Selection Feature
//
// GOAL: Wire up the checkbox system so each card knows whether it's
// checked and what to do when clicked.
//
// HOW: CanonList receives isSelected and toggleItem as optional props
// from its parent (resume-client.tsx). For each item it renders,
// it calculates whether that specific item is selected, and passes
// both the boolean and the toggle function down to the card.
//
// On the Career History page, isSelected and toggleItem are NOT passed,
// so cards render without checkboxes — same components, different context.
// ─────────────────────────────────────────────────────────────

"use client"

import type { CanonItem, ItemType } from "@/lib/types"
import { WorkCard } from "./cards/WorkCard"
import { EducationCard } from "./cards/EducationCard"
import { ProjectCard } from "./cards/ProjectCard"
import { SkillCard } from "./cards/SkillCard"
import { LinkCard } from "./cards/LinkCard"
import { MiscCard } from "./cards/MiscCard"

type Props = {
  items: CanonItem<unknown>[]
  itemTypes: ItemType[]
  onEdit: (item: CanonItem<unknown>) => void
  onDelete: (id: string) => void | Promise<void>
  // ── SPRINT 2 GOAL: Optional checkbox props ─────────────────
  // Optional (?) so Career History page can use CanonList without them
  isSelected?: (id: string) => boolean       // from useWorkingState
  toggleItem?: (id: string, typeId: string) => void  // from useWorkingState
}

export function CanonList({ items, itemTypes, onEdit, onDelete, isSelected, toggleItem }: Props) {

  // Helper: look up the display name for a type ID
  const getTypeName = (typeId: string) =>
    itemTypes.find((t) => t.id === typeId)?.display_name ?? "Unknown"

  const renderItem = (item: CanonItem<unknown>) => {
    const typeName = getTypeName(item.item_type_id)
    const handleEdit = () => onEdit(item)
    const handleDelete = () => onDelete(item.id)

    // ── SPRINT 2 GOAL: Calculate checkbox state for this item ──
    // isSelected(item.id) returns true/false from useWorkingState's list.
    // If isSelected wasn't passed (Career History page), default to false.
    const selected = isSelected ? isSelected(item.id) : false

    // handleToggle calls toggleItem with BOTH the item id AND its type id.
    // The type id is needed so toggleItem knows which section to update.
    // If toggleItem wasn't passed, handleToggle is undefined → no checkbox.
    const handleToggle = toggleItem
      ? () => toggleItem(item.id, item.item_type_id)
      : undefined

    // Route to the correct card component based on item type
    switch (typeName) {
      case "Work Experience":
        return <WorkCard item={item} onEdit={handleEdit} onDelete={handleDelete} selected={selected} onToggle={handleToggle} />
      case "Education":
        return <EducationCard item={item} onEdit={handleEdit} onDelete={handleDelete} selected={selected} onToggle={handleToggle} />
      case "Project":
        return <ProjectCard item={item} onEdit={handleEdit} onDelete={handleDelete} selected={selected} onToggle={handleToggle} />
      case "Skill":
        return <SkillCard item={item} onEdit={handleEdit} onDelete={handleDelete} selected={selected} onToggle={handleToggle} />
      case "Link":
        return <LinkCard item={item} onEdit={handleEdit} onDelete={handleDelete} selected={selected} onToggle={handleToggle} />
      default:
        return <MiscCard item={item} typeName={typeName} onEdit={handleEdit} onDelete={handleDelete} selected={selected} onToggle={handleToggle} />
    }
  }

  if (items.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="text-(--ink-fade) mb-4 text-lg">No items yet</div>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {items.map((item) => (
        <div key={item.id}>{renderItem(item)}</div>
      ))}
    </div>
  )
}
