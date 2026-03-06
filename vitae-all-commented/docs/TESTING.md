# Testing

<!-- This is the documentation file for our testing setup.
     It's written in Markdown (.md), which is a simple text format
     where # means heading, - means bullet point, and backticks mean code. -->

## Run Tests

<!-- This tells anyone who wants to run the tests which command to type in the terminal.
     npm test is the shortcut we defined in package.json that runs Jest. -->
```
npm test
```

## What It Tests

<!-- A quick summary of what our 29 tests cover. -->
29 tests:
<!-- Sign-in and sign-up page tests: verify the auth pages render correctly with Clerk -->
- Sign-in/sign-up pages (11 tests)
<!-- Home page tests: verify career history CRUD operations work correctly -->
- Home page CRUD operations (17 tests)
<!-- Sanity check: verifies Jest itself is working -->
- Basic sanity check (1 test)

<!-- "Tests use fake data" means tests don't connect to the real database.
     They use the mockData.js file instead, so tests are fast and safe. -->
Tests use fake data.

## Troubleshooting

<!-- If tests fail or dependencies are missing, run npm install to reinstall packages. -->
```
npm install
```
<!-- Then try running tests again. -->
```
npm test
```
