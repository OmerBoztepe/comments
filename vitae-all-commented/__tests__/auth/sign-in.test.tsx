// ─────────────────────────────────────────────────────────────
// FILE: __tests__/auth/sign-in.test.tsx
// PURPOSE: Automated tests for the Sign In page.
//          Each test checks one specific thing about the page —
//          like "does the Vitae title appear?" or "is the form configured correctly?"
//          If a test fails, it means something broke on the sign-in page.
// ─────────────────────────────────────────────────────────────

// Import testing utilities from @testing-library/react:
// - render: takes a React component and "renders" it into a fake browser DOM
// - screen: lets you search the rendered output for elements (by text, role, etc.)
import { render, screen } from '@testing-library/react'

// Import useAuth from Clerk so we can control what it returns in tests.
// (We'll override it below with jest.mock.)
import { useAuth } from '@clerk/nextjs'

// Import useRouter from Next.js navigation so we can mock it.
import { useRouter } from 'next/navigation'

// Import the actual component we want to test — the sign-in page itself.
// This is a real import of our code.
import SignInPage from '@/app/auth/sign-in/[[...sign-in]]/page'

// ── MOCK: Next.js Router ──────────────────────────────────────────────────
// Replace Next.js navigation with fake versions for this test file.
// (jest.setup.js already does this globally, but this local mock can override it.)
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
  usePathname: jest.fn(),
}))

// ── MOCK: Clerk ───────────────────────────────────────────────────────────
// Replace the real Clerk SignIn component with a simplified fake version.
// The real Clerk component is complex and tries to connect to Clerk's servers.
// Our fake version just renders basic HTML with data-testid attributes.
// data-testid is a special attribute used specifically to find elements in tests.
jest.mock('@clerk/nextjs', () => ({
  useAuth: jest.fn(),
  // Our fake SignIn component accepts the same props as the real one
  // but just renders them as visible text so we can test they were passed correctly.
  SignIn: ({ routing, path, signUpUrl }: any) => (
    <div data-testid="clerk-signin-component">
      <p>Mock SignIn Component</p>
      {/* We render the prop values as text so tests can check them */}
      <p data-testid="routing">{routing}</p>
      <p data-testid="path">{path}</p>
      <p data-testid="signup-url">{signUpUrl}</p>
    </div>
  ),
}))

// ── TEST SUITE ────────────────────────────────────────────────────────────
// describe() groups related tests together under a label.
// All tests inside this block are about the Sign In Page.
describe('Sign In Page', () => {

  // Create a fake "push" function we can track.
  // We'll use this to check if the router was asked to navigate somewhere.
  const mockPush = jest.fn()

  // beforeEach: runs before EVERY individual test in this describe block.
  // It resets things to a known state so tests don't interfere with each other.
  beforeEach(() => {
    // Set up the fake router to return our mockPush function when called.
    ;(useRouter as jest.Mock).mockReturnValue({
      push: mockPush,
      replace: jest.fn(),
      prefetch: jest.fn(),
    })
    // Set up useAuth to return "not signed in" state.
    ;(useAuth as jest.Mock).mockReturnValue({
      isLoaded: true,
      isSignedIn: false,
      userId: null,
    })
  })

  // afterEach: runs after EVERY test.
  // jest.clearAllMocks() resets all mock functions so call counts don't carry over.
  afterEach(() => {
    jest.clearAllMocks()
  })

  // ── INDIVIDUAL TESTS ───────────────────────────────────────────────────

  // it() defines a single test. The first argument is a plain English description.
  // The second argument is the function that runs the test.
  it('renders the sign-in page with Vitae branding', () => {
    // render() puts the SignInPage component into a fake DOM so we can test it.
    render(<SignInPage />)
    
    // screen.getByText() finds an element with exactly this text.
    // .toBeInTheDocument() checks that it actually exists on the page.
    // If "Vitae" doesn't appear, this test fails.
    expect(screen.getByText('Vitae')).toBeInTheDocument()
    
    // Same check for the subtitle text.
    expect(screen.getByText('Resume Version Control')).toBeInTheDocument()
  })

  it('renders Clerk SignIn component', () => {
    render(<SignInPage />)
    
    // screen.getByTestId() finds an element by its data-testid attribute.
    // We're checking that our fake SignIn component rendered (meaning SignInPage used it).
    expect(screen.getByTestId('clerk-signin-component')).toBeInTheDocument()
  })

  it('configures SignIn component with correct props', () => {
    render(<SignInPage />)
    
    // Our fake SignIn component renders the prop values as text.
    // So we can verify that SignInPage passes the right configuration to Clerk.
    
    // Check that routing="path" was passed
    expect(screen.getByTestId('routing')).toHaveTextContent('path')
    // Check that path="/auth/sign-in" was passed
    expect(screen.getByTestId('path')).toHaveTextContent('/auth/sign-in')
    // Check that signUpUrl="/auth/sign-up" was passed
    expect(screen.getByTestId('signup-url')).toHaveTextContent('/auth/sign-up')
  })

  it('has link to home page on Vitae title', () => {
    render(<SignInPage />)
    
    // Find the "Vitae" text element on the page.
    const vitaeTitle = screen.getByText('Vitae')
    
    // .closest('a') walks UP the DOM tree from vitaeTitle to find the nearest <a> tag.
    // We expect it to be wrapped in a Link (which renders as an <a> tag).
    const linkElement = vitaeTitle.closest('a')
    
    // Check that the link points to "/" (the homepage).
    expect(linkElement).toHaveAttribute('href', '/')
  })

  it('applies correct styling classes', () => {
    render(<SignInPage />)
    
    // Find the "Vitae" text, then walk up to find an ancestor with the class "page-container".
    // This verifies our page uses the correct layout wrapper.
    const container = screen.getByText('Vitae').closest('.page-container')
    expect(container).toBeInTheDocument()
  })
})
