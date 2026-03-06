// ─────────────────────────────────────────────────────────────
// FILE: lib/canon/components/cards/WorkCard.tsx
// SPRINT 2 — Checkbox Selection Feature
//
// GOAL: Pass the checkbox props (selected, onToggle) through to
// the base Card component so work experience items get checkboxes.
//
// HOW: WorkCard's job is to extract work-specific fields from the
// raw item data (role, org, dates, bullets, skills) and format them
// for display. It then renders the base Card with that formatted data.
// I added selected and onToggle to the props it accepts and passes through.
// ─────────────────────────────────────────────────────────────

import { Briefcase } from "lucide-react"
import { Card } from "./Card"
import { formatDate, getBullets, renderBulletList, type CardProps } from "./shared"

// CardProps (imported from shared.tsx) already includes selected and onToggle
// after the Sprint 2 update, so we get them automatically here.
export function WorkCard({ item, onEdit, onDelete, selected, onToggle }: CardProps) {
  // Extract the work-specific fields from the raw content object
  const c = (item.content ?? {}) as Record<string, unknown>
  const bullets = getBullets(c)
  const skills = (c.skills as string[]) ?? []

  // The body section: bullet points + skill tags
  const body = (
    <>
      {renderBulletList(bullets)}
      {skills.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-2">
          {skills.map((s, i) => (
            // .card-token is defined in globals.css — small pill/badge style
            <span key={i} className="card-token">{s}</span>
          ))}
        </div>
      )}
    </>
  )

  // Pass everything to the base Card, including the checkbox props
  return (
    <Card
      icon={<Briefcase className="w-5 h-5 text-(--accent)" />}
      title={String(c.role || "Untitled")}
      subtitle={String(c.org || "")}
      meta={`${formatDate(c.start as string)} → ${c.end ? formatDate(c.end as string) : "Present"}`}
      body={body}
      onEdit={onEdit}
      onDelete={onDelete}
      selected={selected}    // ← SPRINT 2: pass through to Card's checkbox
      onToggle={onToggle}    // ← SPRINT 2: pass through to Card's checkbox
    />
  )
}
