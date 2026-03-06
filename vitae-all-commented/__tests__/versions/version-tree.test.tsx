// ─────────────────────────────────────────────────────────────
// FILE: __tests__/versions/version-tree.test.tsx
// PURPOSE: Integration tests for the VersionTree component.
//          These tests render the actual VersionTree React component and
//          simulate user interactions (clicking dots) to verify the visual output.
//          This is like testing the actual display screen, not just the math.
// ─────────────────────────────────────────────────────────────

// render: mounts a React component in a virtual browser
// screen: queries the rendered output
// fireEvent: simulates browser events (click, hover, etc.)
import { render, screen, fireEvent } from '@testing-library/react'

// Import the component we're testing
import { VersionTree } from '@/lib/versions/VersionTree'

// Import the TypeScript type
import type { Version } from '@/lib/types'

// ── HELPER ────────────────────────────────────────────────────────────────
// Creates a fake Version object for testing.
// We use the last character of the ID as the day number in created_at.
// e.g. id="v1" → created_at="2026-01-01T00:00:00Z" (day 01)
//      id="v2" → created_at="2026-01-02T00:00:00Z" (day 02)
function makeVersion(id: string, name: string, parentId: string | null): Version {
    return {
        id,
        user_id: 'user-1',
        resume_group_id: 'group-1',
        parent_version_id: parentId,
        group_name: 'Test Resume',
        name,
        snapshot: { sections: [] },
        // id.slice(-1) gets the last character: "v1" → "1", "v2" → "2"
        created_at: `2026-01-0${id.slice(-1)}T00:00:00Z`
    }
}

// ── MOCK DATA ──────────────────────────────────────────────────────────────
// Two versions: v1 is the root, v2 is a child of v1
const mockVersions = [
    makeVersion('v1', 'initial draft', null),     // no parent = root
    makeVersion('v2', 'version 2', 'v1'),          // parent is v1
]

// ── DEFAULT PROPS ──────────────────────────────────────────────────────────
// The standard props we'll pass to VersionTree in most tests.
// jest.fn() creates a mock function that tracks whether it was called and with what.
const defaultProps = {
    versions: mockVersions,
    onDelete: jest.fn(),
    onRestore: jest.fn(),
    deleting: null,
    restoring: null,
}

// ── TEST SUITE ─────────────────────────────────────────────────────────────
describe('VersionTree', () => {

    // Clear all mock function call records before each test
    beforeEach(() => jest.clearAllMocks())

    // TEST 1: SVG is rendered
    it('renders an SVG tree graph', () => {
        // container: the raw DOM element wrapping the rendered component
        const { container } = render(<VersionTree {...defaultProps} />)
        // querySelector('svg'): find an SVG element in the rendered output
        // toBeInTheDocument(): assert it exists in the DOM
        expect(container.querySelector('svg')).toBeInTheDocument()
    })

    // TEST 2: Empty state
    it('shows empty state when no versions provided', () => {
        // Override just the versions prop with an empty array
        render(<VersionTree {...defaultProps} versions={[]} />)
        // getByText: finds an element containing this exact text
        expect(screen.getByText('No versions in this group.')).toBeInTheDocument()
    })

    // TEST 3: Clicking a dot shows the detail card
    it('shows version detail card when a dot is clicked', () => {
        render(<VersionTree {...defaultProps} />)

        // document.querySelectorAll('svg g'): find all SVG <g> (group) elements
        // Each dot in the tree is a <g> element (glow circle + dot + label)
        // [0]: get the first one (v1's dot)
        fireEvent.click(document.querySelectorAll('svg g')[0])

        // After clicking, the detail card should show Restore and Delete buttons
        expect(screen.getByText('Restore')).toBeInTheDocument()
        expect(screen.getByText('Delete')).toBeInTheDocument()
    })

    // TEST 4: Parent name shown for child versions
    it('shows parent name in detail card for child versions', () => {
        render(<VersionTree {...defaultProps} />)

        // Click the SECOND dot (v2, which is a child of v1)
        fireEvent.click(document.querySelectorAll('svg g')[1])

        // v2's detail card should show "↩ Restored from: initial draft"
        // (because v2's parent is v1, which is named "initial draft")
        expect(screen.getByText('↩ Restored from: initial draft')).toBeInTheDocument()
    })

    // TEST 5: Delete button calls the right function
    it('calls onDelete with correct id when Delete is clicked', () => {
        render(<VersionTree {...defaultProps} />)

        // Click the first dot (v1)
        fireEvent.click(document.querySelectorAll('svg g')[0])

        // Click the Delete button in the detail card
        fireEvent.click(screen.getByText('Delete'))

        // toHaveBeenCalledWith: check that onDelete was called with these specific arguments
        expect(defaultProps.onDelete).toHaveBeenCalledWith('v1', 'initial draft')
    })
})
