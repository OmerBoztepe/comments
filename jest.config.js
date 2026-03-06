// ─────────────────────────────────────────────────────────────
// FILE: jest.config.js
// SPRINT 1 — Testing Infrastructure
//
// GOAL: Make Jest able to run tests in a Next.js + TypeScript project.
//
// HOW: By default, Jest doesn't understand .tsx files, Next.js imports,
// or path aliases like @/lib/... This file configures Jest to handle all
// of that using Next.js's official Jest preset.
// ─────────────────────────────────────────────────────────────

const nextJest = require('next/jest')

// ── SPRINT 1 GOAL: Use Next.js's Jest config factory ──────────
// createJestConfig wraps our custom config with all the transforms
// Next.js needs (TypeScript, JSX, CSS modules, etc.)
// Without this, running `npm test` would fail immediately because
// Jest wouldn't know how to parse a .tsx file.
const createJestConfig = nextJest({
  dir: './',  // Path to our Next.js app root
})

const customJestConfig = {
  // Runs jest.setup.js before every test file
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],

  // jsdom simulates a browser environment so React components can render
  testEnvironment: 'jest-environment-jsdom',

  // Path aliases — maps @/lib/... to the actual folder path.
  // Without this, import { useWorkingState } from '@/lib/...' would fail in tests.
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/$1',
    '^@/lib/(.*)$': '<rootDir>/lib/$1',
    '^@/app/(.*)$': '<rootDir>/app/$1',
  },

  // Which file patterns count as test files
  testMatch: [
    '**/__tests__/**/*.(spec|test).[jt]s?(x)',
    '**/?(*.)+(spec|test).[jt]s?(x)',
  ],

  // Folders Jest should never look inside for tests
  testPathIgnorePatterns: [
    '/node_modules/',
    '/.next/',
    '/backend/',
  ],

  // Which files get included in coverage reports (npm test -- --coverage)
  collectCoverageFrom: [
    'app/**/*.{js,jsx,ts,tsx}',
    'lib/**/*.{js,jsx,ts,tsx}',
    '!**/*.d.ts',
    '!**/node_modules/**',
    '!**/.next/**',
  ],
}

module.exports = createJestConfig(customJestConfig)
