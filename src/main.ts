/**
 * weather-cli entry point.
 *
 * Usage: npm start -- --city <name> [--units metric|imperial]
 *
 * Exit codes:
 *   0  success
 *   1  city not found, weather service problem, or an unexpected error
 *   2  wrong usage (missing or unknown arguments)
 */

import { parseArgs } from "./args"
import { CityNotFoundError, UsageError, ApiError } from "./errors";
import { findLocation, formatWeather, getCurrentWeather } from "./weather";

async function main(): Promise<void> {
    try {
        const { city, units } = parseArgs(process.argv.slice(2));
        const location = await findLocation(city);
        const weather = await getCurrentWeather(location, units);

        console.log(formatWeather(location, weather, units));
    } catch (err: unknown) {
        if (err instanceof UsageError) {
            console.error(err.message);
            process.exitCode = 2;
        } else if (err instanceof CityNotFoundError) {
            console.error(err.message);
            process.exitCode = 1;
        } else if (err instanceof ApiError) {
            console.error(`weather service problem: ${err.message}`);
            process.exitCode = 1;
        } else if (err instanceof Error) {
            console.error(`unexpected: ${err.message}`);
            process.exitCode = 1;
        } else {
            console.error("unknown error");
            process.exitCode = 1;
        }
    }
}

main();
