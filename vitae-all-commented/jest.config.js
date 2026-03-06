// ─────────────────────────────────────────────────────────────
// FILE: jest.config.js
// PURPOSE: This file tells Jest (our testing tool) HOW to run our tests.
//          Without this file, Jest wouldn't know how to handle TypeScript,
//          Next.js imports, or our "@/" path shortcuts.
//          Think of it as the "settings file" for all our tests.
// ─────────────────────────────────────────────────────────────

// Load the Next.js Jest configuration helper.
// Next.js provides its own Jest integration (next/jest) because Next.js projects
// have special needs — like handling TypeScript, JSX, and CSS imports in tests.
// "require" is Node.js's way of importing a module (older style, before ES modules).
const nextJest = require('next/jest')

// Call nextJest with the path to our app's root folder.
// This creates a function (createJestConfig) that we'll use below.
// It pre-configures lots of things automatically so we don't have to do them manually:
// - TypeScript support
// - JSX support
// - CSS module handling
// - Font file handling
const createJestConfig = nextJest({
  // '.' means "current directory" — the root of our project.
  // Next.js needs to know where our app is to read next.config.js and .env files.
  dir: './',
})

// This is our own custom configuration that extends what Next.js already set up.
// We're adding extra settings on top.
const customJestConfig = {

  // setupFilesAfterEnv: a list of files to run BEFORE each test file.
  // Jest runs jest.setup.js before every test to set up mocks and environment.
  // '<rootDir>' is a Jest variable meaning "the root of the project".
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],

  // testEnvironment: what kind of "world" should tests run in?
  // 'jest-environment-jsdom' simulates a browser environment (window, document, etc.)
  // Our components use browser features, so we need this.
  // The alternative would be 'node' (for server-side code without browser features).
  testEnvironment: 'jest-environment-jsdom',

  // moduleNameMapper: when Jest sees certain import paths in test files,
  // it should translate them to real file paths.
  // This is needed because Next.js uses "@/" as a shortcut for the project root,
  // but Jest doesn't know what "@/" means on its own.
  moduleNameMapper: {
    // When Jest sees "@/anything", replace "@/" with the project root path.
    // Example: import Foo from "@/lib/utils" → import Foo from "/home/.../lib/utils"
    '^@/(.*)$': '<rootDir>/$1',
    // These two are more specific patterns for the lib/ and app/ folders.
    // They're somewhat redundant with the line above but ensure compatibility.
    '^@/lib/(.*)$': '<rootDir>/lib/$1',
    '^@/app/(.*)$': '<rootDir>/app/$1',
  },

  // testMatch: what file names should Jest treat as test files?
  // Jest will automatically find and run files matching these patterns.
  testMatch: [
    // Any file inside a __tests__ folder with .spec or .test extension
    '**/__tests__/**/*.(spec|test).[jt]s?(x)',
    // Any file anywhere that ends in .spec.ts, .test.tsx, etc.
    '**/?(*.)+(spec|test).[jt]s?(x)',
  ],

  // testPathIgnorePatterns: which folders should Jest SKIP when looking for tests?
  // We don't want to run tests inside node_modules (third-party libraries),
  // .next (Next.js build output), or backend (separate service, not our test scope).
  testPathIgnorePatterns: [
    '/node_modules/',
    '/.next/',
    '/backend/',
  ],

  // collectCoverageFrom: when we run "npm run test:coverage",
  // which files should be analyzed to see how much of the code is tested?
  collectCoverageFrom: [
    // Include all JS/TS files in app/ and lib/ folders
    'app/**/*.{js,jsx,ts,tsx}',
    'lib/**/*.{js,jsx,ts,tsx}',
    // Exclude TypeScript declaration files (these are just type definitions, not real code)
    '!**/*.d.ts',
    // Exclude node_modules (third-party code)
    '!**/node_modules/**',
    // Exclude the Next.js build output folder
    '!**/.next/**',
  ],
}

// Export the final combined config.
// createJestConfig merges our customJestConfig with Next.js's automatic settings.
// "module.exports" is Node.js's way of exporting something from a file.
module.exports = createJestConfig(customJestConfig)
