export interface RetryConfig {
  maxAttempts?: number;
  retryDelay?: number;
}

export interface RetryResult<T> {
  result: T;
  attempts: number;
}

/**
 * Retries a function with exponential backoff
 * @param fn The function to retry
 * @param config Retry configuration
 * @returns The result of the function
 */
export async function retry<T>(
  fn: () => Promise<T>,
  config: RetryConfig = {}
): Promise<RetryResult<T>> {
  const maxAttempts = config.maxAttempts ?? 3;
  const retryDelay = config.retryDelay ?? 1000;
  let attempts = 0;
  let lastError: Error | null = null;

  while (attempts < maxAttempts) {
    try {
      const result = await fn();
      return { result, attempts: attempts + 1 };
    } catch (error) {
      attempts++;
      lastError = error as Error;

      if (attempts === maxAttempts) {
        break;
      }

      const delay = retryDelay * Math.pow(2, attempts - 1);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }

  throw {
    error: lastError,
    attempts,
    message: `Operation failed after ${attempts} attempts`
  };
}