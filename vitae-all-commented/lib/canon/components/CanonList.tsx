// ─────────────────────────────────────────────────────────────
// FILE: lib/canon/components/CanonList.tsx
// PURPOSE: Renders a list of career items (work experience, education, etc.).
//          For each item, it figures out what TYPE it is and renders the
//          correct card component for that type.
//          Also passes down checkbox props so items can be selected for the resume.
// ─────────────────────────────────────────────────────────────
"use client"

// Import the TypeScript types for our data shapes
import type { CanonItem, ItemType } from "@/lib/types"

// Import a different card component for each type of career item.
// Each card knows how to display its specific type of content.
import { WorkCard } from "./cards/WorkCard"
import { EducationCard } from "./cards/EducationCard"
import { ProjectCard } from "./cards/ProjectCard"
import { SkillCard } from "./cards/SkillCard"
import { LinkCard } from "./cards/LinkCard"
import { MiscCard } from "./cards/MiscCard"   // fallback for unknown types

// Import the working state hook (used to check if an item is selected)
// Note: this import exists but the component actually receives isSelected/toggleItem
// as props from the parent — this import may be unused here
import { useWorkingState } from "@/lib/working-state/useWorkingState"

// Props: the inputs this component needs from its parent
type Props = {
  items: CanonItem<unknown>[]          // list of career items to display
  itemTypes: ItemType[]                // the type definitions (names, IDs)
  onEdit: (item: CanonItem<unknown>) => void     // called when user clicks Edit on a card
  onDelete: (id: string) => void | Promise<void> // called when user clicks Delete on a card
  // These two are optional (?) — they're only passed when we want checkboxes
  isSelected?: (id: string) => boolean           // is this item currently checked?
  toggleItem?: (id: string, typeId: string) => void  // check/uncheck this item
}

export function CanonList({ items, itemTypes, onEdit, onDelete, isSelected, toggleItem }: Props) {

  // Helper function: given a type ID, find its human-readable name.
  // Example: "type_work_123" → "Work Experience"
  // ?? "Unknown" means: if no match is found, use "Unknown" as default
  const getTypeName = (typeId: string) => itemTypes.find((t) => t.id === typeId)?.display_name ?? "Unknown"

  // For each item, decide which card component to render.
  // This is like a sorting machine — it looks at the type name and picks the right card.
  const renderItem = (item: CanonItem<unknown>) => {
    const typeName = getTypeName(item.item_type_id)

    // Create wrapper functions so we don't pass the full item object to each handler
    const handleEdit = () => onEdit(item)
    const handleDelete = () => onDelete(item.id)

    // Calculate whether this specific item is checked.
    // If isSelected was not passed in (undefined), default to false (not selected).
    const selected = isSelected ? isSelected(item.id) : false

    // Create a toggle handler for this specific item.
    // If toggleItem was not passed in, handleToggle is undefined (no checkbox shown).
    const handleToggle = toggleItem ? () => toggleItem(item.id, item.item_type_id) : undefined

    // switch/case: like a series of if/else but cleaner for matching a value.
    // Based on the type name, return the appropriate card.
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
      // "default" handles any type not listed above
      default:
        // MiscCard also needs the typeName so it can display the type label
        return <MiscCard item={item} typeName={typeName} onEdit={handleEdit} onDelete={handleDelete} selected={selected} onToggle={handleToggle} />
    }
  }

  // If there are no items, show a "nothing here yet" message
  if (items.length === 0) {
    return (
      <div className="text-center py-12">
        {/* text-(--ink-fade): uses a CSS variable for a faded/light text color */}
        <div className="text-(--ink-fade) mb-4 text-lg">No items yet</div>
      </div>
    )
  }

  // Render all items as a vertical list.
  // space-y-3: adds vertical spacing between each item.
  // .map() goes through every item and renders it.
  // key={item.id}: React needs a unique key for each item in a list.
  return (
    <div className="space-y-3">
      {items.map((item) => (
        <div key={item.id}>{renderItem(item)}</div>
      ))}
    </div>
  )
}
