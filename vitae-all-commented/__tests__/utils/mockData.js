// ─────────────────────────────────────────────────────────────
// FILE: __tests__/utils/mockData.js
// PURPOSE: This file contains fake data used across all tests.
//          Real tests can't talk to the real database — so instead,
//          they use this fake data. Every test file that needs
//          sample users, work items, or item types imports from here.
//          Having all fake data in one place means if the data structure
//          changes, we only update it once.
// ─────────────────────────────────────────────────────────────

// A fake user object matching what Clerk returns for a signed-in user.
// Tests that need "a user is logged in" use this.
export const mockUser = {
  id: 'user_2mAbCdEfGhIjKl',      // Fake Clerk user ID (Clerk IDs start with "user_")
  email: 'test@example.com',       // Fake email address
  firstName: 'Test',               // Fake first name
  lastName: 'User',                // Fake last name
}

// ── WORK CONTENT OBJECTS ──────────────────────────────────────────────────
// These are the "content" part of a work experience item.
// They match the WorkContent type defined in lib/types.ts.

// Fake work experience #1 — a completed job at a tech company.
export const mockWorkContent1 = {
  org: 'Tech Corp',                    // Company name
  role: 'Software Engineer',           // Job title
  start: '2022-01-15',                 // Start date (ISO format)
  end: '2024-01-30',                   // End date (completed job)
  bullets: [                           // List of achievements/responsibilities
    'Developed full-stack applications using React and Node.js',
    'Implemented authentication system',
    'Collaborated with team'
  ],
  skills: ['React', 'Node.js', 'TypeScript', 'PostgreSQL', 'Next.js'] // Skills used
}

// Fake work experience #2 — an earlier completed job at a startup.
export const mockWorkContent2 = {
  org: 'Startup Inc',
  role: 'Junior Developer',
  start: '2020-06-01',
  end: '2021-12-31',
  bullets: [
    'Built responsive web interfaces',
    'Worked with REST APIs'
  ],
  skills: ['JavaScript', 'HTML', 'CSS', 'Git']
}

// Fake work experience #3 — a current/ongoing freelance position.
export const mockWorkContent3 = {
  org: 'Freelance',
  role: 'Web Developer',
  start: '2023-03-01',
  end: null,    // null means "still working here" — no end date
  bullets: [
    'Created custom websites for clients',
    'Maintained and updated existing projects'
  ],
  skills: ['React', 'TailwindCSS', 'Firebase']
}

// ── CANON ITEMS ───────────────────────────────────────────────────────────
// A CanonItem is a complete record in the database — it wraps WorkContent
// with metadata like id, user_id, created_at, etc.
// These match the CanonItem<WorkContent> type in lib/types.ts.

// Fake canon item #1 — wraps mockWorkContent1
export const mockWorkItem1 = {
  id: 'canon_work_1abc',                   // Unique ID for this item in the database
  user_id: 'user_2mAbCdEfGhIjKl',          // Which user this belongs to
  item_type_id: 'type_work_123',           // What type of item this is (Work Experience)
  title: 'Software Engineer at Tech Corp', // Display title (shown in the UI)
  position: 0,                             // Sort order (0 = first in the list)
  content: mockWorkContent1,               // The actual work experience data
  created_at: '2024-01-20T10:00:00Z',      // When this was created (ISO timestamp)
  updated_at: '2024-01-20T10:00:00Z'       // When this was last modified
}

// Fake canon item #2 — wraps mockWorkContent2
export const mockWorkItem2 = {
  id: 'canon_work_2def',
  user_id: 'user_2mAbCdEfGhIjKl',
  item_type_id: 'type_work_123',
  title: 'Junior Developer at Startup Inc',
  position: 1,                             // Second in the list
  content: mockWorkContent2,
  created_at: '2024-01-18T14:30:00Z',
  updated_at: '2024-01-18T14:30:00Z'
}

// Fake canon item #3 — wraps mockWorkContent3
export const mockWorkItem3 = {
  id: 'canon_work_3ghi',
  user_id: 'user_2mAbCdEfGhIjKl',
  item_type_id: 'type_work_123',
  title: 'Freelance Web Developer',
  position: 2,                             // Third in the list
  content: mockWorkContent3,
  created_at: '2024-01-15T09:00:00Z',
  updated_at: '2024-01-15T09:00:00Z'
}

// An array containing all three work items — useful when a test needs a full list.
export const mockWorkItems = [mockWorkItem1, mockWorkItem2, mockWorkItem3]

// ── ITEM TYPES ────────────────────────────────────────────────────────────
// Item types define what categories of career items exist
// (Work Experience, Education, Projects, Skills, etc.)
// This matches the ItemType type in lib/types.ts.
export const mockItemTypes = [
  {
    id: 'type_work_123',           // Unique ID for this type
    name: 'work',                  // Internal name (used in code)
    display_name: 'Work Experience', // Human-readable name (shown in the UI)
    schema: {},                    // JSON schema defining the structure (empty in mock)
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z'
  },
  {
    id: 'type_education_456',
    name: 'education',
    display_name: 'Education',
    schema: {},
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z'
  }
]

// ── STATS ─────────────────────────────────────────────────────────────────
// Stats are a summary count of how many items exist per type.
// The home page displays these counts in the filter tabs.
export const mockStats = {
  total: 3,          // Total number of career items across all types
  byType: [
    // How many items of each type exist
    { id: 'type_work_123', name: 'Work Experience', count: 3 },
    { id: 'type_education_456', name: 'Education', count: 0 }
  ]
}

// ── API INPUT SHAPES ──────────────────────────────────────────────────────
// These represent the data shape for creating or updating items.
// Tests that check form submission use these.

// What data gets sent when creating a new work item.
export const mockCreateWorkInput = {
  title: 'New Position',
  position: 3,   // Goes at the end of the list
  content: {
    org: 'New Company',
    role: 'Senior Engineer',
    start: '2024-02-01',
    end: null,
    bullets: ['First bullet point', 'Second bullet point'],
    skills: ['React', 'TypeScript', 'AWS']
  }
}

// What data gets sent when updating an existing work item.
export const mockPatchWorkInput = {
  title: 'Updated Title',
  position: 0,
  content: {
    org: 'Updated Company',
    role: 'Updated Role',
    start: '2024-01-01',
    end: '2024-12-31',
    bullets: ['Updated bullet'],
    skills: ['Updated', 'Skills']
  }
}

// ── MOCK API RESPONSES ────────────────────────────────────────────────────
// Fake HTTP response objects for tests that simulate API calls.
export const mockApiResponses = {
  success: {
    status: 200,              // HTTP 200 = OK (successful GET/PUT)
    data: mockWorkItems       // Returns the full list of items
  },
  created: {
    status: 201,              // HTTP 201 = Created (successful POST — new item made)
    data: mockWorkItem1       // Returns the newly created item
  },
  error: {
    status: 500,              // HTTP 500 = Internal Server Error (something went wrong)
    error: 'Internal server error'
  },
  unauthorized: {
    status: 401,              // HTTP 401 = Unauthorized (user not logged in)
    error: 'Unauthorized'
  }
}
