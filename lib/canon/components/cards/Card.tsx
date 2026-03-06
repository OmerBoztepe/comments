// ─────────────────────────────────────────────────────────────
// FILE: lib/canon/components/cards/Card.tsx
// SPRINT 2 — Checkbox Selection Feature
//
// GOAL: Add a checkbox to the left side of every career item card.
//
// HOW: This is the BASE card shell that all card types use.
// I added the checkbox UI here so every card type gets it for free —
// WorkCard, EducationCard, ProjectCard all render through this.
//
// The checkbox only appears if onToggle is passed in. When the
// Career History page renders cards (no selection), it doesn't
// pass onToggle, so no checkbox appears there.
// ─────────────────────────────────────────────────────────────

import type { ReactNode } from "react"
import { CardActions } from "./shared"

type CardProps = {
  icon: ReactNode
  title: ReactNode
  subtitle?: ReactNode
  meta?: string
  body?: ReactNode
  onEdit: () => void
  onDelete: () => void
  selected?: boolean      // ← SPRINT 2: is this item currently checked?
  onToggle?: () => void   // ← SPRINT 2: called when checkbox is clicked
}

export function Card({ icon, title, subtitle, meta, body, onEdit, onDelete, selected, onToggle }: CardProps) {
  return (
    // .card is defined in globals.css — gives the paper background, border, hover effect
    <div className="card">
      <div className="flex gap-4">

        {/* ── SPRINT 2 GOAL: The checkbox ───────────────────────
            Only rendered if onToggle was passed in (i.e. we're in the
            Resume Builder, not the Career History page).

            e.stopPropagation() prevents the click from bubbling up to
            any parent drag-and-drop handlers — otherwise clicking the
            checkbox might accidentally start a drag. */}
        {onToggle && (
          <div className="flex items-start pt-3" onClick={(e) => e.stopPropagation()}>
            <input
              type="checkbox"
              checked={!!selected}           // !! converts undefined → false
              onChange={(e) => {
                e.stopPropagation()
                onToggle()                   // calls toggleItem in useWorkingState
              }}
              className="w-5 h-5 rounded border-gray-300 text-[#8b4513] focus:ring-[#8b4513] cursor-pointer"
              aria-label="Select item for resume"
            />
          </div>
        )}

        {/* Icon square — e.g. briefcase icon for work items */}
        <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center shrink-0 border border-gray-200">
          {icon}
        </div>

        {/* Card content — title, subtitle, dates, body */}
        <div className="flex-1 min-w-0">
          <div className="flex justify-between items-start gap-4">
            <div className="min-w-0">
              <h4 className="card-title">{title}</h4>
              {subtitle && <p className="card-text">{subtitle}</p>}
              {meta && <p className="card-text text-xs mt-0.5">{meta}</p>}
            </div>
            {/* Edit and Delete buttons (defined in shared.tsx) */}
            <CardActions onEdit={onEdit} onDelete={onDelete} />
          </div>
          {body}
        </div>
      </div>
    </div>
  )
}
