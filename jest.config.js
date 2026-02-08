/** @type {import('@jest/types').Config.InitialOptions} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/src'],
  testMatch: ['**/__tests__/**/*.ts', '**/?(*.)+(spec|test).ts'],
  transform: {
    '^.+\\.ts$': ['ts-jest', {
      isolatedModules: true,
      diagnostics: {
        warnOnly: true
      }
    }]
  },
  setupFilesAfterEnv: ['<rootDir>/src/test/setup.ts'],
  verbose: true,
  collectCoverage: true,
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.d.ts',
    '!src/test/**/*.ts'
  ],
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'lcov'],
  
  // Test execution configuration
  maxWorkers: 1, // Run tests sequentially
  testTimeout: 60000, // 60 second timeout
  maxConcurrency: 1,
  
  // Memory management
  workerIdleMemoryLimit: '2GB',
  
  // Lifecycle hooks
  globalSetup: undefined,
  globalTeardown: undefined,
  
  // Error handling
  bail: 0, // Don't fail fast
  forceExit: true,
  detectOpenHandles: true,
  
  // Test filtering
  testPathIgnorePatterns: [
    '/node_modules/',
    '/dist/'
  ],
  
  // Reduces memory usage
  cache: false,
  
  // Improves error messages
  errorOnDeprecated: true,
  
  // Module resolution
  moduleDirectories: ['node_modules', 'src']
};