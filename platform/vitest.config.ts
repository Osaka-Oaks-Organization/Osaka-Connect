import { defineConfig } from 'vitest/config';
import path from 'path';
import fs from 'fs';

// Check if setup file exists locally, otherwise try workspace root
const localSetup = './vitest.setup.ts';
const rootSetup = path.resolve(__dirname, 'vitest.setup.ts');
const setupFiles = fs.existsSync(localSetup) 
  ? [localSetup] 
  : fs.existsSync(rootSetup) 
    ? [rootSetup] 
    : [];

export default defineConfig({
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles,
    passWithNoTests: true,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov', 'cobertura'],
      reportsDirectory: './coverage',
      exclude: [
        'node_modules/',
        'dist/',
        'build/',
        '.next/',
        '**/*.config.*',
        '**/*.d.ts',
        '**/types/**',
        '**/__tests__/**',
        '**/*.test.*',
        '**/*.spec.*',
      ],
      all: true,
      lines: 70,
      functions: 70,
      branches: 70,
      statements: 70,
    },
    reporters: ['default', 'junit'],
    outputFile: {
      junit: './junit.xml',
    },
    include: ['**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}'],
    exclude: ['node_modules', 'dist', '.next', 'build'],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './'),
    },
  },
});
