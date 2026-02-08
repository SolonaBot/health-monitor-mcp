/**
 * Test setup and helper utilities
 */

// Shorter timeouts for tests
export const TEST_TIMEOUT = 1000;
export const RETRY_DELAY = 10;
export const MAX_RETRIES = 2;

// Sleep utility with type safety
export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Test cleanup utility
export async function cleanupTests(): Promise<void> {
  await sleep(10);
  jest.clearAllMocks();
  jest.clearAllTimers();
}

// Helper to wait for condition with timeout
export async function waitForCondition(
  condition: () => boolean | Promise<boolean>,
  timeoutMs: number = TEST_TIMEOUT,
  intervalMs: number = 10
): Promise<boolean> {
  const startTime = Date.now();
  while (Date.now() - startTime < timeoutMs) {
    if (await condition()) {
      return true;
    }
    await sleep(intervalMs);
  }
  return false;
}