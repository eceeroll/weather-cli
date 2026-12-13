/** The command was used wrongly (missing or unknown arguments). */
export class UsageError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "UsageError";
    }
}

/** The geocoding API has no match for the given city name. */
export class CityNotFoundError extends Error {
    readonly city: string;

    constructor(city: string) {
        super(`city not found: ${city}`);
        this.name = "CityNotFoundError";
        this.city = city;
    }
}

/** A request or response problem: unreachable, HTTP error, timeout, bad data. */
export class ApiError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "ApiError";
    }
}

/**
 * A promise did not settle in time.
 * Thrown by `withTimeout`; `fetchJson` turns it into an ApiError.
 */
export class TimeoutError extends Error {
    readonly ms: number;

    constructor(ms: number) {
        super(`timed out after ${ms}ms`);
        this.name = "TimeoutError";
        this.ms = ms;
    }
}