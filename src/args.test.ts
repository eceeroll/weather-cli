// weather-cli - args.test.ts
//
// Tests for parseArgs.

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { parseArgs, USAGE as USAGE_MESSAGE } from "./args";
import { UsageError } from "./errors";

function assertUsageError(args: string[], message: string): void {
    assert.throws(() => parseArgs(args), (error: unknown) => {
        assert.ok(error instanceof UsageError);
        assert.equal(error.message, message);
        return true;
    });
}

describe("parseArgs: valid input", () => {
    it("reads the city after --city", () => {
        const args = ["--city", "izmir"];
        assert.equal(parseArgs(args).city, "izmir");
    });

    it("keeps the spaces inside a quoted city name", () => {
        const args = ["--city", "New York"];
        assert.equal(parseArgs(args).city, "New York");
        // ["--city", "New York"]  ->  { city: "New York" }
    });

    it("trims the city", () => {
        const args = ["--city", " Istanbul  "];
        assert.equal(parseArgs(args).city, "Istanbul");
    });

    it("uses the last --city when it is repeated", () => {
        const args = ["--city", "Paris", "--city", "Rome"]
        assert.equal(parseArgs(args).city, "Rome");
    });
});


describe("parseArgs: usage errors", () => {
    it("throws a UsageError when there are no arguments", () => {
        assertUsageError([], USAGE_MESSAGE)
    });

    it("throws a UsageError when --city has no value", () => {
        assertUsageError(["--city"], USAGE_MESSAGE)
    });

    it("throws a UsageError when the city is blank", () => {
        assertUsageError(["--city", "  "], USAGE_MESSAGE)
    });

    it("throws a UsageError when the value looks like a flag", () => {
        assertUsageError(["--city", "--city", "Rome"], USAGE_MESSAGE)
    });

    it("throws a UsageError for an unknown flag and names it", () => {
        assertUsageError(["--town", "Istanbul"], "unknown argument: --town")
    });

    it("throws a UsageError for an argument without a flag", () => {
        assertUsageError(["Istanbul"], "unknown argument: Istanbul")
    });
});