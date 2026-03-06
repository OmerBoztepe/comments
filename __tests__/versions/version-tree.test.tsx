// ─────────────────────────────────────────────────────────────
// FILE: __tests__/versions/version-tree.test.tsx
// SPRINT 3 — Git-Tree Version History (Testing)
//
// GOAL: Verify the VersionTree component renders correctly and
// responds to user interactions (click dot → show detail card,
// click Restore/Delete → call the right callbacks).
// ─────────────────────────────────────────────────────────────

import { render, screen, fireEvent } from '@testing-library/react'
import { VersionTree } from '@/lib/versions/VersionTree'
import type { Version } from '@/lib/types'

// Helper to create minimal Version objects for tests
function makeVersion(id: string, name: string, parentId: string | null): Version {
  return {
    id, user_id: 'user-1', resume_group_id: 'group-1',
    parent_version_id: parentId, group_name: 'Test Resume',
    name, snapshot: { sections: [] },
    created_at: `2026-01-0${id.slice(-1)}T00:00:00Z`
  }
}

// v1 is the root, v2 is a child of v1
const mockVersions = [
  makeVersion('v1', 'initial draft', null),
  makeVersion('v2', 'version 2', 'v1'),
]

const defaultProps = {
  versions: mockVersions,
  onDelete: jest.fn(),
  onRestore: jest.fn(),
  deleting: null,
  restoring: null,
}

describe('VersionTree', () => {
  beforeEach(() => jest.clearAllMocks())

  // ── SPRINT 3 GOAL: The SVG tree renders ───────────────────────
  it('renders an SVG tree graph', () => {
    const { container } = render(<VersionTree {...defaultProps} />)
    expect(container.querySelector('svg')).toBeInTheDocument()
  })

  // ── SPRINT 3 GOAL: Empty state message when no versions ───────
  it('shows empty state when no versions provided', () => {
    render(<VersionTree {...defaultProps} versions={[]} />)
    expect(screen.getByText('No versions in this group.')).toBeInTheDocument()
  })

  // ── SPRINT 3 GOAL: Clicking a dot shows the detail card ───────
  // Each dot is an SVG <g> element. Clicking the first one (v1)
  // should show the Restore and Delete action buttons.
  it('shows version detail card when a dot is clicked', () => {
    render(<VersionTree {...defaultProps} />)
    fireEvent.click(document.querySelectorAll('svg g')[0])
    expect(screen.getByText('Restore')).toBeInTheDocument()
    expect(screen.getByText('Delete')).toBeInTheDocument()
  })

  // ── SPRINT 3 GOAL: Detail card shows parent name for child versions ──
  // Clicking v2 (which has v1 as parent) should show "↩ Restored from: initial draft"
  it('shows parent name in detail card for child versions', () => {
    render(<VersionTree {...defaultProps} />)
    fireEvent.click(document.querySelectorAll('svg g')[1])  // click v2
    expect(screen.getByText('↩ Restored from: initial draft')).toBeInTheDocument()
  })

  // ── SPRINT 3 GOAL: Delete button calls onDelete with correct args ──
  it('calls onDelete with correct id when Delete is clicked', () => {
    render(<VersionTree {...defaultProps} />)
    fireEvent.click(document.querySelectorAll('svg g')[0])  // click v1 to show detail card
    fireEvent.click(screen.getByText('Delete'))
    expect(defaultProps.onDelete).toHaveBeenCalledWith('v1', 'initial draft')
  })
})
