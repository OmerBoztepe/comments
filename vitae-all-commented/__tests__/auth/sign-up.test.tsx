// ─────────────────────────────────────────────────────────────
// FILE: __tests__/auth/sign-up.test.tsx
// PURPOSE: Automated tests for the Sign Up page.
//          Mirrors the sign-in tests — verifies that the sign-up page renders
//          correctly, shows Vitae branding, and configures Clerk properly.
// ─────────────────────────────────────────────────────────────

// Same imports as sign-in tests — render and screen for testing,
// useAuth and useRouter for mocking, and the SignUpPage component to test.
import { render, screen } from '@testing-library/react'
import { useAuth } from '@clerk/nextjs'
import { useRouter } from 'next/navigation'
import SignUpPage from '@/app/auth/sign-up/[[...sign-up]]/page'

// Mock Next.js navigation — same as sign-in tests.
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
  usePathname: jest.fn(),
}))

// Mock Clerk — this time we fake the SignUp component instead of SignIn.
// Same idea: render props as visible text so tests can verify them.
jest.mock('@clerk/nextjs', () => ({
  useAuth: jest.fn(),
  // Our fake SignUp accepts routing, path, and signInUrl (not signUpUrl — note the difference!)
  SignUp: ({ routing, path, signInUrl }: any) => (
    <div data-testid="clerk-signup-component">
      <p>Mock SignUp Component</p>
      <p data-testid="routing">{routing}</p>
      <p data-testid="path">{path}</p>
      {/* sign-up page uses signInUrl (link to sign-in), sign-in page used signUpUrl */}
      <p data-testid="signin-url">{signInUrl}</p>
    </div>
  ),
}))

// Group all sign-up page tests together.
describe('Sign Up Page', () => {

  const mockPush = jest.fn()

  // Reset state before each test.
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

  // Clear all mock call records after each test.
  afterEach(() => {
    jest.clearAllMocks()
  })

  // ── TESTS ──────────────────────────────────────────────────────────────

  it('renders the sign-up page with Vitae branding', () => {
    render(<SignUpPage />)
    // Same branding as sign-in — "Vitae" title and subtitle must be visible.
    expect(screen.getByText('Vitae')).toBeInTheDocument()
    expect(screen.getByText('Resume Version Control')).toBeInTheDocument()
  })

  it('renders Clerk SignUp component', () => {
    render(<SignUpPage />)
    // Check that the fake SignUp component (with data-testid="clerk-signup-component") is present.
    // This confirms SignUpPage actually renders the Clerk SignUp form.
    expect(screen.getByTestId('clerk-signup-component')).toBeInTheDocument()
  })

  it('configures SignUp component with correct props', () => {
    render(<SignUpPage />)
    // Verify that SignUpPage passes the correct props to Clerk's SignUp component.
    // routing should be 'path' (URL-based routing for Next.js)
    expect(screen.getByTestId('routing')).toHaveTextContent('path')
    // path should be the sign-up URL
    expect(screen.getByTestId('path')).toHaveTextContent('/auth/sign-up')
    // signInUrl should point to sign-in (where to go if user already has account)
    expect(screen.getByTestId('signin-url')).toHaveTextContent('/auth/sign-in')
  })

  it('has link to home page on Vitae title', () => {
    render(<SignUpPage />)
    const vitaeTitle = screen.getByText('Vitae')
    // Walk up from the title to find the <a> tag wrapping it.
    const linkElement = vitaeTitle.closest('a')
    // Verify clicking "Vitae" goes to the homepage.
    expect(linkElement).toHaveAttribute('href', '/')
  })

  it('renders with same layout as sign-in page', () => {
    render(<SignUpPage />)
    // Verify the page uses the same "page-container" layout wrapper as sign-in.
    // This ensures visual consistency between the two pages.
    const container = screen.getByText('Vitae').closest('.page-container')
    expect(container).toBeInTheDocument()
    
    // Also check that both decorative background divs are present.
    // querySelector() searches inside 'container' for elements matching a CSS selector.
    const bgGradient = container?.querySelector('.page-bg-gradient')
    const accentLight = container?.querySelector('.page-accent-light')
    expect(bgGradient).toBeInTheDocument()
    expect(accentLight).toBeInTheDocument()
  })
})
