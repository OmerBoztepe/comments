// ─────────────────────────────────────────────────────────────
// FILE: __tests__/simple.test.js
// SPRINT 1 — Testing Infrastructure
//
// GOAL: A quick sanity check that Jest itself is running.
// If this test fails, the problem is with the test setup (jest.config.js,
// jest.setup.js), not with any application code.
// ─────────────────────────────────────────────────────────────

describe('My First Tests', () => {
  test('simple math test', () => {
    expect(1 + 1).toBe(2)
  })

  test('string test', () => {
    const greeting = 'Hello Vitae'
    expect(greeting).toBe('Hello Vitae')
  })

  test('check if value exists', () => {
    const user = { name: 'Test User' }
    expect(user.name).toBeDefined()
  })
})
