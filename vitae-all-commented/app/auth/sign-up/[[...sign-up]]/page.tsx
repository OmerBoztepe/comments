// ─────────────────────────────────────────────────────────────
// FILE: app/auth/sign-up/[[...sign-up]]/page.tsx
// PURPOSE: This is the Sign Up page — almost identical to the Sign In page
//          but uses Clerk's SignUp component instead of SignIn.
//          New users land here to create their account.
// ─────────────────────────────────────────────────────────────

// Import the SignUp component from Clerk (instead of SignIn).
// Same idea as sign-in — Clerk handles all the account creation logic.
import { SignUp } from "@clerk/nextjs"

// Import Link for clickable navigation without full page reloads.
import Link from "next/link"

// Export the Page component as the default export for this file.
export default function Page() {
  return (
    // Same full-page container as sign-in — consistent look across both pages.
    <div className='page-container'>

      {/* Decorative gradient background layer — same as sign-in page. */}
      <div className='page-bg-gradient'></div>

      {/* Second decorative background layer — same as sign-in page. */}
      <div className='page-accent-light'></div>

      {/* Content layer that sits on top of the background.
          z-10 ensures it's visually in front of the background divs. */}
      <div className='relative z-10'>

        {/* Centers the content vertically and horizontally. */}
        <div className='hero-section'>

          {/* Limits width so the form doesn't stretch too wide on large screens. */}
          <div className='w-full max-w-md'>

            {/* Clicking "Vitae" goes back to the homepage — same as sign-in. */}
            <Link href='/'>
              {/* Same "Vitae" title styling as on the sign-in page.
                  marginLeft: "-50px" compensates for Clerk's internal padding
                  so the title appears visually centered above the form. */}
              <h1
                className='text-5xl font-semibold text-center mb-2 text-gray-900 cursor-pointer hover:opacity-80 transition-opacity'
                style={{ textAlign: "center", marginLeft: "-50px" }}
              >
                Vitae
              </h1>
            </Link>

            {/* Same subtitle as sign-in page — keeps both pages consistent. */}
            <p className='text-center text-gray-600 mb-8' style={{ textAlign: "center", marginLeft: "-50px" }}>
              Resume Version Control
            </p>

            {/* The actual Clerk sign-up form component.
                Clerk handles name, email, password, verification email, etc.
                We just configure how it looks and where to redirect. */}
            <SignUp
              // routing='path': use URL-based routing (standard for Next.js apps)
              routing='path'

              // path='/auth/sign-up': tells Clerk its own URL location
              path='/auth/sign-up'

              // signInUrl: where to send users who click "Already have an account?"
              // Note: this is signInUrl (not signUpUrl like on the sign-in page)
              signInUrl='/auth/sign-in'

              // After successful sign-up, redirect user to the home page
              forceRedirectUrl='/home'

              // appearance: same visual customization as the sign-in page.
              // We copy the exact same settings so both pages look identical.
              appearance={{
                layout: {
                  // Social buttons (Google, etc.) appear at the top
                  socialButtonsPlacement: "top",
                  // Display as full-width block buttons
                  socialButtonsVariant: "blockButton",
                },
                elements: {
                  // Full-width wrapper
                  rootBox: "w-full",
                  // White card with shadow and rounded corners
                  card: "bg-white shadow-lg rounded-3xl border border-gray-200 p-8",
                  // Hide Clerk's default title (we have "Vitae" above)
                  headerTitle: "hidden",
                  headerSubtitle: "text-gray-600 text-center mb-6",
                  // Style the "Continue with Google" etc. buttons
                  socialButtonsBlockButton: "btn-secondary mb-3 w-full text-base",
                  socialButtonsBlockButtonText: "font-medium",
                  // The horizontal "or" divider line
                  dividerLine: "bg-gray-300",
                  dividerText: "text-gray-500",
                  // The main action button ("Continue", "Sign up") — uses our blue button style
                  formButtonPrimary: "btn-primary w-full",
                  // Input fields — rounded, blue focus state
                  formFieldInput: "rounded-xl border-gray-300 focus:border-blue-500 focus:ring-blue-500 px-4 py-3 text-base",
                  // Field labels ("First name", "Email address", etc.)
                  formFieldLabel: "text-gray-700 font-medium mb-2",
                  // "Sign in" link at the bottom — blue
                  footerActionLink: "text-blue-600 font-medium hover:text-blue-700",
                  identityPreviewText: "text-gray-700",
                  identityPreviewEditButton: "text-blue-600",
                  formHeaderTitle: "text-2xl font-semibold text-gray-900 text-center mb-2",
                  formHeaderSubtitle: "text-gray-600 text-center mb-6",
                },
                variables: {
                  // Same theme colors as sign-in — blue accent, white background, dark text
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
