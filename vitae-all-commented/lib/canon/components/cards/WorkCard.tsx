// ─────────────────────────────────────────────────────────────
// FILE: lib/canon/components/cards/WorkCard.tsx
// PURPOSE: Renders a single Work Experience career item as a card.
//          It pulls the job title, company, dates, bullet points, and skills
//          from the item's content and passes them to the base Card component.
// ─────────────────────────────────────────────────────────────

// Import the Briefcase icon from the lucide-react icon library
// This is the little icon shown in the top-left of the card
import { Briefcase } from "lucide-react"

// Import the base Card component (the frame/layout all cards share)
import { Card } from "./Card"

// Import shared helpers and the CardProps type
import { formatDate, getBullets, renderBulletList, type CardProps } from "./shared"

// WorkCard accepts the standard CardProps (item, onEdit, onDelete, selected, onToggle)
export function WorkCard({ item, onEdit, onDelete, selected, onToggle }: CardProps) {

  // item.content is typed as "unknown" so we cast it to a key-value object.
  // "as Record<string, unknown>" means: treat it as a dictionary of string keys
  // and unknown values. This lets us safely access c.role, c.org, etc.
  // ?? {} means: if content is null/undefined, use an empty object instead
  const c = (item.content ?? {}) as Record<string, unknown>

  // Extract bullet points from the content using our shared helper
  const bullets = getBullets(c)

  // Extract skills array — cast to string[] (array of strings)
  // ?? [] means: if skills is missing, use empty array
  const skills = (c.skills as string[]) ?? []

  // Build the "body" JSX — what goes below the title/subtitle in the card.
  // This includes bullet points and skill tags.
  const body = (
    <>
      {/* Render bullet points as a <ul> list */}
      {renderBulletList(bullets)}

      {/* Only show skills section if there are skills */}
      {skills.length > 0 && (
        // flex-wrap: tags wrap to next line if they don't fit. gap-1.5: spacing between tags
        <div className="flex flex-wrap gap-1.5 mt-2">
          {skills.map((s, i) => (
            // card-token: CSS class in globals.css for the small skill pill/badge style
            <span key={i} className="card-token">
              {s}
            </span>
          ))}
        </div>
      )}
    </>
  )

  // Render the base Card with all the work-experience-specific content plugged in
  return (
    <Card
      // The briefcase icon with the accent color (brown/burnt orange from CSS variable)
      icon={<Briefcase className="w-5 h-5 text-(--accent)" />}
      // Title: job role. String() converts to string in case it's not already.
      // || "Untitled": fallback if role is missing
      title={String(c.role || "Untitled")}
      // Subtitle: company name
      subtitle={String(c.org || "")}
      // Meta: date range like "01-2022 → Present"
      // c.end is null if still employed there (shows "Present")
      meta={`${formatDate(c.start as string)} → ${c.end ? formatDate(c.end as string) : "Present"}`}
      body={body}
      onEdit={onEdit}
      onDelete={onDelete}
      selected={selected}
      onToggle={onToggle}
    />
  )
}
