// ─────────────────────────────────────────────────────────────
// FILE: app/auth/sign-in/[[...sign-in]]/page.tsx
// SPRINT 1 — Auth UI
//
// GOAL: Give users a sign-in page that looks like Vitae (not like
// Clerk's default dark theme).
//
// HOW: Clerk gives us a pre-built <SignIn> form. We don't write
// any login logic ourselves — Clerk handles passwords, OAuth,
// sessions, etc. Our only job here is to:
//   1. Wrap it in Vitae's page layout (grid background, hero section)
//   2. Pass an `appearance` object to Clerk so it uses our colors/fonts
// ─────────────────────────────────────────────────────────────

import { SignIn } from "@clerk/nextjs"
import Link from "next/link"

export default function Page() {
  return (
    // page-container = the grid-paper background defined in globals.css
    <div className='page-container'>
      <div className='page-bg-gradient'></div>
      <div className='page-accent-light'></div>

      <div className='relative z-10'>
        {/* hero-section centers content vertically/horizontally on the page */}
        <div className='hero-section'>
          <div className='w-full max-w-md'>

            {/* ── SPRINT 1 GOAL: Vitae branding above the Clerk form ── */}
            {/* Clicking the title navigates back to the landing page */}
            <Link href='/'>
              <h1
                className='text-5xl font-semibold text-center mb-2 text-gray-900 cursor-pointer hover:opacity-80 transition-opacity'
                style={{ textAlign: "center", marginLeft: "-50px" }}
              >
                Vitae
              </h1>
            </Link>
            <p className='text-center text-gray-600 mb-8' style={{ textAlign: "center", marginLeft: "-50px" }}>
              Resume Version Control
            </p>

            {/* ── SPRINT 1 GOAL: The Clerk sign-in form, restyled ──────
                routing='path' tells Clerk this form lives at /auth/sign-in.
                forceRedirectUrl='/home' sends the user to /home after login.

                The `appearance` object is how we override Clerk's default styles:
                - elements: maps Clerk's internal CSS class names to our own classes
                  (e.g. formButtonPrimary → btn-primary from globals.css)
                - variables: overrides Clerk's color/radius tokens
                Without this, Clerk would render a blue/dark themed form. */}
            <SignIn
              routing='path'
              path='/auth/sign-in'
              signUpUrl='/auth/sign-up'
              forceRedirectUrl='/home'
              appearance={{
                layout: {
                  socialButtonsPlacement: "top",
                  socialButtonsVariant: "blockButton",
                },
                elements: {
                  rootBox: "w-full",
                  card: "bg-white shadow-lg rounded-3xl border border-gray-200 p-8",
                  headerTitle: "hidden",
                  headerSubtitle: "text-gray-600 text-center mb-6",
                  // btn-secondary and btn-primary are our custom classes from globals.css
                  socialButtonsBlockButton: "btn-secondary mb-3 w-full text-base",
                  socialButtonsBlockButtonText: "font-medium",
                  dividerLine: "bg-gray-300",
                  dividerText: "text-gray-500",
                  formButtonPrimary: "btn-primary w-full",
                  formFieldInput: "rounded-xl border-gray-300 focus:border-blue-500 focus:ring-blue-500 px-4 py-3 text-base",
                  formFieldLabel: "text-gray-700 font-medium mb-2",
                  footerActionLink: "text-blue-600 font-medium hover:text-blue-700",
                  identityPreviewText: "text-gray-700",
                  identityPreviewEditButton: "text-blue-600",
                  formHeaderTitle: "text-2xl font-semibold text-gray-900 text-center mb-2",
                  formHeaderSubtitle: "text-gray-600 text-center mb-6",
                },
                variables: {
                  colorPrimary: "#3b82f6",
                  colorBackground: "#ffffff",
                  colorText: "#111827",
                  colorTextSecondary: "#4b5563",
                  borderRadius: "1rem",
                },
              }}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
