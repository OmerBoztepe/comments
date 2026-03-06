// ─────────────────────────────────────────────────────────────
// FILE: __tests__/home/home-page.test.tsx
// SPRINT 1 — Testing Infrastructure
//
// GOAL: Verify the Career History page works correctly —
// adding items, editing, deleting, form visibility, stats display.
//
// HOW: We mock useCanon (the data hook) and the child components
// (CanonForm, CanonList) so we only test home-page.tsx's own logic,
// not the logic of every component it uses.
// ─────────────────────────────────────────────────────────────

import { render, screen, fireEvent, waitFor, within } from '@testing-library/react'
import HomeClient from '@/app/home/home-page'
import { useCanon } from "@/lib/canon/useCanon"
import { mockWorkItem1, mockWorkItem2, mockStats, mockItemTypes } from '../utils/mockData'

// Mock useCanon — we control what "state" it returns in each test
jest.mock("@/lib/canon/useCanon")

// Mock CanonForm with a simplified version that exposes the same callbacks
// We don't want to test CanonForm's internals here, just that home-page
// calls the right functions when the form fires events.
jest.mock('@/lib/canon/components/CanonForm', () => ({
  CanonForm: ({ editing, onCancel, onSubmit, saving }: any) => (
    <div data-testid="canon-form">
      <p data-testid="editing-mode">{editing ? 'editing' : 'adding'}</p>
      <button onClick={onCancel} data-testid="cancel-btn">Cancel</button>
      <button
        onClick={() => onSubmit({
          title: 'Test Work Item',
          position: 0,
          content: { org: 'Test Company', role: 'Test Role', start: '2024-01-01', end: null, bullets: ['Test bullet'], skills: ['React', 'TypeScript'] }
        })}
        disabled={saving}
        data-testid="submit-btn"
      >
        Submit
      </button>
    </div>
  ),
}))

// Mock CanonList — simplified version that exposes edit/delete buttons per item
jest.mock('@/lib/canon/components/CanonList', () => ({
  CanonList: ({ items, onEdit, onDelete }: any) => (
    <div data-testid="canon-list">
      <p data-testid="item-count">{items.length} items</p>
      {items.map((item: any) => (
        <div key={item.id} data-testid={`item-${item.id}`}>
          <span data-testid={`item-title-${item.id}`}>{item.title}</span>
          <button onClick={() => onEdit(item)} data-testid={`edit-${item.id}`}>Edit</button>
          <button onClick={() => onDelete(item.id)} data-testid={`delete-${item.id}`}>Delete</button>
        </div>
      ))}
    </div>
  ),
}))

describe('Home Page - Career History', () => {
  // All the mock functions that the home page expects from useCanon
  const mockStartAdd = jest.fn()
  const mockStartEdit = jest.fn()
  const mockCancel = jest.fn()
  const mockSubmit = jest.fn()
  const mockDel = jest.fn()
  const mockCancelDelete = jest.fn()
  const mockConfirmDelete = jest.fn()
  const mockSetSelectedTypeId = jest.fn()

  // Base mock state — overridden per test where needed
  const baseMock = {
    items: [mockWorkItem1, mockWorkItem2],
    itemTypes: mockItemTypes,
    selectedTypeId: null,
    setSelectedTypeId: mockSetSelectedTypeId,
    stats: mockStats,
    loading: false,
    saving: false,
    error: null,
    setError: jest.fn(),
    refresh: jest.fn(),
    create: jest.fn(),
    patch: jest.fn(),
    remove: jest.fn(),
    isAddingItem: false,
    editingItem: null,
    deletingItem: null,
    isDeleting: false,
    formRef: { current: null },
    getLastEditedDate: () => null,
    startAdd: mockStartAdd,
    startEdit: mockStartEdit,
    cancel: mockCancel,
    submit: mockSubmit,
    del: mockDel,
    cancelDelete: mockCancelDelete,
    confirmDelete: mockConfirmDelete,
  }

  beforeEach(() => {
    (useCanon as jest.Mock).mockReturnValue(baseMock)
    jest.clearAllMocks()
    window.HTMLElement.prototype.scrollIntoView = jest.fn()
  })

  it('renders the home page with career history title', () => {
    render(<HomeClient userName="Test User" userId="user_123" />)
    expect(screen.getByText('My Career History')).toBeInTheDocument()
  })

  // ── SPRINT 1 GOAL: Stats display correctly ───────────────────
  it('displays stats correctly', () => {
    render(<HomeClient userName="Test User" userId="user_123" />)
    expect(screen.getByText('TIMELINE')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /all \(2\)/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /work experience \(3\)/i })).toBeInTheDocument()
  })

  it('shows "Add Item" button', () => {
    render(<HomeClient userName="Test User" userId="user_123" />)
    expect(screen.getByRole('button', { name: /add item/i })).toBeInTheDocument()
  })

  // ── SPRINT 1 GOAL: Add form shows/hides correctly ────────────
  it('shows form when isAddingItem is true', () => {
    (useCanon as jest.Mock).mockReturnValue({ ...baseMock, isAddingItem: true })
    render(<HomeClient userName="Test User" userId="user_123" />)
    expect(screen.getByTestId('canon-form')).toBeInTheDocument()
    expect(screen.getByTestId('editing-mode')).toHaveTextContent('adding')
  })

  it('calls startAdd when Add Item is clicked', () => {
    render(<HomeClient userName="Test User" userId="user_123" />)
    fireEvent.click(screen.getByRole('button', { name: /add item/i }))
    expect(mockStartAdd).toHaveBeenCalled()
  })

  it('hides form when isAddingItem is false', () => {
    render(<HomeClient userName="Test User" userId="user_123" />)
    expect(screen.queryByTestId('canon-form')).not.toBeInTheDocument()
  })

  it('calls cancel when cancel button is clicked', () => {
    (useCanon as jest.Mock).mockReturnValue({ ...baseMock, isAddingItem: true })
    render(<HomeClient userName="Test User" userId="user_123" />)
    fireEvent.click(screen.getByTestId('cancel-btn'))
    expect(mockCancel).toHaveBeenCalled()
  })

  it('calls submit when form is submitted', async () => {
    (useCanon as jest.Mock).mockReturnValue({ ...baseMock, isAddingItem: true })
    render(<HomeClient userName="Test User" userId="user_123" />)
    fireEvent.click(screen.getByTestId('submit-btn'))
    await waitFor(() => {
      expect(mockSubmit).toHaveBeenCalled()
    })
  })

  it('displays the career items list', () => {
    render(<HomeClient userName="Test User" userId="user_123" />)
    expect(screen.getByTestId('item-count')).toHaveTextContent('2 items')
  })

  // ── SPRINT 1 GOAL: Edit flow works ──────────────────────────
  it('calls startEdit when edit button is clicked', () => {
    render(<HomeClient userName="Test User" userId="user_123" />)
    fireEvent.click(screen.getByTestId(`edit-${mockWorkItem1.id}`))
    expect(mockStartEdit).toHaveBeenCalledWith(mockWorkItem1)
  })

  it('shows form in edit mode when editingItem is set', () => {
    (useCanon as jest.Mock).mockReturnValue({ ...baseMock, isAddingItem: true, editingItem: mockWorkItem1 })
    render(<HomeClient userName="Test User" userId="user_123" />)
    expect(screen.getByTestId('editing-mode')).toHaveTextContent('editing')
  })

  // ── SPRINT 1 GOAL: Delete modal works ───────────────────────
  it('shows delete modal when deletingItem is set', () => {
    (useCanon as jest.Mock).mockReturnValue({ ...baseMock, deletingItem: mockWorkItem1 })
    render(<HomeClient userName="Test User" userId="user_123" />)
    const modal = screen.getByText('Delete Item').closest('.modal') as HTMLElement
    expect(modal).toBeInTheDocument()
    expect(within(modal).getByText(mockWorkItem1.title!)).toBeInTheDocument()
  })

  it('calls confirmDelete when confirmed via modal', async () => {
    (useCanon as jest.Mock).mockReturnValue({ ...baseMock, deletingItem: mockWorkItem1 })
    render(<HomeClient userName="Test User" userId="user_123" />)
    const modal = screen.getByText('Delete Item').closest('.modal') as HTMLElement
    fireEvent.click(within(modal).getByRole('button', { name: /^delete$/i }))
    expect(mockConfirmDelete).toHaveBeenCalled()
  })

  it('disables Add Item button when saving', () => {
    (useCanon as jest.Mock).mockReturnValue({ ...baseMock, saving: true })
    render(<HomeClient userName="Test User" userId="user_123" />)
    expect(screen.getByRole("button", { name: /add item/i })).toBeDisabled()
  })
})
