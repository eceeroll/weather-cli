import { TimeoutError } from "./errors";

/**
 * Waits for `promise`, but rejects with a TimeoutError if it is not settled
 * within `ms` milliseconds.
 *
 * Note: this only stops waiting. It does not cancel the underlying work
 * (for a fetch request that would need an AbortController).
 */
export async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
    let timer: ReturnType<typeof setTimeout> | undefined;

    const timeoutPromise = new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new TimeoutError(ms)), ms);
    });

    try {
        return await Promise.race([promise, timeoutPromise]);
    } finally {
        // Without this the pending timer keeps the process alive.
        clearTimeout(timer);
    }
}

/**
 * Calls `fn` up to `times` times (at least 1) and returns the first result.
 * If every attempt fails, throws the error of the last attempt.
 */
export async function retry<T>(fn: () => Promise<T>, times: number): Promise<T> {
    let lastError: unknown;

    for (let attempt = 1; attempt <= times; attempt++) {
        try {
            return await fn();
        } catch (error: unknown) {
            lastError = error;
        }
    }

    throw lastError;
}