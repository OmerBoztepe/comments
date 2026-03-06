// ─────────────────────────────────────────────────────────────
// FILE: __tests__/versions/versions-page.test.tsx
// PURPOSE: Integration tests for the entire Version History page.
//          Tests the VersionsClient component by rendering it and simulating
//          real user interactions (clicking Delete, checking loading states, etc.)
//          Uses mock fetch so no real server is needed.
//
//          This is the most comprehensive test file for the versions feature.
//          It tests the full flow: loading → displaying groups → deleting versions.
// ─────────────────────────────────────────────────────────────

// render: mount the component in a test DOM
// screen: query elements in the rendered output
// fireEvent: simulate browser events
// waitFor: wait for async updates to complete
import { render, screen, fireEvent, waitFor } from '@testing-library/react'

// The full page component we're testing
import VersionsClient from '@/app/versions/versions-client'

// toast: for checking that success/error notifications were shown
import toast from 'react-hot-toast'

// ── MOCKS ─────────────────────────────────────────────────────────────────
// Replace react-hot-toast with a fake version so we can check if toast was called
jest.mock('react-hot-toast')

// Replace fetch with a controllable fake
const mockFetch = jest.fn()
global.fetch = mockFetch as unknown as typeof fetch

// ── TEST DATA ──────────────────────────────────────────────────────────────
// Fake grouped version data in the format the API returns.
// Two resume groups: "My First Resume" (2 versions) and "Software Engineer Resume" (1 version)
const mockGroups = [
    {
      resume_group_id: 'group-1',
      group_name: 'My First Resume',
      versions: [
        {
          id: 'version-2',
          user_id: 'user-123',
          resume_group_id: 'group-1',
          parent_version_id: 'version-1',    // branched from version-1
          name: 'My First Resume v2',
          snapshot: { sections: [] },
          created_at: '2026-02-01T14:45:00.000Z',
        },
        {
          id: 'version-1',
          user_id: 'user-123',
          resume_group_id: 'group-1',
          parent_version_id: null,            // root version
          name: 'My First Resume',
          snapshot: { sections: [] },
          created_at: '2026-01-15T10:30:00.000Z',
        },
      ],
    },
    {
      resume_group_id: 'group-2',
      group_name: 'Software Engineer Resume',
      versions: [
        {
          id: 'version-3',
          user_id: 'user-123',
          resume_group_id: 'group-2',
          parent_version_id: null,
          name: 'Software Engineer Resume',
          snapshot: { sections: [] },
          created_at: '2026-02-01T14:45:00.000Z',
        },
      ],
    },
  ]

// ── TEST SUITE ─────────────────────────────────────────────────────────────
describe('Versions Page', () => {

  beforeEach(() => {
    jest.clearAllMocks()
    // Mock window.confirm (the browser "Are you sure?" dialog).
    // () => true means the user always clicks OK in tests.
    global.confirm = jest.fn(() => true)
    // Suppress expected error messages so test output isn't cluttered
    jest.spyOn(console, 'error').mockImplementation(() => { })
  })

  // ── GROUP: Loading State ───────────────────────────────────────────────
  describe('Loading State', () => {

    it('renders loading spinner while fetching', () => {
      // new Promise(() => {}) never resolves — simulates a hanging network request
      // This keeps the component in the loading state permanently
      mockFetch.mockImplementation(() => new Promise(() => { }))

      render(<VersionsClient userName="Test User" userId="user-123" />)

      // The loading text should be visible right away
      expect(screen.getByText('Loading your saved resumes...')).toBeInTheDocument()
    })
  })

  // ── GROUP: Empty State ─────────────────────────────────────────────────
  describe('Empty State', () => {

    it('displays empty state message when no versions exist', async () => {
      // Return an empty array — no resumes saved yet
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [],   // async () => [] is a function that returns a resolved Promise
      })

      render(<VersionsClient userName="Test User" userId="user-123" />)

      // Wait for loading to finish
      await waitFor(() => {
        expect(screen.queryByText('Loading your saved resumes...')).not.toBeInTheDocument()
      })

      // The empty state message should now be visible
      expect(screen.getByText('No saved resumes yet. Create one from the Resume Builder!')).toBeInTheDocument()
      expect(screen.getByText('Go to Resume Builder')).toBeInTheDocument()
    })

    it('renders link to resume builder in empty state', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [],
      })

      render(<VersionsClient userName="Test User" userId="user-123" />)

      await waitFor(() => {
        expect(screen.queryByText('Loading your saved resumes...')).not.toBeInTheDocument()
      })

      // Find the "Go to Resume Builder" link and check it points to the right URL
      // .closest('a'): get the parent <a> element wrapping this button
      const link = screen.getByText('Go to Resume Builder').closest('a')
      // toHaveAttribute: check that the href attribute equals '/resume'
      expect(link).toHaveAttribute('href', '/resume')
    })
  })

  // ── GROUP: Grouped Versions Display ───────────────────────────────────
  describe('Grouped Versions Display', () => {

    it('renders version groups with correct group names', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockGroups,
      })

      render(<VersionsClient userName="Test User" userId="user-123" />)

      await waitFor(() => {
        expect(screen.queryByText('Loading your saved resumes...')).not.toBeInTheDocument()
      })

      // Both group names should appear on screen
      // .length: how many elements contain this text
      // toBeGreaterThan(0): at least one element has this text
      expect(screen.getAllByText('My First Resume').length).toBeGreaterThan(0)
      expect(screen.getAllByText('Software Engineer Resume').length).toBeGreaterThan(0)
    })

    it('shows version count per group', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockGroups,
      })

      render(<VersionsClient userName="Test User" userId="user-123" />)

      await waitFor(() => {
        expect(screen.queryByText('Loading your saved resumes...')).not.toBeInTheDocument()
      })

      // group-1 has 2 versions, group-2 has 1 version
      expect(screen.getByText('2 versions')).toBeInTheDocument()
      expect(screen.getByText('1 version')).toBeInTheDocument()
    })

    it('displays correct number of version cards across all groups', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockGroups,
      })

      render(<VersionsClient userName="Test User" userId="user-123" />)

      await waitFor(() => {
        expect(screen.queryByText('Loading your saved resumes...')).not.toBeInTheDocument()
      })

      // Total: 2 versions in group-1 + 1 version in group-2 = 3 Delete buttons
      const deleteButtons = screen.getAllByText('Delete')
      expect(deleteButtons).toHaveLength(3)
    })

    it('formats and displays creation dates', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockGroups,
      })

      render(<VersionsClient userName="Test User" userId="user-123" />)

      await waitFor(() => {
        expect(screen.queryByText('Loading your saved resumes...')).not.toBeInTheDocument()
      })

      // Version 1 has created_at "2026-01-15" → should display as "01/15/2026"
      // /01\/15\/2026/: a regular expression (regex) that matches "01/15/2026"
      // The backslashes escape the "/" characters in the regex
      expect(screen.getByText(/01\/15\/2026/)).toBeInTheDocument()
    })
  })

  // ── GROUP: Delete Functionality ────────────────────────────────────────
  describe('Delete Functionality', () => {

    it('delete button triggers confirmation dialog', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockGroups,
      })

      render(<VersionsClient userName="Test User" userId="user-123" />)

      await waitFor(() => {
        expect(screen.queryByText('Loading your saved resumes...')).not.toBeInTheDocument()
      })

      // Click the first Delete button (for "My First Resume v2")
      const deleteButtons = screen.getAllByText('Delete')
      fireEvent.click(deleteButtons[0])

      // confirm() should have been called with the correct message
      expect(global.confirm).toHaveBeenCalledWith('Delete "My First Resume v2"? This action cannot be undone.')
    })

    it('calls DELETE API with correct version ID', async () => {
      // First call: load the versions
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockGroups,
      })
      // Second call: the DELETE request's response
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true }),
      })

      render(<VersionsClient userName="Test User" userId="user-123" />)

      await waitFor(() => {
        expect(screen.queryByText('Loading your saved resumes...')).not.toBeInTheDocument()
      })

      fireEvent.click(screen.getAllByText('Delete')[0])

      // Wait for the DELETE fetch call to happen, then verify the URL
      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledWith('/api/versions?id=version-2', {
          method: 'DELETE',
        })
      })
    })

    it('removes version from group after successful deletion', async () => {
      // Load → Delete → Reload (after deletion, fetchVersions is called again)
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockGroups,
      })
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true }),
      })
      // After deletion, the page re-fetches. Return same data minus deleted version.
      // (In reality the server would return updated data; here we let it return the same
      // and check that at minimum the version was visually removed after re-fetch)

      render(<VersionsClient userName="Test User" userId="user-123" />)

      await waitFor(() => {
        expect(screen.queryByText('Loading your saved resumes...')).not.toBeInTheDocument()
      })

      // Version should be visible before delete
      expect(screen.getByText('My First Resume v2')).toBeInTheDocument()

      fireEvent.click(screen.getAllByText('Delete')[0])

      // After successful delete and re-fetch, the version should be gone
      await waitFor(() => {
        expect(screen.queryByText('My First Resume v2')).not.toBeInTheDocument()
      })
    })

    it('does not delete if user cancels confirmation', async () => {
      // User clicks Cancel in the confirm dialog
      global.confirm = jest.fn(() => false)

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockGroups,
      })

      render(<VersionsClient userName="Test User" userId="user-123" />)

      await waitFor(() => {
        expect(screen.queryByText('Loading your saved resumes...')).not.toBeInTheDocument()
      })

      fireEvent.click(screen.getAllByText('Delete')[0])

      // confirm was shown
      expect(global.confirm).toHaveBeenCalled()

      // Version should still be visible (nothing was deleted)
      expect(screen.getByText('My First Resume v2')).toBeInTheDocument()

      // No DELETE API call was made
      const deleteCalls = mockFetch.mock.calls.filter(call => call[1]?.method === 'DELETE')
      expect(deleteCalls).toHaveLength(0)
    })

    it('shows error toast on delete failure', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockGroups,
      })
      // The DELETE request fails with a 500 error
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
      })

      render(<VersionsClient userName="Test User" userId="user-123" />)

      await waitFor(() => {
        expect(screen.queryByText('Loading your saved resumes...')).not.toBeInTheDocument()
      })

      fireEvent.click(screen.getAllByText('Delete')[0])

      // toast.error should have been called with this message
      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith('Failed to delete resume')
      })
    })

    it('shows success toast after successful deletion', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockGroups,
      })
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true }),
      })
      // Third call: re-fetch after deletion
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockGroups,
      })

      render(<VersionsClient userName="Test User" userId="user-123" />)

      await waitFor(() => {
        expect(screen.queryByText('Loading your saved resumes...')).not.toBeInTheDocument()
      })

      fireEvent.click(screen.getAllByText('Delete')[0])

      // Success toast should appear with the deleted version's name
      await waitFor(() => {
        expect(toast.success).toHaveBeenCalledWith('"My First Resume v2" deleted successfully')
      })
    })
  })

  // ── GROUP: Error Handling ──────────────────────────────────────────────
  describe('Error Handling', () => {

    it('shows error toast when fetch fails', async () => {
      // mockRejectedValueOnce: simulate a network error (Promise rejects)
      mockFetch.mockRejectedValueOnce(new Error('Network error'))

      render(<VersionsClient userName="Test User" userId="user-123" />)

      // After the failed fetch, an error toast should appear
      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith('Failed to load saved resumes')
      })
    })
  })
})
