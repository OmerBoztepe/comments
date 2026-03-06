// ─────────────────────────────────────────────────────────────
// FILE: jest.setup.js
// SPRINT 1 — Testing Infrastructure
//
// GOAL: Tests need to run without a real browser, real login system,
// or real Next.js server. This file builds the "fake world" that
// every test runs inside.
//
// HOW: Jest runs this file ONCE before each test file. It:
//   1. Fakes out Clerk so tests don't need real authentication
//   2. Fakes out Next.js router so tests don't need a browser URL
//   3. Fakes browser APIs that jsdom doesn't implement
// ─────────────────────────────────────────────────────────────

import '@testing-library/jest-dom'  // Adds matchers like .toBeInTheDocument()
import { config } from 'dotenv'
import { resolve } from 'path'

// Load environment variables from .env.local or .env
// These files are gitignored, so they won't be committed with secrets
config({ path: resolve(process.cwd(), '.env.local'), quiet: true })
config({ path: resolve(process.cwd(), '.env'), quiet: true })

// Pass through real env values if available (e.g. in CI), or leave undefined
process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
process.env.CLERK_SECRET_KEY = process.env.CLERK_SECRET_KEY
process.env.API_URL = process.env.API_URL
process.env.DATABASE_URL = process.env.DATABASE_URL

// ── SPRINT 1 GOAL: Fake the Next.js router ────────────────────
// Tests don't have a real browser URL. Without this mock, any
// component that calls useRouter() or usePathname() would crash.
// We replace them with simple fake functions that return fixed values.
jest.mock('next/navigation', () => ({
  useRouter() {
    return {
      push: jest.fn(),     // jest.fn() = a fake function that records calls
      replace: jest.fn(),
      prefetch: jest.fn(),
      back: jest.fn(),
      pathname: '/',
      query: {},
      asPath: '/',
    }
  },
  usePathname() { return '/' },
  useSearchParams() { return new URLSearchParams() },
}))

// ── SPRINT 1 GOAL: Fake Clerk authentication ──────────────────
// Tests can't log in with a real Clerk account. Without this mock,
// any component that imports from @clerk/nextjs would try to make
// real network requests and fail.
//
// We replace Clerk's components with simple HTML divs that have
// data-testid attributes — so tests can find them with getByTestId().
// useAuth() returns a hardcoded "not signed in" state.
jest.mock('@clerk/nextjs', () => ({
  useAuth: jest.fn(() => ({
    isLoaded: true,
    isSignedIn: false,
    userId: null,
  })),
  useUser: jest.fn(() => ({
    isLoaded: true,
    isSignedIn: false,
    user: null,
  })),
  SignIn: () => <div data-testid="clerk-signin">Mock SignIn</div>,
  SignUp: () => <div data-testid="clerk-signup">Mock SignUp</div>,
  UserButton: () => <div data-testid="clerk-user-button">Mock UserButton</div>,
  ClerkProvider: ({ children }) => <div>{children}</div>,
}))

// ── Fake browser APIs that jsdom doesn't implement ────────────
// These APIs exist in real browsers but not in the simulated test environment.
// Without these, components that use matchMedia or IntersectionObserver would crash.

if (typeof window !== "undefined") {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: jest.fn().mockImplementation((query) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: jest.fn(),
      removeListener: jest.fn(),
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      dispatchEvent: jest.fn(),
    })),
  })
}

global.IntersectionObserver = class IntersectionObserver {
  constructor() {}
  disconnect() {}
  observe() {}
  unobserve() {}
  takeRecords() { return [] }
}
