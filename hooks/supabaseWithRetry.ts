/**
 * Utility to wrap Supabase queries with timeout and retry logic
 * to handle intermittent connection issues
 */

export interface RetryOptions {
  maxRetries?: number;
  timeoutMs?: number;
  retryDelayMs?: number;
  onRetry?: (attempt: number, error: Error) => void;
}

/**
 * Wraps a Supabase query with timeout and automatic retry logic
 * 
 * @example
 * const result = await withRetry(
 *   () => supabase.from('profiles').select('*').eq('id', userId).single(),
 *   { maxRetries: 3, timeoutMs: 8000 }
 * );
 */
export async function withRetry<T>(
  queryFn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const {
    maxRetries = 2,
    timeoutMs = 10000,
    retryDelayMs = 2000,
    onRetry,
  } = options;

  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      console.log(`[withRetry] Attempt ${attempt + 1}/${maxRetries + 1}`);

      // Create timeout promise
      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Query timeout')), timeoutMs)
      );

      // Race between query and timeout
      const result = await Promise.race([queryFn(), timeoutPromise]);

      console.log(`[withRetry] ✓ Success on attempt ${attempt + 1}`);
      return result;
    } catch (error) {
      lastError = error as Error;
      console.error(`[withRetry] ✗ Failed attempt ${attempt + 1}:`, lastError.message);

      if (attempt < maxRetries) {
        console.log(`[withRetry] Retrying in ${retryDelayMs}ms...`);
        if (onRetry) {
          onRetry(attempt + 1, lastError);
        }
        await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
      }
    }
  }

  // All retries failed
  console.error(`[withRetry] All ${maxRetries + 1} attempts failed`);
  throw lastError || new Error('Query failed after all retries');
}

/**
 * Wraps a Supabase auth operation with timeout and retry logic
 */
export async function withAuthRetry<T>(
  authFn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  return withRetry(authFn, {
    maxRetries: 2,
    timeoutMs: 10000,
    retryDelayMs: 1500,
    ...options,
  });
}

