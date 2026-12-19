/**
 * Open-Meteo access for weather-cli: finding a city, reading the current
 * weather, validating the responses and formatting the output.
 *
 * - Geocoding: https://geocoding-api.open-meteo.com/v1/search
 * - Forecast:  https://api.open-meteo.com/v1/forecast
 *
 * Every API response is `unknown` until a type predicate checks its shape.
 */

import { retry, withTimeout } from "./async-utils";
import { ApiError, CityNotFoundError, TimeoutError } from "./errors";

const TIMEOUT_MS = 5000;
const MAX_ATTEMPTS = 3;

export interface Location {
    name: string;
    country: string;
    latitude: number;
    longitude: number;
}

export interface CurrentWeather {
    temperature_2m: number;
    wind_speed_10m: number;
    weather_code: number;
}

/**
 * Fetches a URL and returns the parsed JSON.
 * The request is retried and has a timeout. Every failure becomes an
 * ApiError with its own message: unreachable, timed out, HTTP error, bad JSON.
 */
export async function fetchJson(url: string): Promise<unknown> {
    let response: Response;

    try {
        response = await retry(() => withTimeout(fetch(url), TIMEOUT_MS), MAX_ATTEMPTS);
    } catch (error: unknown) {
        if (error instanceof TimeoutError) {
            throw new ApiError(`request timed out after ${TIMEOUT_MS}ms: ${url}`);
        }
        throw new ApiError(`could not reach ${url}`);
    }

    if (!response.ok) {
        throw new ApiError(`HTTP ${response.status} for ${url}`);
    }

    try {
        // `return await`: without it a JSON parse error would escape this catch.
        return await response.json();
    } catch {
        throw new ApiError(`invalid JSON from ${url}`);
    }
}

export function isLocation(value: unknown): value is Location {
    return (
        value !== null &&
        typeof value === "object" &&
        "name" in value &&
        typeof value.name === "string" &&
        "country" in value &&
        typeof value.country === "string" &&
        "latitude" in value &&
        typeof value.latitude === "number" &&
        "longitude" in value &&
        typeof value.longitude === "number"
    );
}

export function isCurrentWeather(value: unknown): value is CurrentWeather {
    return (
        value !== null &&
        typeof value === "object" &&
        "temperature_2m" in value &&
        typeof value.temperature_2m === "number" &&
        "wind_speed_10m" in value &&
        typeof value.wind_speed_10m === "number" &&
        "weather_code" in value &&
        typeof value.weather_code === "number"
    );
}

// URLSearchParams encodes spaces and characters like "İ" correctly.
export function buildGeocodingUrl(city: string): string {
    const url = new URL("https://geocoding-api.open-meteo.com/v1/search");

    url.searchParams.set("name", city);
    url.searchParams.set("count", "1");
    url.searchParams.set("language", "en");
    url.searchParams.set("format", "json");

    return url.toString();
}

export function buildForecastUrl(latitude: number, longitude: number): string {
    const url = new URL("https://api.open-meteo.com/v1/forecast");

    url.searchParams.set("latitude", String(latitude));
    url.searchParams.set("longitude", String(longitude));
    url.searchParams.set("current", "temperature_2m,wind_speed_10m,weather_code");

    return url.toString();
}

/**
 * Looks up a city and returns its first match.
 * Throws CityNotFoundError when the API has no result for the name.
 */
export async function findLocation(city: string): Promise<Location> {
    const data = await fetchJson(buildGeocodingUrl(city));

    // The API leaves out `results` entirely when nothing matches.
    if (
        typeof data !== "object" ||
        data === null ||
        !("results" in data) ||
        !Array.isArray(data.results) ||
        data.results.length === 0
    ) {
        throw new CityNotFoundError(city);
    }

    const first: unknown = data.results[0];

    if (!isLocation(first)) {
        throw new ApiError("unexpected geocoding data");
    }

    return first;
}

/** Returns the current temperature, wind speed and weather code for a location. */
export async function getCurrentWeather(location: Location): Promise<CurrentWeather> {
    const data = await fetchJson(buildForecastUrl(location.latitude, location.longitude));

    if (typeof data !== "object" || data === null || !("current" in data)) {
        throw new ApiError("unexpected weather data");
    }

    if (!isCurrentWeather(data.current)) {
        throw new ApiError("unexpected weather data");
    }

    return data.current;
}

// Open-Meteo weather codes, grouped into a few readable labels.
export function describeCode(code: number): string {
    if (code === 0) return "Clear sky";
    if (code >= 1 && code <= 3) return "Partly cloudy";
    if (code === 45 || code === 48) return "Fog";
    if (code >= 51 && code <= 67) return "Rain";
    if (code >= 71 && code <= 77) return "Snow";
    if (code >= 80 && code <= 82) return "Showers";
    if (code >= 95 && code <= 99) return "Thunderstorm";
    return "Unknown";
}

export function formatWeather(location: Location, weather: CurrentWeather): string {
    return [
        `Weather in ${location.name}, ${location.country}`,
        `Temperature: ${weather.temperature_2m}°C`,
        `Wind: ${weather.wind_speed_10m} km/h`,
        `Condition: ${describeCode(weather.weather_code)}`,
    ].join("\n");
}