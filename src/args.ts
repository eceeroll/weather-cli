import { UsageError } from "./errors";

export type Units = 'metric' | 'imperial';
export type Args = { city: string, units: Units };

export const USAGE = "usage: npm start -- --city <name> [--units metric|imperial]";

/**
 * Parses command-line arguments (`process.argv.slice(2)`).
 *
 * Supported:
 * - `--city <name>`: required. Use quotes for names with spaces.
 * - `--units metric|imperial`: optional, defaults to "metric".
 *
 * If a flag is repeated, the last value wins.
 *
 * Throws a UsageError for a missing or blank city, a flag without a value (or
 * with a flag as its value), an invalid unit, and any unknown argument.
 *
 * parseArgs(["--city", "Istanbul"])                          // { city: "Istanbul", units: "metric" }
 * parseArgs(["--city", "New York", "--units", "imperial"])   // { city: "New York", units: "imperial" }
 * parseArgs(["--city", "Paris", "--city", "Rome"])           // { city: "Rome", units: "metric" }
 */

function isUnits(value: unknown): value is Units {
    return value === "metric" || value === "imperial";
}

// Returns the trimmed value that follows the flag at 'flagIndex'
// Throws a UsageError if value is missing, blank, or looks like another flag.
function readValue(args: string[], flagIndex: number): string {
    const value = args[flagIndex + 1];

    if (!value || !value.trim() || value.startsWith("--")) {
        throw new UsageError(USAGE);
    }

    return value.trim();
}

export function parseArgs(args: string[]): Args {
    let city = "";
    let units: Units = "metric"; // default value is 'metric'

    for (let i = 0; i < args.length; i++) {
        const arg = args[i];

        if (arg === "--city") {
            city = readValue(args, i);
            i++;
        } else if (arg === "--units") {
            const unitsValue = readValue(args, i);

            if (!isUnits(unitsValue)) {
                throw new UsageError(`invalid unit: ${unitsValue}`);
            }

            units = unitsValue;
            i++;
        } else {
            throw new UsageError(`unknown argument: ${arg}`);
        }
    }

    if (city === "") {
        throw new UsageError(USAGE);
    }

    return { city, units };
}