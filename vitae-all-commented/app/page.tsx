// ─────────────────────────────────────────────────────────────
// FILE: app/page.tsx
// PURPOSE: This is the Landing Page — the first thing visitors see at vitae.tools.
//          It explains what Vitae is, why it exists, and invites users to sign up.
// ─────────────────────────────────────────────────────────────

// "use client" tells Next.js: "this file runs in the browser, not on the server."
// It's required here because we import SignUpButton from Clerk, which needs the browser.
// Without this, Next.js would try to run this on the server and crash.
"use client"

// Import SignUpButton from Clerk.
// Note: This import exists here but isn't actually used in the JSX below —
// the "Get Started" button uses a plain Link instead. This import is a leftover.
import { SignUpButton } from "@clerk/nextjs"

// Import Link for internal navigation.
import Link from "next/link"

// The default export is the Page component — what's shown at the "/" route (homepage).
export default function Page() {
  return (
    // "page-container" is a CSS class in globals.css.
    // It sets up the full-page layout with proper height and overflow handling.
    <div className='page-container'>

      {/* Soft gradient background — purely decorative, defined in globals.css */}
      <div className='page-bg-gradient'></div>

      {/* Second decorative layer — adds a subtle color accent, defined in globals.css */}
      <div className='page-accent-light'></div>

      {/* Main content — sits on top of the background layers.
          "relative z-10" ensures it's visually above the background elements. */}
      <div className='relative z-10'>

        {/* ── HERO SECTION ──────────────────────────────────────────── */}
        {/* "hero-section" centers content in the middle of the screen.
            This is the main "above the fold" section users see first. */}
        <div className='hero-section'>
          {/* Limits width and centers content.
              max-w-3xl = maximum width of ~768px (not too wide on large screens).
              mx-auto = center horizontally using automatic margins. */}
          <div className='w-full max-w-3xl mx-auto'>

            {/* The giant "Vitae" title at the center of the hero.
                hero-title is defined in globals.css with large size, serif font, etc. */}
            <h1 className='hero-title'>Vitae</h1>

            {/* Subtitle below the title — explains it's for resume version control */}
            <p className='hero-subtitle'>Resume Version Control</p>

            {/* Short one-liner description */}
            <p className='hero-description'>Manage your career and resumes all in one place.</p>

            {/* Button row — uses flex to lay out buttons side by side, centered */}
            <div className='flex items-center justify-center gap-4'>
              {/* "Get Started" navigates to the sign-up page when clicked.
                  Link prevents a full page reload. */}
              <Link href='/auth/sign-up'>
                {/* btn-primary: our filled blue button style from globals.css */}
                <button className='btn-primary'>Get Started</button>
              </Link>
            </div>

          </div>
        </div>

        {/* ── WHY VITAE SECTION ─────────────────────────────────────── */}
        {/* "content-section" is a CSS class in globals.css for content blocks.
            "py-8" adds vertical padding (top and bottom). */}
        <div className='content-section py-8'>
          {/* Section heading — section-title is styled in globals.css */}
          <h2 className='section-title'>Why Vitae?</h2>
          {/* Body text explaining the problem Vitae solves.
              section-text is a CSS class for readable paragraph styling. */}
          <p className='section-text'>
            Tailoring resumes for different positions (robotics vs. web development vs. embedded systems) is tedious, messy, and error-prone. People maintain
            multiple Word documents, lose track of which version they sent where, and spend hours manually rewriting the same experiences for different
            audiences.
          </p>
        </div>

        {/* ── WHAT YOU GET SECTION ──────────────────────────────────── */}
        <div className='content-section py-8'>
          <h2 className='section-title'>What You Get</h2>
          {/* mb-6: margin below this paragraph before the list starts */}
          <p className='section-text mb-6'>A resume builder that combines:</p>
          {/* Unordered list of features.
              space-y-3: adds vertical spacing between list items.
              text-lg text-gray-600: medium-large text, gray color. */}
          <ul className='space-y-3 text-lg text-gray-600'>
            {/* Each list item uses flex to put a bullet dot and text side by side */}
            <li className='flex items-start gap-3'>
              {/* Custom bullet — a blue dot using a span element.
                  mt-1 nudges it down slightly to align with the text baseline. */}
              <span className='text-blue-600 font-semibold mt-1'>•</span>
              <span>Modern editor with professional typesetting</span>
            </li>
            <li className='flex items-start gap-3'>
              <span className='text-blue-600 font-semibold mt-1'>•</span>
              <span>Automatic version control for every change made</span>
            </li>
            <li className='flex items-start gap-3'>
              <span className='text-blue-600 font-semibold mt-1'>•</span>
              <span>AI that tailors your resume for each job</span>
            </li>
          </ul>
        </div>

        {/* ── HOW IT WORKS SECTION ──────────────────────────────────── */}
        <div className='content-section py-8'>
          <h2 className='section-title'>How It Works</h2>
          <p className='section-text'>
            {/* &apos; is the HTML entity for an apostrophe (').
                In JSX, you can't write a raw apostrophe inside text without escaping it
                because JSX is XML-like and raw quotes can confuse the parser. */}
            Once you sign up, save your complete career history. This becomes your canonical record. Every change you make automatically creates a
            working commit (no staging required). When you&apos;re ready, name your commit to finalize a version. Branch your resume for different
            industries and let AI help tailor each one.
          </p>
        </div>

        {/* ── FOOTER ─────────────────────────────────────────────────── */}
        {/* Simple footer at the bottom of the page.
            border-t: adds a top border line.
            border-gray-200: light gray color.
            py-8: vertical padding.
            The footer is empty — it just creates a visual bottom spacing. */}
        <footer className='border-t border-gray-200 py-8'></footer>

      </div>
    </div>
  )
}
