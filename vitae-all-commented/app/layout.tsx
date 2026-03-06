// ─────────────────────────────────────────────────────────────
// FILE: app/layout.tsx
// PURPOSE: This is the "wrapper" that surrounds EVERY page in the app.
//          Think of it like a picture frame — all pages are the picture inside.
//          It provides the header (navigation bar) that appears on every page,
//          the font settings for the whole app, and the notification toast system.
// ─────────────────────────────────────────────────────────────

// "Metadata" is a TypeScript type — it describes what shape the metadata object must have.
// We use it to get type safety when defining page title and description.
import { type Metadata } from "next"

// Import several components from Clerk:
// - ClerkProvider: wraps the whole app so Clerk auth works everywhere
// - SignInButton / SignUpButton: buttons that trigger login/signup
// - SignedIn: only renders its children if the user IS logged in
// - SignedOut: only renders its children if the user is NOT logged in
// - UserButton: the avatar/profile button shown when logged in
import { ClerkProvider, SignInButton, SignUpButton, SignedIn, SignedOut, UserButton } from "@clerk/nextjs"

// Import three Google fonts from Next.js's built-in font system.
// Next.js automatically downloads and optimizes these fonts.
// - Inter: clean modern sans-serif, used for body/UI text
// - Geist_Mono: monospace font (like code editor style), for code-like elements
// - Crimson_Pro: an elegant serif font, used for the "Vitae" logo
import { Inter, Geist_Mono, Crimson_Pro } from "next/font/google"

// Import the Link component for internal navigation (no page reload).
import Link from "next/link"

// Import Toaster from react-hot-toast.
// This is a library that shows small pop-up notification messages
// (like "Saved successfully!" or "Error: something went wrong").
import { Toaster } from "react-hot-toast"

// Import our global CSS file.
// This file applies styles to the entire app — button classes, background styles, etc.
import "./globals.css"

// Set up the Inter font and assign it to a CSS variable called "--font-inter".
// CSS variables allow us to reference this font anywhere in our CSS.
// "subsets: ['latin']" means only load the Latin alphabet characters (smaller file size).
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
})

// Set up the Geist Mono font — assigned to "--font-geist-mono".
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
})

// Set up the Crimson Pro font — assigned to "--font-crimson-pro".
// "weight" specifies which font weights to load (400=normal, 500=medium, 600=semibold, 700=bold).
// "display: 'swap'" means: show the fallback font first, swap to Crimson Pro when it loads
// (prevents invisible text while the font downloads).
const crimsonPro = Crimson_Pro({
  variable: "--font-crimson-pro",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
})

// "metadata" is a Next.js special export.
// Next.js reads this and sets the browser tab title and search engine description.
export const metadata: Metadata = {
  // This is what appears in the browser tab
  title: "Vitae",
  // This is the description search engines see
  description: "Resume Version Control app",
}

// RootLayout is the main wrapper component.
// Every page in the app gets rendered INSIDE this component.
// "children" is the current page being shown (home page, sign-in page, etc.)
// The TypeScript type "Readonly<{ children: React.ReactNode }>" means:
//   - children is required, must be something React can render
//   - Readonly means we can't accidentally modify the children prop
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    // ClerkProvider wraps everything so Clerk's auth state is available everywhere.
    // Without this, nothing that uses Clerk (SignedIn, UserButton, etc.) would work.
    <ClerkProvider>

      {/* The <html> element — the root of all HTML. lang='en' tells browsers this is English. */}
      <html lang='en'>

        {/* <body> is the visible part of the page.
            We apply the three font CSS variables here so they're available everywhere.
            "antialiased" is a Tailwind class that smooths out font rendering on screens. */}
        <body className={`${inter.variable} ${geistMono.variable} ${crimsonPro.variable} antialiased`}>

          {/* ── HEADER / NAVIGATION BAR ─────────────────────────────── */}
          {/* "absolute" positions the header relative to its parent (the page).
              "top-0 left-0 right-0": pinned to the very top, stretching full width.
              "z-50": sits on top of everything else visually (very high layer).
              "px-8 py-6": horizontal and vertical padding.
              "border-b": a thin border line along the bottom of the header. */}
          <header className='absolute top-0 left-0 right-0 z-50 px-8 py-6 border-b'>

            {/* Inner container: stretches full width, uses flexbox to push
                logo left and nav buttons right. */}
            <div className='w-full flex justify-between items-center'>

              {/* ── LEFT SIDE: Logo ───────────────────────────── */}
              <div className='flex items-center gap-6'>
                {/* Clicking the logo takes you to the homepage.
                    "logo" is a CSS class in globals.css that styles it with the Crimson Pro font. */}
                <Link href='/' className='logo flex items-center'>
                  {/* The <h2> makes "Vitae" appear in heading size.
                      The "logo" class on the parent Link applies the serif font styling. */}
                  <h2>Vitae</h2>
                </Link>
              </div>

              {/* ── RIGHT SIDE: Navigation Buttons ────────────── */}
              <div className='flex items-center gap-4'>

                {/* SignedOut: this block is ONLY shown when the user is NOT logged in.
                    Logged-out users see Sign In and Sign Up buttons. */}
                <SignedOut>
                  <Link href='/auth/sign-in' className='flex items-center'>
                    {/* btn-secondary: our outlined/white button style from globals.css */}
                    <button className='btn-secondary rounded-lg'>Sign In</button>
                  </Link>
                  <Link href='/auth/sign-up' className='flex items-center'>
                    {/* btn-primary: our filled/blue button style from globals.css */}
                    <button className='btn-primary rounded-lg'>Sign Up</button>
                  </Link>
                </SignedOut>

                {/* SignedIn: this block is ONLY shown when the user IS logged in.
                    Logged-in users see navigation links to the main pages of the app. */}
                <SignedIn>
                  {/* Link to the Career History page */}
                  <Link href='/home' className='flex items-center'>
                    {/* btn-nav is a CSS class in globals.css — a subtle navigation button style */}
                    <button className='btn-nav'>Career History</button>
                  </Link>
                  {/* Link to the Resume Builder page */}
                  <Link href='/resume' className='flex items-center'>
                    <button className='btn-nav'>Resume Builder</button>
                  </Link>
                  {/* Link to the Version History page */}
                  <Link href='/versions' className='flex items-center'>
                    <button className='btn-nav'>Version History</button>
                  </Link>
                  {/* Clerk's built-in user avatar button.
                      Shows the user's profile picture and a dropdown to sign out.
                      showName: also displays the user's name next to the avatar. */}
                  <UserButton showName />
                </SignedIn>

              </div>
            </div>
          </header>

          {/* "children" is where the actual page content goes.
              For example, when you're on /home, the home page component renders here. */}
          {children}

          {/* ── TOAST NOTIFICATION SYSTEM ───────────────────────────── */}
          {/* Toaster is the container that shows pop-up notifications.
              It listens for toast() calls anywhere in the app and displays them. */}
          <Toaster
            // position: where notifications appear on screen
            position="top-center"
            // toastOptions: customize the visual style of all notifications
            toastOptions={{
              // duration: how many milliseconds before the notification disappears (3 seconds)
              duration: 3000,
              // style: the base appearance of all toast notifications
              style: {
                // Use CSS variables from globals.css — paper background, ink text, grid border
                background: 'var(--paper)',
                color: 'var(--ink)',
                border: '1px solid var(--grid)',
                borderRadius: 'var(--radius-soft)',
                fontFamily: 'var(--font-sans)',
              },
              // success: extra styling for success notifications (green checkmark)
              success: {
                iconTheme: {
                  primary: '#008000',       // green icon
                  secondary: 'var(--paper)', // white/paper icon background
                },
              },
              // error: extra styling for error notifications (red X)
              error: {
                style: {
                  border: '1px solid #dc2626', // red border for errors
                },
                iconTheme: {
                  primary: '#dc2626',        // red icon
                  secondary: 'var(--paper)',  // paper background
                },
              },
            }}
          />

        </body>
      </html>
    </ClerkProvider>
  )
}
