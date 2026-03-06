// ─────────────────────────────────────────────────────────────
// FILE: __tests__/auth/sign-in.test.tsx
// SPRINT 1 — Testing Infrastructure
//
// GOAL: Verify the sign-in page renders correctly and passes the
// right configuration to Clerk.
// ─────────────────────────────────────────────────────────────

import { render, screen } from '@testing-library/react'
import { useAuth } from '@clerk/nextjs'
import { useRouter } from 'next/navigation'
import SignInPage from '@/app/auth/sign-in/[[...sign-in]]/page'

// Override the global Clerk mock from jest.setup.js with a version
// that exposes the props we want to test (routing, path, signUpUrl)
jest.mock('@clerk/nextjs', () => ({
  useAuth: jest.fn(),
  SignIn: ({ routing, path, signUpUrl }: any) => (
    <div data-testid="clerk-signin-component">
      <p>Mock SignIn Component</p>
      {/* Expose the props as visible text so we can assert on them */}
      <p data-testid="routing">{routing}</p>
      <p data-testid="path">{path}</p>
      <p data-testid="signup-url">{signUpUrl}</p>
    </div>
  ),
}))

jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
  usePathname: jest.fn(),
}))

describe('Sign In Page', () => {
  const mockPush = jest.fn()

  // Reset mocks before each test so they don't bleed into each other
  beforeEach(() => {
    (useRouter as jest.Mock).mockReturnValue({
      push: mockPush,
      replace: jest.fn(),
      prefetch: jest.fn(),
    })
    ;(useAuth as jest.Mock).mockReturnValue({
      isLoaded: true,
      isSignedIn: false,
      userId: null,
    })
  })

  afterEach(() => { jest.clearAllMocks() })

  // ── SPRINT 1 GOAL: Vitae branding is present ────────────────
  it('renders the sign-in page with Vitae branding', () => {
    render(<SignInPage />)
    expect(screen.getByText('Vitae')).toBeInTheDocument()
    expect(screen.getByText('Resume Version Control')).toBeInTheDocument()
  })

  // ── SPRINT 1 GOAL: The Clerk component actually renders ──────
  it('renders Clerk SignIn component', () => {
    render(<SignInPage />)
    expect(screen.getByTestId('clerk-signin-component')).toBeInTheDocument()
  })

  // ── SPRINT 1 GOAL: Clerk is configured with correct routes ───
  // If these are wrong, Clerk won't know where to redirect after login
  it('configures SignIn component with correct props', () => {
    render(<SignInPage />)
    expect(screen.getByTestId('routing')).toHaveTextContent('path')
    expect(screen.getByTestId('path')).toHaveTextContent('/auth/sign-in')
    expect(screen.getByTestId('signup-url')).toHaveTextContent('/auth/sign-up')
  })

  // ── SPRINT 1 GOAL: Title links back to landing page ─────────
  it('has link to home page on Vitae title', () => {
    render(<SignInPage />)
    const vitaeTitle = screen.getByText('Vitae')
    const linkElement = vitaeTitle.closest('a')
    expect(linkElement).toHaveAttribute('href', '/')
  })

  // The page container class applies the grid background from globals.css
  it('applies correct styling classes', () => {
    render(<SignInPage />)
    const container = screen.getByText('Vitae').closest('.page-container')
    expect(container).toBeInTheDocument()
  })
})
