// ─────────────────────────────────────────────────────────────
// FILE: lib/canon/components/cards/shared.tsx
// PURPOSE: Shared helper code used by ALL card types (WorkCard, EducationCard, etc.).
//          Contains:
//          - The CardProps type (what every card needs as input)
//          - formatDate: converts date format from YYYY-MM-DD to MM-DD-YYYY
//          - getBullets: safely extracts bullet points from content
//          - renderBulletList: turns bullet strings into an HTML list
//          - CardActions: the Edit and Delete buttons rendered in every card
// ─────────────────────────────────────────────────────────────

// ReactNode: anything React can render (text, JSX, null, etc.)
import type { ReactNode } from "react"

// CanonItem: our main data type for a career item (defined in lib/types.ts)
import type { CanonItem } from "@/lib/types"

// ── CardProps ─────────────────────────────────────────────────────────────
// The standard set of props every specific card type (WorkCard, EducationCard, etc.) accepts.
// All cards share this same interface so the parent component (CanonList) can treat them uniformly.
export type CardProps = {
  item: CanonItem<unknown>   // the full career item data from the database
  onEdit: () => void         // called when user clicks Edit button
  onDelete: () => void       // called when user clicks Delete button
  selected?: boolean         // is this item checked for the resume? (optional)
  onToggle?: () => void      // called when user clicks the checkbox (optional)
}

// ── formatDate ────────────────────────────────────────────────────────────
// Converts a date string from "YYYY-MM-DD" (how it's stored in the database)
// to "MM-DD-YYYY" (how Americans typically read dates).
// Example: "2022-01-15" → "01-15-2022"
export function formatDate(dateStr: string | undefined | null): string {
  // If no date was provided (null or undefined), return empty string
  if (!dateStr) return ""
  // Split the date string on "-" to get three parts
  // "2022-01-15".split("-") → ["2022", "01", "15"]
  const [year, month, day] = dateStr.split("-")
  // Reassemble in MM-DD-YYYY order
  return `${month}-${day}-${year}`
}

// ── getBullets ────────────────────────────────────────────────────────────
// Extracts bullet point strings from an item's content.
// The content might store bullets in different ways (array or newline-separated string),
// so this function handles both cases safely.
export function getBullets(content: Record<string, unknown>): string[] {
  const raw = content.bullets  // get the bullets field (might be an array, a string, or missing)

  // Case 1: bullets is already an array (the normal case)
  if (Array.isArray(raw)) {
    // .map(String) converts each element to a string
    // .trim() removes leading/trailing whitespace
    // .filter(Boolean) removes any empty strings
    return raw.map((bullet) => String(bullet).trim()).filter(Boolean)
  }

  // Case 2: bullets is a single string with newlines between them
  if (typeof raw === "string") {
    return raw
      .split("\n")             // split on newline characters
      .map((line) => line.trim()) // trim each line
      .filter(Boolean)          // remove empty lines
  }

  // Case 3: no bullets at all
  return []
}

// ── renderBulletList ──────────────────────────────────────────────────────
// Turns an array of bullet strings into an HTML unordered list (<ul>).
// Returns undefined if there are no bullets (React won't render undefined).
export function renderBulletList(bullets: string[]): ReactNode {
  // If no bullets, render nothing at all
  if (bullets.length === 0) return undefined

  return (
    // card-text: our CSS class for the text style
    // list-disc: show actual bullet dots (•)
    // pl-4: indent the list. space-y-0.5: tiny vertical spacing between items
    <ul className="card-text mt-2 list-disc pl-4 space-y-0.5">
      {bullets.map((bullet, index) => (
        // key: React needs a unique identifier for each list item
        // We use index + bullet text together to make it more unique
        <li key={`${index}-${bullet}`}>{bullet}</li>
      ))}
    </ul>
  )
}

// ── CardActions ───────────────────────────────────────────────────────────
// The Edit and Delete buttons that appear on every card.
// Extracted into its own component so all card types use identical buttons.
export function CardActions({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) {
  return (
    // flex: side by side. gap-2: space between buttons. shrink-0: don't shrink
    <div className="flex gap-2 shrink-0">
      {/* card-action-edit and card-action-delete: CSS classes from globals.css */}
      <button onClick={onEdit} className="card-action-edit">
        Edit
      </button>
      <button onClick={onDelete} className="card-action-delete">
        Delete
      </button>
    </div>
  )
}
