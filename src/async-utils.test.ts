// weather-cli - async-utils.test.ts
//
// Tests for retry and withTimeout.

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { retry, withTimeout } from "./async-utils";
import { TimeoutError } from "./errors";

// ---------- helpers ----------
// sleep(ms): Promise<void>
//   Resolves after ms milliseconds.
//
// makeFlaky(failures): () => Promise<string>
//   Rejects with new Error(`attempt ${n} failed`) on its first `failures`
//   calls (n = 1, 2, ...) and resolves "ok" after that.

function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => {
        setTimeout(resolve, ms);
    })
}

function makeFlaky(failures: number): () => Promise<string> {
    let attempt = 0;

    return async () => {
        attempt++;
        if (attempt <= failures) {
            throw new Error(`attempt ${attempt} failed`);
        }
        return "ok";
    }
}

// ---------- retry ----------
describe("retry", () => {
    it("returns the result of the first successful call and stops", async () => {
        let calls = 0;

        const flaky = makeFlaky(1);
        const fn = async (): Promise<string> => {
            calls++;
            return flaky();
        }

        const result = await retry(fn, 5);

        assert.equal(result, "ok");
        assert.equal(calls, 2);
    });

    it("retries until the function succeeds", async () => {
        let calls = 0;

        const flaky = makeFlaky(2);
        const fn = async (): Promise<string> => {
            calls++;
            return flaky();
        }

        const result = await retry(fn, 3);

        assert.equal(result, "ok");
        assert.equal(calls, 3);
    });

    it("throws the last error when every attempt fails", async () => {
        let calls = 0;

        const flaky = makeFlaky(3);
        const fn = async (): Promise<string> => {
            calls++;
            return flaky();
        }

        await assert.rejects(
            retry(fn, 3),
            { message: "attempt 3 failed" }
        );
        assert.equal(calls, 3);
    });

    it("tries only once when times is 1", async () => {
        let calls = 0;

        const fn = async (): Promise<string> => {
            calls++;
            throw new Error("rejected");
        }

        await assert.rejects(
            () => retry(fn, 1),
            { message: "rejected" }
        )

        assert.equal(calls, 1);
    });
});


// ---------- withTimeout ----------
// Use short times (tens of milliseconds) so the tests stay fast.
describe("withTimeout", () => {
    it("resolves with the value when the promise is faster than the timeout", async () => {
        const promise = new Promise((resolve) => {
            setTimeout(() => resolve("ok"), 10);
        })

        const result = await withTimeout(promise, 200);

        assert.equal(result, "ok");
    });

    it("rejects with a TimeoutError when the promise is slower", async () => {
        const promise = new Promise<string>((resolve) => {
            setTimeout(() => resolve("ok"), 200);
        })

        await assert.rejects(withTimeout(promise, 10), (err: unknown) => {
            assert.ok(err instanceof TimeoutError);
            assert.equal(err.message, "timed out after 10ms");
            return true;
        })
    });

    it("keeps the original error when the promise rejects before the timeout", async () => {
        const originalError = new Error("Request failed");
        const promise = new Promise((_, reject) => {
            setTimeout(() => reject(originalError), 10)
        })

        await assert.rejects(
            () => withTimeout(promise, 200),
            (err: unknown) => {
                assert.equal(err, originalError);
                return true;
            }
        )
    });
});