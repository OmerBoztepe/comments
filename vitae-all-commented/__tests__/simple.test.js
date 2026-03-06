// ─────────────────────────────────────────────────────────────
// FILE: __tests__/simple.test.js
// PURPOSE: A basic sanity check — verifies that Jest itself is
//          set up and running correctly. These tests don't test
//          any of our app's features. If these fail, the problem
//          is with the testing setup itself, not our code.
// ─────────────────────────────────────────────────────────────

// describe() groups related tests under a label.
// 'My First Tests' is the group name — it shows up in the test output.
describe('My First Tests', () => {
  
  // test() is the same as it() — both define a single test.
  // (They're interchangeable in Jest. 'it' reads more like English: "it does X".)
  
  // Test 1: Checks that basic math works.
  // If Jest is broken, even 1+1 wouldn't work. So this is the simplest possible check.
  test('simple math test', () => {
    // expect(value).toBe(expected) checks that value equals expected.
    // If 1+1 doesn't equal 2, Jest is fundamentally broken.
    expect(1 + 1).toBe(2)
  })
  
  // Test 2: Checks that string comparison works.
  // Verifies we can create a string and compare it — basic JavaScript sanity check.
  test('string test', () => {
    // Create a string variable.
    const greeting = 'Hello Vitae'
    // Check that the variable contains exactly 'Hello Vitae'.
    expect(greeting).toBe('Hello Vitae')
  })
  
  // Test 3: Checks that object property access works.
  // .toBeDefined() means: "this value exists and is not undefined."
  test('check if value exists', () => {
    // Create a simple object with a "name" property.
    const user = { name: 'Test User' }
    // Check that user.name exists (is not undefined).
    expect(user.name).toBeDefined()
  })
})
