// ─────────────────────────────────────────────────────────────
// FILE: app/auth/sign-in/[[...sign-in]]/page.tsx
// PURPOSE: This is the Sign In page users see when they want to log in.
//          It wraps Clerk's ready-made sign-in form with Vitae's own styling.
// ─────────────────────────────────────────────────────────────

// Import the SignIn component from Clerk.
// Clerk is a third-party service that handles login/signup for us.
// We don't write the login logic ourselves — Clerk does it. We just display their component.
import { SignIn } from "@clerk/nextjs"

// Import the Link component from Next.js.
// Link is like a smarter version of a regular HTML <a> tag.
// It navigates between pages in our app without doing a full browser reload.
import Link from "next/link"

// This defines and exports the Page component — the actual sign-in page.
// "export default" means: "this is the main thing this file provides."
// "function Page()" means: "this is a function that returns what to display on screen."
export default function Page() {
  // Everything inside "return (...)" is what gets shown in the browser.
  return (
    // Outer wrapper div. The className "page-container" is a CSS class
    // defined in globals.css — it sets up the full-page layout.
    <div className='page-container'>

      {/* This div creates the soft gradient background behind everything.
          It's purely decorative. The CSS class is in globals.css. */}
      <div className='page-bg-gradient'></div>

      {/* Another decorative background layer — adds a subtle light accent.
          Also purely visual, defined in globals.css. */}
      <div className='page-accent-light'></div>

      {/* This div sits ON TOP of the background layers.
          "relative" means it can be positioned precisely.
          "z-10" means it layers above the background divs (higher number = in front). */}
      <div className='relative z-10'>

        {/* "hero-section" is a CSS class that centers content vertically
            and horizontally on the page. Defined in globals.css. */}
        <div className='hero-section'>

          {/* This div limits the width of the content to a medium size (max-w-md).
              Without this, the sign-in form would stretch too wide on big screens. */}
          <div className='w-full max-w-md'>

            {/* {} in JSX is used for JavaScript expressions or comments.
                This one is empty — it's just a leftover placeholder, does nothing. */}
            {}

            {/* Link wraps the h1 title so clicking "Vitae" takes you back to the homepage ("/"). */}
            <Link href='/'>
              {/* This is the big "Vitae" title at the top of the sign-in page.
                  - text-5xl: very large font size
                  - font-semibold: semi-bold weight (between normal and bold)
                  - text-center: centered horizontally
                  - mb-2: small margin below (spacing)
                  - text-gray-900: very dark gray, almost black
                  - cursor-pointer: shows a hand cursor on hover (tells user it's clickable)
                  - hover:opacity-80: slightly fades when hovered (visual feedback)
                  - transition-opacity: makes the fade smooth instead of instant
                  - style={{ marginLeft: "-50px" }}: nudges it left to visually center 
                    it relative to the Clerk form below (Clerk form has built-in padding) */}
              <h1
                className='text-5xl font-semibold text-center mb-2 text-gray-900 cursor-pointer hover:opacity-80 transition-opacity'
                style={{ textAlign: "center", marginLeft: "-50px" }}
              >
                Vitae
              </h1>
            </Link>

            {/* Subtitle text below the title. 
                - text-center: centered
                - text-gray-600: medium gray color
                - mb-8: larger margin below to push the Clerk form down a bit
                - Same marginLeft offset as the title above for visual alignment */}
            <p className='text-center text-gray-600 mb-8' style={{ textAlign: "center", marginLeft: "-50px" }}>
              Resume Version Control
            </p>

            {/* This is the actual Clerk sign-in form component.
                Clerk renders the username/password fields, Google login button, etc.
                We're not building that ourselves — we're just configuring how it looks. */}
            <SignIn
              // routing='path' tells Clerk to use the URL path for navigation
              // (as opposed to hash-based routing). This is the standard way in Next.js.
              routing='path'

              // path='/auth/sign-in' tells Clerk: "you live at this URL."
              // Clerk needs to know its own URL to set up redirects correctly.
              path='/auth/sign-in'

              // signUpUrl tells Clerk where to send users who click "Don't have an account?"
              signUpUrl='/auth/sign-up'

              // forceRedirectUrl tells Clerk: after a successful login, send the user here.
              forceRedirectUrl='/home'

              // The "appearance" prop is how we customize Clerk's visual design.
              // Without this, Clerk uses its default dark theme which doesn't match our site.
              appearance={{

                // "layout" controls structural/placement settings.
                layout: {
                  // Put the social login buttons (e.g. "Continue with Google") at the top.
                  socialButtonsPlacement: "top",
                  // Display social buttons as full-width blocks (not small icons).
                  socialButtonsVariant: "blockButton",
                },

                // "elements" lets us apply our own CSS classes to specific parts of Clerk's UI.
                // Think of it as: "find this Clerk element, apply this class to it."
                elements: {
                  // rootBox: the outermost wrapper — make it full width
                  rootBox: "w-full",
                  // card: the white box that contains the form
                  // - bg-white: white background
                  // - shadow-lg: drop shadow to make it "float"
                  // - rounded-3xl: very rounded corners
                  // - border border-gray-200: thin light gray border
                  // - p-8: padding inside the card
                  card: "bg-white shadow-lg rounded-3xl border border-gray-200 p-8",
                  // headerTitle: Clerk normally shows a title like "Sign in". We hide it
                  // because we already have our own "Vitae" title above.
                  headerTitle: "hidden",
                  // headerSubtitle: Clerk's subtitle text — centered and gray
                  headerSubtitle: "text-gray-600 text-center mb-6",
                  // socialButtonsBlockButton: the "Continue with Google" style buttons
                  // btn-secondary is our own CSS class (defined in globals.css)
                  socialButtonsBlockButton: "btn-secondary mb-3 w-full text-base",
                  // The text inside social buttons — semi-bold
                  socialButtonsBlockButtonText: "font-medium",
                  // The horizontal line between social buttons and the email form
                  dividerLine: "bg-gray-300",
                  // The "or" text in the middle of that line
                  dividerText: "text-gray-500",
                  // The main submit button ("Sign in") — uses our btn-primary class
                  formButtonPrimary: "btn-primary w-full",
                  // The input fields (email, password)
                  // - rounded-xl: rounded corners
                  // - border-gray-300: light gray border
                  // - focus:border-blue-500: border turns blue when user clicks into it
                  // - focus:ring-blue-500: blue glow around field when focused
                  // - px-4 py-3: padding inside the input
                  formFieldInput: "rounded-xl border-gray-300 focus:border-blue-500 focus:ring-blue-500 px-4 py-3 text-base",
                  // The labels above input fields ("Email address", "Password")
                  formFieldLabel: "text-gray-700 font-medium mb-2",
                  // Links like "Forgot password?" — blue color, bold, darker on hover
                  footerActionLink: "text-blue-600 font-medium hover:text-blue-700",
                  // Text showing the user's identity (email) when reviewing login
                  identityPreviewText: "text-gray-700",
                  // Button to edit identity — blue
                  identityPreviewEditButton: "text-blue-600",
                  // Title inside subsections of the form (like "Enter your password")
                  formHeaderTitle: "text-2xl font-semibold text-gray-900 text-center mb-2",
                  // Subtitle inside subsections
                  formHeaderSubtitle: "text-gray-600 text-center mb-6",
                },

                // "variables" sets global theme values that Clerk uses throughout the form.
                // These override Clerk's default dark theme.
                variables: {
                  // Primary color: blue — used for buttons, focus rings, links
                  colorPrimary: "#3b82f6",
                  // Background: white
                  colorBackground: "#ffffff",
                  // Main text: very dark gray (almost black)
                  colorText: "#111827",
                  // Secondary text: medium gray (used for labels, hints)
                  colorTextSecondary: "#4b5563",
                  // Corner rounding applied globally inside the Clerk form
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
