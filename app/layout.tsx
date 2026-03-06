// ─────────────────────────────────────────────────────────────
// FILE: app/layout.tsx
// SPRINT 1 — Auth UI
//
// GOAL: Every page in the app needs the same header with Sign In /
// Sign Up buttons (when logged out) or nav links (when logged in).
//
// HOW: Next.js runs this file as a wrapper around every page.
// Whatever is rendered here appears on every route automatically.
// I wrapped everything in Clerk's <ClerkProvider> so auth state
// is available everywhere, and set up the header navigation.
// ─────────────────────────────────────────────────────────────

import { type Metadata } from "next"
import { ClerkProvider, SignInButton, SignUpButton, SignedIn, SignedOut, UserButton } from "@clerk/nextjs"
import { Inter, Geist_Mono, Crimson_Pro } from "next/font/google"
import Link from "next/link"
import { Toaster } from "react-hot-toast"
import "./globals.css"

// ── Font loading ────────────────────────────────────────────
// Next.js loads these from Google Fonts at build time (no runtime CDN request).
// Each font gets a CSS variable name so globals.css can reference it as
// var(--font-inter) and var(--font-crimson-pro).
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
})
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
})
const crimsonPro = Crimson_Pro({
  variable: "--font-crimson-pro",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
})

// Metadata appears in the browser tab title and search engine results
export const metadata: Metadata = {
  title: "Vitae",
  description: "Resume Version Control app",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode  // children = whatever page the user navigated to
}>) {
  return (
    // ── SPRINT 1 GOAL: ClerkProvider wraps everything ──────────
    // This makes Clerk's auth state (isSignedIn, userId, etc.)
    // available to every component in the app. Without this,
    // <SignedIn>, <SignedOut>, and useAuth() wouldn't work.
    <ClerkProvider>
      <html lang='en'>
        {/* Font variables are injected here so every element can use them */}
        <body className={`${inter.variable} ${geistMono.variable} ${crimsonPro.variable} antialiased`}>

          {/* ── SPRINT 1 GOAL: The header that appears on every page ── */}
          {/* position: absolute so it overlays the page content (the page
              background starts at the very top, the header floats above it) */}
          <header className='absolute top-0 left-0 right-0 z-50 px-8 py-6 border-b'>
            <div className='w-full flex justify-between items-center'>

              {/* Left side — logo links back to landing page */}
              <div className='flex items-center gap-6'>
                <Link href='/' className='logo flex items-center'>
                  <h2>Vitae</h2>
                </Link>
              </div>

              {/* Right side — different buttons depending on auth state */}
              <div className='flex items-center gap-4'>

                {/* ── SPRINT 1 GOAL: Show Sign In / Sign Up when NOT logged in ── */}
                {/* <SignedOut> is a Clerk component — only renders its children
                    when the user is NOT authenticated */}
                <SignedOut>
                  <Link href='/auth/sign-in' className='flex items-center'>
                    <button className='btn-secondary rounded-lg'>Sign In</button>
                  </Link>
                  <Link href='/auth/sign-up' className='flex items-center'>
                    <button className='btn-primary rounded-lg'>Sign Up</button>
                  </Link>
                </SignedOut>

                {/* Show nav links when logged in */}
                {/* <SignedIn> only renders when the user IS authenticated */}
                <SignedIn>
                  <Link href='/home' className='flex items-center'>
                    <button className='btn-nav'>Career History</button>
                  </Link>
                  <Link href='/resume' className='flex items-center'>
                    <button className='btn-nav'>Resume Builder</button>
                  </Link>
                  <Link href='/versions' className='flex items-center'>
                    <button className='btn-nav'>Version History</button>
                  </Link>
                  {/* Clerk's built-in user avatar + dropdown for sign out / profile */}
                  <UserButton showName />
                </SignedIn>
              </div>
            </div>
          </header>

          {/* This is where the actual page content renders */}
          {children}

          {/* Toast notification system — shows success/error popups.
              Positioned at top-center, styled to match Vitae's design. */}
          <Toaster
            position="top-center"
            toastOptions={{
              duration: 3000,
              style: {
                background: 'var(--paper)',
                color: 'var(--ink)',
                border: '1px solid var(--grid)',
                borderRadius: 'var(--radius-soft)',
                fontFamily: 'var(--font-sans)',
              },
              success: {
                iconTheme: { primary: '#008000', secondary: 'var(--paper)' },
              },
              error: {
                style: { border: '1px solid #dc2626' },
                iconTheme: { primary: '#dc2626', secondary: 'var(--paper)' },
              },
            }}
          />
        </body>
      </html>
    </ClerkProvider>
  )
}
