// ─────────────────────────────────────────────────────────────
// FILE: jest.setup.js
// PURPOSE: This file runs automatically before EVERY test file.
//          It sets up the "fake world" that tests live in.
//          Real tests can't use real Clerk auth or a real database —
//          this file replaces those real things with fake versions (called "mocks")
//          so tests are fast, isolated, and predictable.
// ─────────────────────────────────────────────────────────────

// Import testing-library's custom matchers (extra expect() functions).
// Without this, we couldn't use things like:
//   expect(element).toBeInTheDocument()
//   expect(element).toHaveTextContent('hello')
// These don't exist in plain Jest — this import adds them.
import '@testing-library/jest-dom'

// Import "config" from the dotenv library.
// dotenv reads .env files (files with secret keys like API keys)
// and loads them into process.env so our code can access them.
import { config } from 'dotenv'

// Import "resolve" from Node.js's built-in path module.
// resolve() creates an absolute file path from pieces.
// Example: resolve('/home/user', 'project', '.env.local') → '/home/user/project/.env.local'
import { resolve } from 'path'

// Load environment variables from .env.local (the preferred secrets file).
// process.cwd() returns the current working directory (the project root).
// "quiet: true" suppresses error messages if the file doesn't exist
// (it's okay if .env.local doesn't exist — we fall back to .env below).
config({ path: resolve(process.cwd(), '.env.local'), quiet: true })

// Load environment variables from .env as a fallback.
// If .env.local doesn't exist, .env will be used instead.
config({ path: resolve(process.cwd(), '.env'), quiet: true })

// Set fallback values for environment variables that might not exist in CI environments.
// process.env is a global object that holds all environment variables.
// We're saying: "use whatever is already set, or just leave it as-is."
// These are here in case the .env files above didn't provide them.
process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
process.env.CLERK_SECRET_KEY = process.env.CLERK_SECRET_KEY
process.env.API_URL = process.env.API_URL
process.env.DATABASE_URL = process.env.DATABASE_URL

// ── MOCK: Next.js Router ──────────────────────────────────────────────────
// jest.mock() replaces a real module with a fake one for all tests.
// Our components use Next.js navigation hooks (useRouter, usePathname, etc.)
// but in tests there's no real browser URL to navigate — so we fake it.
jest.mock('next/navigation', () => ({
  // useRouter: returns a fake router object with mock functions.
  // jest.fn() creates a fake function that records when/how it was called
  // but doesn't actually do anything.
  useRouter() {
    return {
      push: jest.fn(),     // fake navigation to a new page
      replace: jest.fn(),  // fake replace current page in history
      prefetch: jest.fn(), // fake prefetching a route
      back: jest.fn(),     // fake going back
      pathname: '/',       // fake current URL path
      query: {},           // fake URL query parameters
      asPath: '/',         // fake full URL path
    }
  },
  // usePathname: returns a fake current URL path
  usePathname() {
    return '/'
  },
  // useSearchParams: returns an empty URLSearchParams object (no query params)
  useSearchParams() {
    return new URLSearchParams()
  },
}))

// ── MOCK: Clerk Authentication ────────────────────────────────────────────
// Our components use Clerk for login. In tests, we can't actually log in —
// so we replace Clerk's real components and hooks with fake versions.
jest.mock('@clerk/nextjs', () => ({
  // useAuth: a hook that returns auth status.
  // We fake it as: "not loaded, not signed in, no user ID."
  // jest.fn(() => ...) means: "this function, when called, returns this value."
  useAuth: jest.fn(() => ({
    isLoaded: true,      // Clerk has finished loading (not still fetching)
    isSignedIn: false,   // User is not signed in
    userId: null,        // No user ID
  })),
  // useUser: a hook that returns the current user's data.
  useUser: jest.fn(() => ({
    isLoaded: true,
    isSignedIn: false,
    user: null,          // No user object
  })),
  // SignIn: instead of Clerk's real sign-in form, render a simple div.
  // This prevents tests from needing to interact with a complex third-party form.
  SignIn: () => <div data-testid="clerk-signin">Mock SignIn</div>,
  // SignUp: same — a simple placeholder div.
  SignUp: () => <div data-testid="clerk-signup">Mock SignUp</div>,
  // UserButton: the profile avatar button — replaced with a simple div.
  UserButton: () => <div data-testid="clerk-user-button">Mock UserButton</div>,
  // ClerkProvider: the wrapper that normally enables auth across the app.
  // In tests, it just renders its children directly without any auth magic.
  ClerkProvider: ({ children }) => <div>{children}</div>,
}))

// ── MOCK: window.matchMedia ───────────────────────────────────────────────
// matchMedia is a browser API for responsive design (checking screen size).
// jsdom (our fake browser) doesn't implement matchMedia, so without this mock,
// any component that uses matchMedia would crash in tests.
if (typeof window !== "undefined") {
  Object.defineProperty(window, "matchMedia", {
    writable: true, // allows it to be replaced if needed
    // We replace it with a jest.fn() that returns a fake media query object.
    value: jest.fn().mockImplementation((query) => ({
      matches: false,        // always pretend the media query doesn't match
      media: query,          // echo back the query string
      onchange: null,        // no change handler
      addListener: jest.fn(),    // fake old-style listener (deprecated but some libs use it)
      removeListener: jest.fn(), // fake remove listener
      addEventListener: jest.fn(),    // fake modern listener
      removeEventListener: jest.fn(), // fake remove modern listener
      dispatchEvent: jest.fn(),       // fake event dispatch
    })),
  })
}

// ── MOCK: IntersectionObserver ────────────────────────────────────────────
// IntersectionObserver is a browser API for detecting when elements scroll into view.
// jsdom doesn't implement it, so we provide a fake class to prevent crashes.
// "global" means we're setting it on the global object (same as window in browsers).
global.IntersectionObserver = class IntersectionObserver {
  constructor() {}   // constructor does nothing
  disconnect() {}    // fake disconnect method
  observe() {}       // fake observe method (called to start watching an element)
  unobserve() {}     // fake unobserve method
  takeRecords() {
    return []        // fake method that returns an empty array
  }
}

// ── OPTIONAL: Suppress console errors ────────────────────────────────────
// The lines below are commented out. If uncommented, they would suppress
// certain React warning messages during tests to keep output clean.
// They're left here as a helpful reference in case you want cleaner test output.
// const originalError = console.error
// beforeAll(() => {
//   console.error = (...args) => {
//     if (
//       typeof args[0] === 'string' &&
//       args[0].includes('Warning: ReactDOM.render')
//     ) {
//       return
//     }
//     originalError.call(console, ...args)
//   }
// })
// 
// afterAll(() => {
//   console.error = originalError
// })
