// ─────────────────────────────────────────────────────────────
// FILE: lib/canon/components/cards/Card.tsx
// PURPOSE: The base card component — a reusable "frame" that all career item
//          cards (WorkCard, EducationCard, etc.) use.
//          It handles the layout: icon + title + subtitle + body + edit/delete buttons.
//          Specific card types (WorkCard etc.) just plug their content into this frame.
// ─────────────────────────────────────────────────────────────

// ReactNode is a TypeScript type meaning "anything React can render"
// (text, JSX elements, arrays of elements, etc.)
import type { ReactNode } from "react"

// Import the CardActions component (the Edit and Delete buttons)
import { CardActions } from "./shared"

// Define what props (inputs) this Card component accepts
type CardProps = {
  icon: ReactNode       // the little icon in the top-left (e.g. a briefcase icon)
  title: ReactNode      // the main title text (e.g. "Software Engineer")
  subtitle?: ReactNode  // optional line below title (e.g. "Tech Corp") — "?" = optional
  meta?: string         // optional small text (e.g. date range "01-2022 → 01-2024")
  body?: ReactNode      // optional extra content (bullet points, skill tags, etc.)
  onEdit: () => void    // function to call when Edit is clicked
  onDelete: () => void  // function to call when Delete is clicked
  selected?: boolean    // whether the checkbox should be checked
  onToggle?: () => void // function to call when checkbox is clicked (optional)
}

export function Card({ icon, title, subtitle, meta, body, onEdit, onDelete, selected, onToggle }: CardProps) {
  return (
    // "card" is a CSS class in globals.css — gives the white background, border, rounded corners
    <div className="card">
      {/* flex: lay out children side by side. gap-4: space between them */}
      <div className="flex gap-4">

        {/* { } is an empty JSX expression — it does nothing, just a leftover placeholder */}
        { }

        {/* CHECKBOX — only shown if onToggle was provided */}
        {onToggle && (
          // items-start pt-3: align to top with a bit of top padding
          // onClick stopPropagation: prevent clicking the checkbox from also
          // triggering a click on the parent card element
          <div className="flex items-start pt-3" onClick={(e) => e.stopPropagation()}>
            <input
              type="checkbox"
              // !! converts any value to true/false (!! undefined = false, !! true = true)
              checked={!!selected}
              onChange={(e) => {
                // stopPropagation: don't let the change event bubble up to parent elements
                e.stopPropagation()
                onToggle()  // call the toggle function when the checkbox changes
              }}
              // Styling: w-5 h-5 = 20x20px, rounded = rounded corners
              // text-[#8b4513]: the checkmark color (brown/accent color)
              // focus:ring-[#8b4513]: focus ring color when tabbing to the checkbox
              className="w-5 h-5 rounded border-gray-300 text-[#8b4513] focus:ring-[#8b4513] cursor-pointer"
              // aria-label: accessible description for screen readers
              aria-label="Select item for resume"
            />
          </div>
        )}

        {/* ICON BOX — the little square with the icon inside */}
        {/* w-10 h-10: 40x40px square. shrink-0: don't shrink when space is tight */}
        <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center shrink-0 border border-gray-200">
          {icon}
        </div>

        {/* MAIN CONTENT — fills remaining space */}
        {/* flex-1: take up all remaining horizontal space. min-w-0: allow text to truncate */}
        <div className="flex-1 min-w-0">

          {/* TOP ROW: title on the left, edit/delete buttons on the right */}
          {/* justify-between: push title left and buttons right. gap-4: space between them */}
          <div className="flex justify-between items-start gap-4">

            {/* TITLE SECTION */}
            <div className="min-w-0">
              {/* card-title: CSS class from globals.css for the main heading style */}
              <h4 className="card-title">{title}</h4>
              {/* Only render subtitle if it was provided */}
              {subtitle && <p className="card-text">{subtitle}</p>}
              {/* Only render meta if it was provided. text-xs = extra small font */}
              {meta && <p className="card-text text-xs mt-0.5">{meta}</p>}
            </div>

            {/* EDIT / DELETE BUTTONS — imported from shared.tsx */}
            <CardActions onEdit={onEdit} onDelete={onDelete} />
          </div>

          {/* BODY — extra content like bullet points and skill tags */}
          {/* Only rendered if body was provided */}
          {body}
        </div>
      </div>
    </div>
  )
}
