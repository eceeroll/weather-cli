import { UsageError } from "./errors";

export type Args = { city: string };

export const USAGE = "usage: npm start -- --city <name>";

/**
 * Reads the command-line arguments (`process.argv.slice(2)`).
 *
 * Supported: `--city <name>`. Use quotes for names with spaces.
 * If `--city` is given more than once, the last one wins.
 * Throws a UsageError for a missing or blank city, a `--city` without a
 * value, or any unknown argument.
 *
 * parseArgs(["--city", "Istanbul"])                 // { city: "Istanbul" }
 * parseArgs(["--city", "New York"])                 // { city: "New York" }
 * parseArgs(["--city", "Paris", "--city", "Rome"])  // { city: "Rome" }
 * parseArgs(["Istanbul"])                           // throws: unknown argument: Istanbul
 */
export function parseArgs(args: string[]): Args {
    let city = "";

    for (let i = 0; i < args.length; i++) {
        const arg = args[i];

        if (arg === "--city") {
            const value = args[i + 1];

            if (!value || !value.trim() || value.startsWith("--")) {
                throw new UsageError(USAGE);
            }

            city = value.trim();
            i++; // skip the value, it was already read
        } else {
            throw new UsageError(`unknown argument: ${arg}`);
        }
    }

    if (!city) {
        throw new UsageError(USAGE);
    }

    return { city };
}