// ─────────────────────────────────────────────────────────────
// FILE: lib/canon/components/cards/shared.tsx
// SPRINT 2 — Checkbox Selection Feature
//
// GOAL: Every card type (Work, Education, Project, etc.) needs to
// accept the same checkbox props. This file defines the TypeScript
// contract that all cards must follow.
//
// HOW: Added two optional fields to CardProps:
//   selected?: boolean  — is this item currently checked?
//   onToggle?: () => void — what to call when the checkbox is clicked
//
// Making them OPTIONAL (the ? mark) means the Career History page
// can reuse the exact same cards WITHOUT checkboxes — they just
// don't pass selected/onToggle and no checkbox appears.
// ─────────────────────────────────────────────────────────────

import type { ReactNode } from "react"
import type { CanonItem } from "@/lib/types"

// ── SPRINT 2 GOAL: CardProps includes checkbox fields ─────────
// Every card file (WorkCard, EducationCard, etc.) imports this type.
// By adding selected and onToggle here, they all get checkbox
// support automatically without duplicating the type definition.
export type CardProps = {
  item: CanonItem<unknown>   // the career item data from the database
  onEdit: () => void         // called when Edit button is clicked
  onDelete: () => void       // called when Delete button is clicked
  selected?: boolean         // ← SPRINT 2: is this item checked?
  onToggle?: () => void      // ← SPRINT 2: called when checkbox is clicked
}

// ── Shared utility functions used by all card types ───────────

// Converts "2024-01-15" (database format) to "01-15-2024" (display format)
export function formatDate(dateStr: string | undefined | null): string {
  if (!dateStr) return ""
  const [year, month, day] = dateStr.split("-")
  return `${month}-${day}-${year}`
}

// Extracts bullet points from a content object.
// The bullets field can be an array or a newline-separated string
// depending on how it was entered — this normalizes both formats.
export function getBullets(content: Record<string, unknown>): string[] {
  const raw = content.bullets

  if (Array.isArray(raw)) {
    return raw.map((bullet) => String(bullet).trim()).filter(Boolean)
  }

  if (typeof raw === "string") {
    return raw.split("\n").map((line) => line.trim()).filter(Boolean)
  }

  return []
}

// Renders a bullet list as JSX — used by WorkCard, ProjectCard, etc.
export function renderBulletList(bullets: string[]): ReactNode {
  if (bullets.length === 0) return undefined

  return (
    <ul className="card-text mt-2 list-disc pl-4 space-y-0.5">
      {bullets.map((bullet, index) => (
        <li key={`${index}-${bullet}`}>{bullet}</li>
      ))}
    </ul>
  )
}

// The Edit and Delete buttons that appear in every card's bottom-right corner
export function CardActions({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) {
  return (
    <div className="flex gap-2 shrink-0">
      {/* card-action-edit and card-action-delete are styled in globals.css */}
      <button onClick={onEdit} className="card-action-edit">Edit</button>
      <button onClick={onDelete} className="card-action-delete">Delete</button>
    </div>
  )
}
