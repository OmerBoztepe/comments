// ─────────────────────────────────────────────────────────────
// FILE: __tests__/auth/sign-up.test.tsx
// SPRINT 1 — Testing Infrastructure
//
// GOAL: Verify the sign-up page renders correctly with consistent
// structure matching the sign-in page.
// ─────────────────────────────────────────────────────────────

import { render, screen } from '@testing-library/react'
import { useAuth } from '@clerk/nextjs'
import { useRouter } from 'next/navigation'
import SignUpPage from '@/app/auth/sign-up/[[...sign-up]]/page'

// Local mock exposes SignUp props as testable text, same pattern as sign-in test
jest.mock('@clerk/nextjs', () => ({
  useAuth: jest.fn(),
  SignUp: ({ routing, path, signInUrl }: any) => (
    <div data-testid="clerk-signup-component">
      <p>Mock SignUp Component</p>
      <p data-testid="routing">{routing}</p>
      <p data-testid="path">{path}</p>
      <p data-testid="signin-url">{signInUrl}</p>
    </div>
  ),
}))

jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
  usePathname: jest.fn(),
}))

describe('Sign Up Page', () => {
  const mockPush = jest.fn()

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

  // ── SPRINT 1 GOAL: Vitae branding is consistent ─────────────
  it('renders the sign-up page with Vitae branding', () => {
    render(<SignUpPage />)
    expect(screen.getByText('Vitae')).toBeInTheDocument()
    expect(screen.getByText('Resume Version Control')).toBeInTheDocument()
  })

  it('renders Clerk SignUp component', () => {
    render(<SignUpPage />)
    expect(screen.getByTestId('clerk-signup-component')).toBeInTheDocument()
  })

  // ── SPRINT 1 GOAL: Clerk is configured with correct routes ───
  it('configures SignUp component with correct props', () => {
    render(<SignUpPage />)
    expect(screen.getByTestId('routing')).toHaveTextContent('path')
    expect(screen.getByTestId('path')).toHaveTextContent('/auth/sign-up')
    expect(screen.getByTestId('signin-url')).toHaveTextContent('/auth/sign-in')
  })

  it('has link to home page on Vitae title', () => {
    render(<SignUpPage />)
    const vitaeTitle = screen.getByText('Vitae')
    expect(vitaeTitle.closest('a')).toHaveAttribute('href', '/')
  })

  // ── SPRINT 1 GOAL: Both auth pages share the same layout ─────
  // Ensures consistency — sign-up doesn't look different from sign-in
  it('renders with same layout as sign-in page', () => {
    render(<SignUpPage />)
    const container = screen.getByText('Vitae').closest('.page-container')
    expect(container).toBeInTheDocument()
    expect(container?.querySelector('.page-bg-gradient')).toBeInTheDocument()
    expect(container?.querySelector('.page-accent-light')).toBeInTheDocument()
  })
})
