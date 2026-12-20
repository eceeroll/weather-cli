// weather-cli - args.test.ts
//
// Tests for parseArgs.

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { parseArgs } from "./args";
import { UsageError } from "./errors";

const USAGE_MESSAGE = "usage: npm start -- --city <name> [--units metric|imperial]";

function assertUsageError(args: string[], message: string): void {
    assert.throws(() => parseArgs(args), (error: unknown) => {
        assert.ok(error instanceof UsageError);
        assert.equal(error.message, message);
        return true;
    });
}


describe("parseArgs: city", () => {
    it("reads the city after --city", () => {
        assert.deepEqual(parseArgs(["--city", "Izmir"]), { city: "Izmir", units: "metric" });
    });

    it("keeps the spaces inside a quoted city name", () => {
        assert.deepEqual(parseArgs(["--city", "New York"]), { city: "New York", units: "metric" });
    });

    it("trims the city", () => {
        assert.deepEqual(parseArgs(["--city", " Istanbul  "]), { city: "Istanbul", units: "metric" });
    });

    it("uses the last --city when it is repeated", () => {
        assert.deepEqual(
            parseArgs(["--city", "Paris", "--city", "Rome"]),
            { city: "Rome", units: "metric" }
        );
    });
});


describe("parseArgs: units", () => {
    it("uses metric when --units is not given", () => {
        assert.deepEqual(parseArgs(["--city", "Istanbul"]), { city: "Istanbul", units: "metric" });
    });

    it("reads metric after --units", () => {
        assert.deepEqual(
            parseArgs(["--city", "Istanbul", "--units", "metric"]),
            { city: "Istanbul", units: "metric" }
        );
    });

    it("reads imperial after --units", () => {
        assert.deepEqual(
            parseArgs(["--city", "Paris", "--units", "imperial"]),
            { city: "Paris", units: "imperial" }
        );
    });

    it("trims the units value", () => {
        assert.deepEqual(
            parseArgs(["--city", "Istanbul", "--units", " imperial "]),
            { city: "Istanbul", units: "imperial" }
        );
    });

    it("reads --units regardless of argument order", () => {
        assert.deepEqual(
            parseArgs(["--units", "imperial", "--city", "Istanbul"]),
            { city: "Istanbul", units: "imperial" }
        );
    });

    it("uses the last --units when it is repeated", () => {
        assert.deepEqual(
            parseArgs(["--city", "Istanbul", "--units", "imperial", "--units", "metric"]),
            { city: "Istanbul", units: "metric" }
        );
    });
});


describe("parseArgs: usage errors", () => {
    it("throws a UsageError when there are no arguments", () => {
        assertUsageError([], USAGE_MESSAGE);
    });

    it("throws a UsageError when --city has no value", () => {
        assertUsageError(["--city"], USAGE_MESSAGE);
    });

    it("throws a UsageError when the city is blank", () => {
        assertUsageError(["--city", "  "], USAGE_MESSAGE);
    });

    it("throws a UsageError when the city value looks like a flag", () => {
        assertUsageError(["--city", "--city", "Rome"], USAGE_MESSAGE);
    });

    it("throws a UsageError when only --units is given", () => {
        assertUsageError(["--units", "imperial"], USAGE_MESSAGE);
    });

    it("throws a UsageError when --units has no value", () => {
        assertUsageError(["--city", "Istanbul", "--units"], USAGE_MESSAGE);
    });

    it("throws a UsageError when the units value looks like a flag", () => {
        assertUsageError(["--city", "Istanbul", "--units", "--city", "Rome"], USAGE_MESSAGE);
    });

    it("throws a UsageError for an unknown unit and names it", () => {
        assertUsageError(["--city", "Istanbul", "--units", "kelvin"], "invalid unit: kelvin");
    });

    it("treats units as case-sensitive", () => {
        assertUsageError(["--city", "Istanbul", "--units", "Imperial"], "invalid unit: Imperial");
    });

    it("throws a UsageError for an unknown flag and names it", () => {
        assertUsageError(["--town", "Istanbul"], "unknown argument: --town");
    });

    it("throws a UsageError for an argument without a flag", () => {
        assertUsageError(["Istanbul"], "unknown argument: Istanbul");
    });

    it("does not support the --flag=value form", () => {
        assertUsageError(["--units=imperial"], "unknown argument: --units=imperial");
    });
});