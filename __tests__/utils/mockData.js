// ─────────────────────────────────────────────────────────────
// FILE: __tests__/utils/mockData.js
// SPRINT 1 — Testing Infrastructure
//
// GOAL: All test files need fake data to work with. Instead of
// each test making up its own fake user or work items, they all
// import from here — one source of truth for test data.
// ─────────────────────────────────────────────────────────────

// A fake Clerk user ID and profile
export const mockUser = {
  id: 'user_2mAbCdEfGhIjKl',
  email: 'test@example.com',
  firstName: 'Test',
  lastName: 'User',
}

// ── Fake work experience content objects ──────────────────────
// These match the structure of WorkContent in lib/types.ts
// so tests work with realistic data shapes.

export const mockWorkContent1 = {
  org: 'Tech Corp',
  role: 'Software Engineer',
  start: '2022-01-15',
  end: '2024-01-30',
  bullets: [
    'Developed full-stack applications using React and Node.js',
    'Implemented authentication system',
    'Collaborated with team'
  ],
  skills: ['React', 'Node.js', 'TypeScript', 'PostgreSQL', 'Next.js']
}

export const mockWorkContent2 = {
  org: 'Startup Inc',
  role: 'Junior Developer',
  start: '2020-06-01',
  end: '2021-12-31',
  bullets: ['Built responsive web interfaces', 'Worked with REST APIs'],
  skills: ['JavaScript', 'HTML', 'CSS', 'Git']
}

export const mockWorkContent3 = {
  org: 'Freelance',
  role: 'Web Developer',
  start: '2023-03-01',
  end: null,  // null = "currently working here"
  bullets: ['Created custom websites for clients', 'Maintained and updated existing projects'],
  skills: ['React', 'TailwindCSS', 'Firebase']
}

// ── Fake CanonItem objects ─────────────────────────────────────
// These are the full database row shape (id, user_id, item_type_id, etc.)
// with the content objects nested inside.

export const mockWorkItem1 = {
  id: 'canon_work_1abc',
  user_id: 'user_2mAbCdEfGhIjKl',
  item_type_id: 'type_work_123',
  title: 'Software Engineer at Tech Corp',
  position: 0,
  content: mockWorkContent1,
  created_at: '2024-01-20T10:00:00Z',
  updated_at: '2024-01-20T10:00:00Z'
}

export const mockWorkItem2 = {
  id: 'canon_work_2def',
  user_id: 'user_2mAbCdEfGhIjKl',
  item_type_id: 'type_work_123',
  title: 'Junior Developer at Startup Inc',
  position: 1,
  content: mockWorkContent2,
  created_at: '2024-01-18T14:30:00Z',
  updated_at: '2024-01-18T14:30:00Z'
}

export const mockWorkItem3 = {
  id: 'canon_work_3ghi',
  user_id: 'user_2mAbCdEfGhIjKl',
  item_type_id: 'type_work_123',
  title: 'Freelance Web Developer',
  position: 2,
  content: mockWorkContent3,
  created_at: '2024-01-15T09:00:00Z',
  updated_at: '2024-01-15T09:00:00Z'
}

export const mockWorkItems = [mockWorkItem1, mockWorkItem2, mockWorkItem3]

// Fake item types (the categories: Work Experience, Education, etc.)
export const mockItemTypes = [
  {
    id: 'type_work_123',
    name: 'work',
    display_name: 'Work Experience',
    schema: {},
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

// Fake stats summary used by the Career History page header
export const mockStats = {
  total: 3,
  byType: [
    { id: 'type_work_123', name: 'Work Experience', count: 3 },
    { id: 'type_education_456', name: 'Education', count: 0 }
  ]
}

// Fake input shapes for create/edit operations
export const mockCreateWorkInput = {
  title: 'New Position',
  position: 3,
  content: {
    org: 'New Company',
    role: 'Senior Engineer',
    start: '2024-02-01',
    end: null,
    bullets: ['First bullet point', 'Second bullet point'],
    skills: ['React', 'TypeScript', 'AWS']
  }
}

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

// Standard API response shapes used to mock fetch() calls in tests
export const mockApiResponses = {
  success: { status: 200, data: mockWorkItems },
  created: { status: 201, data: mockWorkItem1 },
  error: { status: 500, error: 'Internal server error' },
  unauthorized: { status: 401, error: 'Unauthorized' }
}
