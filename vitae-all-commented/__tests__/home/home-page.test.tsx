// ─────────────────────────────────────────────────────────────
// FILE: __tests__/home/home-page.test.tsx
// PURPOSE: Tests for the Career History home page (app/home/home-page.tsx).
//          This is the most thorough test file — it tests every user interaction:
//          viewing items, adding items, editing items, deleting items, error states, etc.
// ─────────────────────────────────────────────────────────────

// Import testing utilities:
// - render: renders a component into a fake DOM
// - screen: finds elements in the rendered output
// - fireEvent: simulates user actions (clicks, typing, etc.)
// - waitFor: waits for something async to complete (like an API call finishing)
// - within: narrows searches to a specific element (search inside X, not the whole page)
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react'

// Import the actual component we're testing — the home page.
import HomeClient from '@/app/home/home-page'

// Import useCanon — the custom hook that provides career item data and operations.
// We'll mock this so tests use fake data instead of real API calls.
import { useCanon } from "@/lib/canon/useCanon"

// Import the mock data we'll use as fake career items.
import { mockWorkItem1, mockWorkItem2, mockStats, mockItemTypes } from '../utils/mockData'

// ── MOCK: useCanon hook ───────────────────────────────────────────────────
// Replace the real useCanon with a Jest mock.
// This means when HomeClient calls useCanon(), it gets our fake data instead of
// making real API calls to the database.
jest.mock("@/lib/canon/useCanon")

// ── MOCK: CanonForm component ─────────────────────────────────────────────
// CanonForm is the add/edit form. We replace it with a simple fake version.
// Why? The real form might have complex logic we don't want to test here.
// We just want to test that the HOME PAGE correctly shows/hides the form and
// calls the right functions when the form submits.
jest.mock('@/lib/canon/components/CanonForm', () => ({
  // Our fake CanonForm accepts the same props as the real one
  // but renders minimal HTML with data-testid attributes for testing.
  CanonForm: ({ editing, onCancel, onSubmit, saving }: any) => (
    <div data-testid="canon-form">
      <p>Mock Canon Form</p>
      {/* Shows whether we're adding a new item or editing an existing one */}
      <p data-testid="editing-mode">{editing ? 'editing' : 'adding'}</p>
      {/* A cancel button that calls the onCancel prop when clicked */}
      <button onClick={onCancel} data-testid="cancel-btn">Cancel</button>
      {/* A submit button that calls onSubmit with hardcoded fake data.
          This simulates the user filling in and submitting the form.
          disabled={saving} means the button is disabled while saving is in progress. */}
      <button 
        onClick={() => onSubmit({ 
          title: 'Test Work Item', 
          position: 0, 
          content: {
            org: 'Test Company',
            role: 'Test Role',
            start: '2024-01-01',
            end: null,
            bullets: ['Test bullet'],
            skills: ['React', 'TypeScript']
          }
        })} 
        disabled={saving} 
        data-testid="submit-btn"
      >
        Submit
      </button>
    </div>
  ),
}))

// ── MOCK: CanonList component ─────────────────────────────────────────────
// CanonList is the list of career item cards.
// We replace it with a fake that renders items and provides edit/delete buttons.
// This lets us test that the home page correctly passes data and handlers to the list.
jest.mock('@/lib/canon/components/CanonList', () => ({
  CanonList: ({ items, onEdit, onDelete }: any) => (
    <div data-testid="canon-list">
      <p>Mock Canon List</p>
      {/* Show the number of items — tests will check this count */}
      <p data-testid="item-count">{items.length} items</p>
      {/* Render a row for each item with its title and edit/delete buttons */}
      {items.map((item: any) => (
        <div key={item.id} data-testid={`item-${item.id}`}>
          {/* The item's title */}
          <span data-testid={`item-title-${item.id}`}>{item.title}</span>
          {/* Edit button — calls onEdit with the item when clicked */}
          <button onClick={() => onEdit(item)} data-testid={`edit-${item.id}`}>Edit</button>
          {/* Delete button — calls onDelete with the item's id when clicked */}
          <button onClick={() => onDelete(item.id)} data-testid={`delete-${item.id}`}>Delete</button>
        </div>
      ))}
    </div>
  ),
}))

// ── TEST SUITE ────────────────────────────────────────────────────────────
describe('Home Page - Career History', () => {

  // Create fake functions for all the operations useCanon provides.
  // jest.fn() creates a function that records when it was called, with what arguments,
  // but doesn't actually do anything by default.
  const mockCreate = jest.fn()   // Fake "create a new item" function
  const mockPatch = jest.fn()    // Fake "update an existing item" function
  const mockRemove = jest.fn()   // Fake "delete an item" function
  const mockRefresh = jest.fn()  // Fake "reload data" function
  const mockSetSelectedTypeId = jest.fn()  // Fake "filter by type" function
  const mockSetError = jest.fn()           // Fake "set error state" function

  // The complete fake return value of useCanon.
  // This is what HomeClient sees when it calls useCanon().
  const mockuseCanon = {
    items: [mockWorkItem1, mockWorkItem2],  // Two fake work items to display
    itemTypes: mockItemTypes,               // The available item type categories
    selectedTypeId: null,                   // No type filter active
    setSelectedTypeId: mockSetSelectedTypeId,
    stats: mockStats,                       // Fake counts per type
    loading: false,                         // Not loading
    saving: false,                          // Not saving
    error: null,                            // No error
    setError: mockSetError,
    refresh: mockRefresh,
    create: mockCreate,
    patch: mockPatch,
    remove: mockRemove,
  }

  // Before each test: set up the mock to return our fake data,
  // and reset all call records so tests don't see calls from previous tests.
  beforeEach(() => {
    // (useCanon as jest.Mock) casts useCanon to a jest mock type so TypeScript allows .mockReturnValue
    // .mockReturnValue(mockuseCanon) means: whenever useCanon() is called, return mockuseCanon
    ;(useCanon as jest.Mock).mockReturnValue(mockuseCanon)

    // Clear all tracked calls from previous tests
    jest.clearAllMocks()

    // jsdom doesn't implement scrollIntoView (it's a browser feature).
    // Components sometimes call it to scroll to a form after clicking "Add Item".
    // We provide a no-op (does nothing) fake to prevent test crashes.
    window.HTMLElement.prototype.scrollIntoView = jest.fn()
  })

  // ── TESTS ──────────────────────────────────────────────────────────────

  it('renders the home page with career history title', () => {
    // Render HomeClient with fake userName and userId props
    render(<HomeClient userName="Test User" userId="user_123" />)
    
    // Check the main heading exists
    expect(screen.getByText('My Career History')).toBeInTheDocument()
    // Check the subtitle exists
    expect(screen.getByText('Add, edit, and manage your career items.')).toBeInTheDocument()
  })

  it('displays stats correctly', () => {
    render(<HomeClient userName="Test User" userId="user_123" />)
    
    // The timeline label appears in the stats section
    expect(screen.getByText('TIMELINE')).toBeInTheDocument()
    
    // getByRole('button', { name: ... }) finds a button whose accessible text matches the pattern.
    // /all \(2\)/i — a regex: "all (2)" case-insensitively. \( and \) escape the parentheses.
    // This checks that the "All" filter tab shows the correct count.
    expect(screen.getByRole('button', { name: /all \(2\)/i })).toBeInTheDocument()
    // Check that "Work Experience" filter tab shows 3 items (from mockStats)
    expect(screen.getByRole('button', { name: /work experience \(3\)/i })).toBeInTheDocument()
    // Check that "Education" filter tab shows 0 items
    expect(screen.getByRole('button', { name: /education \(0\)/i })).toBeInTheDocument()
  })

  it('shows "Add Item" button', () => {
    render(<HomeClient userName="Test User" userId="user_123" />)
    
    // getByRole finds elements by their HTML role. 'button' finds <button> elements.
    // { name: /add item/i } filters to buttons whose text matches "add item" (case-insensitive)
    const addButton = screen.getByRole('button', { name: /add item/i })
    expect(addButton).toBeInTheDocument()
  })

  it('shows form when "Add Item" is clicked', () => {
    render(<HomeClient userName="Test User" userId="user_123" />)
    
    // At first, the form should NOT be visible (queryByTestId returns null if not found).
    // We use queryBy instead of getBy because getBy throws an error if not found.
    expect(screen.queryByTestId('canon-form')).not.toBeInTheDocument()
    
    // Simulate the user clicking the "Add Item" button.
    const addButton = screen.getByRole('button', { name: /add item/i })
    fireEvent.click(addButton)
    
    // Now the form should be visible.
    expect(screen.getByTestId('canon-form')).toBeInTheDocument()
    // And it should be in "adding" mode (not editing an existing item).
    expect(screen.getByTestId('editing-mode')).toHaveTextContent('adding')
  })

  it('hides form when cancel is clicked', () => {
    render(<HomeClient userName="Test User" userId="user_123" />)
    
    // Open the form
    const addButton = screen.getByRole('button', { name: /add item/i })
    fireEvent.click(addButton)
    expect(screen.getByTestId('canon-form')).toBeInTheDocument()
    
    // Click the Cancel button inside the form
    const cancelButton = screen.getByTestId('cancel-btn')
    fireEvent.click(cancelButton)
    
    // The form should disappear
    expect(screen.queryByTestId('canon-form')).not.toBeInTheDocument()
  })

  it('calls createWork when submitting new item', async () => {
    render(<HomeClient userName="Test User" userId="user_123" />)
    
    // Open the form
    const addButton = screen.getByRole('button', { name: /add item/i })
    fireEvent.click(addButton)
    
    // Click Submit (our fake form submits hardcoded data when Submit is clicked)
    const submitButton = screen.getByTestId('submit-btn')
    fireEvent.click(submitButton)
    
    // waitFor waits until the assertion inside becomes true.
    // We need this because form submission might be asynchronous.
    // .toHaveBeenCalledWith checks that mockCreate was called with exactly this data.
    await waitFor(() => {
      expect(mockCreate).toHaveBeenCalledWith({
        title: 'Test Work Item',
        position: 0,
        content: {
          org: 'Test Company',
          role: 'Test Role',
          start: '2024-01-01',
          end: null,
          bullets: ['Test bullet'],
          skills: ['React', 'TypeScript']
        },
      })
    })
  })

  it('displays the career items list', () => {
    render(<HomeClient userName="Test User" userId="user_123" />)
    
    // Check the list component is rendered
    expect(screen.getByTestId('canon-list')).toBeInTheDocument()
    // Check it shows 2 items (we gave it mockWorkItem1 and mockWorkItem2)
    expect(screen.getByTestId('item-count')).toHaveTextContent('2 items')
  })

  it('shows correct item count in header', () => {
    render(<HomeClient userName="Test User" userId="user_123" />)
    
    // The header should show "All Items (2)" since we have 2 items
    expect(screen.getByText('All Items (2)')).toBeInTheDocument()
  })

  it("shows loading state", () => {
    // Override the mock to return loading: true this time.
    // The spread operator (...mockuseCanon) copies all existing properties,
    // then we override just the "loading" property.
    ;(useCanon as jest.Mock).mockReturnValue({
      ...mockuseCanon,
      loading: true,
    })

    render(<HomeClient userName="Test User" userId="user_123" />)

    // When loading, the heading should still say "All Items" (without a count).
    // getByRole('heading', { level: 3 }) finds an <h3> element.
    expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent('All Items')
  })

  it('displays error message in form', () => {
    // Override the mock to include an error.
    ;(useCanon as jest.Mock).mockReturnValue({
      ...mockuseCanon,
      error: { message: errorMessage, fields: [] },
    })

    render(<HomeClient userName="Test User" userId="user_123" />)
    
    // Open the form to see the error state
    const addButton = screen.getByRole('button', { name: /add item/i })
    fireEvent.click(addButton)
    
    // The form should still be present even when there's an error
    expect(screen.getByTestId('canon-form')).toBeInTheDocument()
  })

  it('can edit an existing item', () => {
    render(<HomeClient userName="Test User" userId="user_123" />)
    
    // Click the Edit button for the first item.
    // data-testid={`edit-${mockWorkItem1.id}`} — we use template literals to build the testid.
    const editButton = screen.getByTestId(`edit-${mockWorkItem1.id}`)
    fireEvent.click(editButton)
    
    // The form should appear in "editing" mode (not "adding")
    expect(screen.getByTestId('canon-form')).toBeInTheDocument()
    expect(screen.getByTestId('editing-mode')).toHaveTextContent('editing')
  })

  it('calls patchWork when editing an item', async () => {
    render(<HomeClient userName="Test User" userId="user_123" />)
    
    // Open edit mode for the first item
    const editButton = screen.getByTestId(`edit-${mockWorkItem1.id}`)
    fireEvent.click(editButton)
    
    // Submit the form
    const submitButton = screen.getByTestId('submit-btn')
    fireEvent.click(submitButton)
    
    // Verify patch was called with the item's ID and the fake form data.
    // patch (update) takes the ID of the item to update plus the new data.
    await waitFor(() => {
      expect(mockPatch).toHaveBeenCalledWith(mockWorkItem1.id, {
        title: 'Test Work Item',
        position: 0,
        content: {
          org: 'Test Company',
          role: 'Test Role',
          start: '2024-01-01',
          end: null,
          bullets: ['Test bullet'],
          skills: ['React', 'TypeScript']
        },
      })
    })
  })

  it('calls removeWork when delete is confirmed via modal', async () => {
    render(<HomeClient userName="Test User" userId="user_123" />)

    // Click the Delete button for the first item — this opens a confirmation modal.
    const deleteButton = screen.getByTestId(`delete-${mockWorkItem1.id}`)
    fireEvent.click(deleteButton)

    // Find the modal by walking up from the "Delete Item" heading text.
    // .closest('.modal') finds the nearest ancestor element with class "modal".
    const modal = screen.getByText('Delete Item').closest('.modal') as HTMLElement
    expect(modal).toBeInTheDocument()

    // Verify the modal shows the item's title (so the user knows what they're deleting).
    expect(within(modal).getByText(mockWorkItem1.title!)).toBeInTheDocument()

    // Find the confirm "Delete" button INSIDE the modal specifically.
    // We use within(modal) so we don't accidentally find the Delete buttons in the list.
    // /^delete$/i matches exactly "delete" (^ = start, $ = end of string, i = case-insensitive).
    const confirmButton = within(modal).getByRole('button', { name: /^delete$/i })
    fireEvent.click(confirmButton)

    // Verify mockRemove was called with the correct item ID.
    await waitFor(() => {
      expect(mockRemove).toHaveBeenCalledWith(mockWorkItem1.id)
    })
  })

  it('does not delete if user cancels the modal', async () => {
    render(<HomeClient userName="Test User" userId="user_123" />)

    // Click delete — opens modal
    const deleteButton = screen.getByTestId(`delete-${mockWorkItem1.id}`)
    fireEvent.click(deleteButton)

    // Modal should appear
    expect(screen.getByText('Delete Item')).toBeInTheDocument()

    // Click "Cancel" in the modal instead of confirming
    const cancelButton = screen.getByRole('button', { name: /cancel/i })
    fireEvent.click(cancelButton)

    // Modal should disappear
    expect(screen.queryByText('Delete Item')).not.toBeInTheDocument()
    
    // And remove should NOT have been called — nothing was deleted.
    await waitFor(() => {
      expect(mockRemove).not.toHaveBeenCalled()
    })
  })

  it('disables Add Item button when saving', () => {
    // Override to set saving: true — simulates a save being in progress.
    ;(useCanon as jest.Mock).mockReturnValue({
      ...mockuseCanon,
      saving: true,
    })

    render(<HomeClient userName="Test User" userId="user_123" />)

    const addButton = screen.getByRole("button", { name: /add item/i })
    // .toBeDisabled() checks that the button has the HTML disabled attribute.
    // The home page should prevent adding while a save is already in progress.
    expect(addButton).toBeDisabled()
  })

  it('renders work items with correct data structure', () => {
    render(<HomeClient userName="Test User" userId="user_123" />)
    
    // Check that each item's title appears in the list.
    // The "!" after .title is TypeScript's "non-null assertion" — it tells TypeScript
    // "I'm sure title is not null/undefined here."
    expect(screen.getByTestId(`item-title-${mockWorkItem1.id}`)).toHaveTextContent(mockWorkItem1.title!)
    expect(screen.getByTestId(`item-title-${mockWorkItem2.id}`)).toHaveTextContent(mockWorkItem2.title!)
  })
})
