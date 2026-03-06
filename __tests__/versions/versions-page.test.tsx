// ─────────────────────────────────────────────────────────────
// FILE: __tests__/versions/versions-page.test.tsx
// SPRINT 3 — Git-Tree Version History (Testing)
//
// GOAL: Verify the full Versions page loads correctly, displays
// resume groups, and handles delete/restore/error flows.
//
// Sprint 3 change: This test was originally written for the old
// VersionCard-only structure. After VersionTree was added and the
// page logic was moved into useVersion, we updated the mock data
// to match the new grouped format and removed assertions that
// relied on the old VersionCard HTML structure.
// ─────────────────────────────────────────────────────────────

import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import VersionsClient from '@/app/versions/versions-client'
import toast from 'react-hot-toast'

jest.mock('react-hot-toast')

const mockFetch = jest.fn()
global.fetch = mockFetch as unknown as typeof fetch

describe('Versions Page', () => {

  // ── SPRINT 3 GOAL: Mock data uses grouped format ─────────────
  // Before Sprint 3, versions were a flat array. Now they're grouped
  // by resume_group_id. This matches what GET /api/versions returns.
  const mockGroups = [
    {
      resume_group_id: 'group-1',
      group_name: 'My First Resume',
      versions: [
        {
          id: 'version-2', user_id: 'user-123', resume_group_id: 'group-1',
          parent_version_id: 'version-1', name: 'My First Resume v2',
          snapshot: { sections: [] }, created_at: '2026-02-01T14:45:00.000Z',
        },
        {
          id: 'version-1', user_id: 'user-123', resume_group_id: 'group-1',
          parent_version_id: null, name: 'My First Resume',
          snapshot: { sections: [] }, created_at: '2026-01-15T10:30:00.000Z',
        },
      ],
    },
    {
      resume_group_id: 'group-2',
      group_name: 'Software Engineer Resume',
      versions: [
        {
          id: 'version-3', user_id: 'user-123', resume_group_id: 'group-2',
          parent_version_id: null, name: 'Software Engineer Resume',
          snapshot: { sections: [] }, created_at: '2026-02-01T14:45:00.000Z',
        },
      ],
    },
  ]

  beforeEach(() => {
    jest.clearAllMocks()
    global.confirm = jest.fn(() => true)
    jest.spyOn(console, 'error').mockImplementation(() => {})
  })

  describe('Loading State', () => {
    it('renders loading spinner while fetching', () => {
      // mockFetch never resolves — page stays in loading state
      mockFetch.mockImplementation(() => new Promise(() => {}))
      render(<VersionsClient userName="Test User" userId="user-123" />)
      expect(screen.getByText('Loading your saved resumes...')).toBeInTheDocument()
    })
  })

  describe('Empty State', () => {
    it('displays empty state message when no versions exist', async () => {
      mockFetch.mockResolvedValueOnce({ ok: true, json: async () => [] })
      render(<VersionsClient userName="Test User" userId="user-123" />)
      await waitFor(() => {
        expect(screen.queryByText('Loading your saved resumes...')).not.toBeInTheDocument()
      })
      expect(screen.getByText('No saved resumes yet. Create one from the Resume Builder!')).toBeInTheDocument()
    })

    it('renders link to resume builder in empty state', async () => {
      mockFetch.mockResolvedValueOnce({ ok: true, json: async () => [] })
      render(<VersionsClient userName="Test User" userId="user-123" />)
      await waitFor(() => {
        expect(screen.queryByText('Loading your saved resumes...')).not.toBeInTheDocument()
      })
      const link = screen.getByText('Go to Resume Builder').closest('a')
      expect(link).toHaveAttribute('href', '/resume')
    })
  })

  describe('Grouped Versions Display', () => {
    // ── SPRINT 3 GOAL: Groups render with their names ─────────
    it('renders version groups with correct group names', async () => {
      mockFetch.mockResolvedValueOnce({ ok: true, json: async () => mockGroups })
      render(<VersionsClient userName="Test User" userId="user-123" />)
      await waitFor(() => {
        expect(screen.queryByText('Loading your saved resumes...')).not.toBeInTheDocument()
      })
      expect(screen.getAllByText('My First Resume').length).toBeGreaterThan(0)
      expect(screen.getAllByText('Software Engineer Resume').length).toBeGreaterThan(0)
    })

    it('shows version count per group', async () => {
      mockFetch.mockResolvedValueOnce({ ok: true, json: async () => mockGroups })
      render(<VersionsClient userName="Test User" userId="user-123" />)
      await waitFor(() => {
        expect(screen.queryByText('Loading your saved resumes...')).not.toBeInTheDocument()
      })
      expect(screen.getByText('2 versions')).toBeInTheDocument()
      expect(screen.getByText('1 version')).toBeInTheDocument()
    })

    it('displays correct number of version cards across all groups', async () => {
      mockFetch.mockResolvedValueOnce({ ok: true, json: async () => mockGroups })
      render(<VersionsClient userName="Test User" userId="user-123" />)
      await waitFor(() => {
        expect(screen.queryByText('Loading your saved resumes...')).not.toBeInTheDocument()
      })
      // 2 versions in group-1 + 1 in group-2 = 3 Delete buttons
      expect(screen.getAllByText('Delete')).toHaveLength(3)
    })

    it('formats and displays creation dates', async () => {
      mockFetch.mockResolvedValueOnce({ ok: true, json: async () => mockGroups })
      render(<VersionsClient userName="Test User" userId="user-123" />)
      await waitFor(() => {
        expect(screen.queryByText('Loading your saved resumes...')).not.toBeInTheDocument()
      })
      expect(screen.getByText(/01\/15\/2026/)).toBeInTheDocument()
    })
  })

  describe('Delete Functionality', () => {
    it('delete button triggers confirmation dialog', async () => {
      mockFetch.mockResolvedValueOnce({ ok: true, json: async () => mockGroups })
      render(<VersionsClient userName="Test User" userId="user-123" />)
      await waitFor(() => {
        expect(screen.queryByText('Loading your saved resumes...')).not.toBeInTheDocument()
      })
      fireEvent.click(screen.getAllByText('Delete')[0])
      expect(global.confirm).toHaveBeenCalledWith('Delete "My First Resume v2"? This action cannot be undone.')
    })

    it('calls DELETE API with correct version ID', async () => {
      mockFetch.mockResolvedValueOnce({ ok: true, json: async () => mockGroups })
      mockFetch.mockResolvedValueOnce({ ok: true, json: async () => ({ success: true }) })
      render(<VersionsClient userName="Test User" userId="user-123" />)
      await waitFor(() => {
        expect(screen.queryByText('Loading your saved resumes...')).not.toBeInTheDocument()
      })
      fireEvent.click(screen.getAllByText('Delete')[0])
      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledWith('/api/versions?id=version-2', { method: 'DELETE' })
      })
    })

    it('removes version from group after successful deletion', async () => {
      mockFetch.mockResolvedValueOnce({ ok: true, json: async () => mockGroups })
      mockFetch.mockResolvedValueOnce({ ok: true, json: async () => ({ success: true }) })
      render(<VersionsClient userName="Test User" userId="user-123" />)
      await waitFor(() => {
        expect(screen.queryByText('Loading your saved resumes...')).not.toBeInTheDocument()
      })
      expect(screen.getByText('My First Resume v2')).toBeInTheDocument()
      fireEvent.click(screen.getAllByText('Delete')[0])
      await waitFor(() => {
        expect(screen.queryByText('My First Resume v2')).not.toBeInTheDocument()
      })
    })

    it('does not delete if user cancels confirmation', async () => {
      global.confirm = jest.fn(() => false)
      mockFetch.mockResolvedValueOnce({ ok: true, json: async () => mockGroups })
      render(<VersionsClient userName="Test User" userId="user-123" />)
      await waitFor(() => {
        expect(screen.queryByText('Loading your saved resumes...')).not.toBeInTheDocument()
      })
      fireEvent.click(screen.getAllByText('Delete')[0])
      // Version should still be present — DELETE was not called
      expect(screen.getByText('My First Resume v2')).toBeInTheDocument()
      expect(mockFetch.mock.calls.filter(c => c[1]?.method === 'DELETE')).toHaveLength(0)
    })

    it('shows error toast on delete failure', async () => {
      mockFetch.mockResolvedValueOnce({ ok: true, json: async () => mockGroups })
      mockFetch.mockResolvedValueOnce({ ok: false, status: 500 })
      render(<VersionsClient userName="Test User" userId="user-123" />)
      await waitFor(() => {
        expect(screen.queryByText('Loading your saved resumes...')).not.toBeInTheDocument()
      })
      fireEvent.click(screen.getAllByText('Delete')[0])
      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith('Failed to delete resume')
      })
    })

    it('shows success toast after successful deletion', async () => {
      mockFetch.mockResolvedValueOnce({ ok: true, json: async () => mockGroups })
      mockFetch.mockResolvedValueOnce({ ok: true, json: async () => ({ success: true }) })
      render(<VersionsClient userName="Test User" userId="user-123" />)
      await waitFor(() => {
        expect(screen.queryByText('Loading your saved resumes...')).not.toBeInTheDocument()
      })
      fireEvent.click(screen.getAllByText('Delete')[0])
      await waitFor(() => {
        expect(toast.success).toHaveBeenCalledWith('"My First Resume v2" deleted successfully')
      })
    })
  })

  describe('Error Handling', () => {
    it('shows error toast when fetch fails', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'))
      render(<VersionsClient userName="Test User" userId="user-123" />)
      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith('Failed to load saved resumes')
      })
    })
  })
})
