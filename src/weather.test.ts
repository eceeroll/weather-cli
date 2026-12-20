// weather-cli - weather.test.ts
//
// Tests for the pure functions in weather.ts


import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
    buildForecastUrl,
    buildGeocodingUrl,
    describeCode,
    findLocation,
    formatWeather,
    isCurrentWeather,
    isLocation,
} from "./weather";
import { ApiError, CityNotFoundError } from "./errors";


// ---------- describeCode ----------
// The edges of each range are where bugs hide, so test them.
//
//   code  -> label
//   0     -> Clear sky
//   1, 3  -> Partly cloudy
//   4     -> Unknown
//   45, 48 -> Fog        46 -> Unknown
//   50    -> Unknown
//   51, 67 -> Rain       68 -> Unknown
//   71, 77 -> Snow       70, 78 -> Unknown
//   80, 82 -> Showers    83 -> Unknown
//   95, 99 -> Thunderstorm   94, 100 -> Unknown
//   -1    -> Unknown
describe("describeCode", () => {
    it("maps the codes inside each range to the right label", () => {
        const weatherCodes: [number, string][] = [
            [0, 'Clear sky'],
            [1, "Partly cloudy"],
            [45, "Fog"],
            [51, "Rain"],
            [81, "Showers"],
            [96, "Thunderstorm"]
        ]

        for (const [code, label] of weatherCodes) {
            assert.equal(
                describeCode(code),
                label,
                `Invalid code for code: ${code}`
            );
        }
    });

    it("returns Unknown just outside each range", () => {
        const unknownCodes: number[] = [4, 46, 50, 68, 70, 78, 83, 94, 100];

        for (const code of unknownCodes) {
            assert.equal(
                describeCode(code),
                "Unknown",
                `Expected Unknown for code: ${code}`)
        }
    });

    it("returns Unknown for a negative code", () => {
        assert.equal(describeCode(-1), "Unknown");
    });
});


// ---------- formatWeather ----------
// formatWeather(
//   { name: "Istanbul", country: "Türkiye", latitude: 41, longitude: 29 },
//   { temperature_2m: 12.3, wind_speed_10m: 8.4, weather_code: 3 }
// )
// is exactly these four lines, joined with "\n":
//   Weather in Istanbul, Türkiye
//   Temperature: 12.3°C
//   Wind: 8.4 km/h
//   Condition: Partly cloudy
describe("formatWeather", () => {
    const location = { name: "Istanbul", country: "Türkiye", latitude: 41, longitude: 29 }

    it("formats the four lines exactly", () => {
        const expected = [
            "Weather in Istanbul, Türkiye",
            "Temperature: 12.3°C",
            "Wind: 8.4 km/h",
            "Condition: Partly cloudy"
        ].join("\n");

        const weather = { temperature_2m: 12.3, wind_speed_10m: 8.4, weather_code: 3 }

        assert.equal(formatWeather(location, weather, "metric"), expected);
    });

    it("shows the label of the weather code", () => {
        const expected = [
            "Weather in Istanbul, Türkiye",
            "Temperature: 12.3°C",
            "Wind: 8.4 km/h",
            "Condition: Rain"
        ].join("\n");

        const weather = { temperature_2m: 12.3, wind_speed_10m: 8.4, weather_code: 61 }

        assert.equal(formatWeather(location, weather, "metric"), expected);
    });

    it("shows the imperial labels", () => {
        const expected = [
            "Weather in Istanbul, Türkiye",
            "Temperature: 54.1°F",
            "Wind: 5.2 mph",
            "Condition: Partly cloudy",
        ].join("\n");

        const weather = { temperature_2m: 54.1, wind_speed_10m: 5.2, weather_code: 3 };

        assert.equal(formatWeather(location, weather, "imperial"), expected);
    })
});


// ---------- isLocation ----------
describe("isLocation", () => {
    it("accepts a complete location", () => {
        const location =
            { name: "Istanbul", country: "Türkiye", latitude: 41, longitude: 29 }
        assert.equal(isLocation(location), true);
    });

    it("accepts a location with extra fields", () => {
        const location =
            { name: "Istanbul", country: "Türkiye", latitude: 41, longitude: 29, extra: true }
        assert.equal(isLocation(location), true);
    });

    it("rejects a location without a country", () => {
        const location = { name: "Istanbul", latitude: 41, longitude: 29 }
        assert.equal(isLocation(location), false);
    });

    it("rejects a latitude that is a string", () => {
        const location =
            { name: "Istanbul", country: "Türkiye", latitude: "41", longitude: 29 }
        assert.equal(isLocation(location), false);
    });

    it("rejects null and non-objects", () => {
        assert.equal(isLocation(null), false);
        assert.equal(isLocation("text"), false);
        assert.equal(isLocation(42), false);
        assert.equal(isLocation(undefined), false);
    });
});


// ---------- isCurrentWeather ----------
describe("isCurrentWeather", () => {
    it("accepts a complete weather object", () => {
        const weather = { temperature_2m: 12.3, wind_speed_10m: 8.4, weather_code: 3 }
        assert.equal(isCurrentWeather(weather), true);
    });

    it("rejects a temperature that is a string", () => {
        const weather = { temperature_2m: "12.3", wind_speed_10m: 8.4, weather_code: 3 }
        assert.equal(isCurrentWeather(weather), false);
    });

    it("rejects a missing field", () => {
        const weather = { temperature_2m: 12.3, wind_speed_10m: 8.4 };
        assert.equal(isCurrentWeather(weather), false);
    });

    it("rejects null", () => {
        assert.equal(isCurrentWeather(null), false)
    });
});


// ---------- URL builders ----------
// Parse the result with `new URL(...)` and read `searchParams.get(...)`.
// Do not compare whole URL strings: the encoding of spaces and commas is
// not what you are testing.
describe("buildGeocodingUrl", () => {
    it("targets the geocoding endpoint", () => {
        const url = new URL(buildGeocodingUrl("Istanbul"));

        assert.equal(url.hostname, "geocoding-api.open-meteo.com");
        assert.equal(url.pathname, "/v1/search");
    });

    it("puts the city in the name parameter", () => {
        const url = new URL(buildGeocodingUrl("New York"));

        assert.equal(url.searchParams.get("name"), "New York");
    });

    it("keeps characters like İ intact", () => {
        const url = new URL(buildGeocodingUrl("İstanbul"));

        assert.equal(url.searchParams.get("name"), "İstanbul");
    });

    it("asks for one result in English", () => {
        const url = new URL(buildGeocodingUrl("Istanbul"));

        assert.equal(url.searchParams.get("count"), "1");
        assert.equal(url.searchParams.get("language"), "en");
        assert.equal(url.searchParams.get("format"), "json");
    });
});


describe("buildForecastUrl", () => {
    it("targets the forecast endpoint", () => {
        const url = new URL(buildForecastUrl(41, 29, "metric"));

        assert.equal(url.hostname, "api.open-meteo.com");
        assert.equal(url.pathname, "/v1/forecast");
    });

    it("puts the coordinates in the parameters", () => {
        const url = new URL(buildForecastUrl(41, 29, "metric"));

        assert.equal(url.searchParams.get("latitude"), "41");
        assert.equal(url.searchParams.get("longitude"), "29");
    });

    it("keeps decimal coordinates", () => {
        const url = new URL(buildForecastUrl(41.01, 29.33, "metric"));
        assert.equal(url.searchParams.get("latitude"), "41.01");
        assert.equal(url.searchParams.get("longitude"), "29.33");
    })

    it("asks for the three current variables", () => {
        const url = new URL(buildForecastUrl(41, 29, "metric"));

        assert.equal(url.searchParams.get("current"),
            "temperature_2m,wind_speed_10m,weather_code");
    });

    it("uses celsius and kmh for metric units", () => {
        const url = new URL(buildForecastUrl(41, 29, "metric"));

        assert.equal(url.searchParams.get("temperature_unit"), "celsius");
        assert.equal(url.searchParams.get("wind_speed_unit"), "kmh");
    });

    it("uses fahrenheit and mph for imperial units", () => {
        const url = new URL(buildForecastUrl(41, 29, "imperial"));

        assert.equal(url.searchParams.get("temperature_unit"), "fahrenheit");
        assert.equal(url.searchParams.get("wind_speed_unit"), "mph");
    });
});

describe("findLocation", () => {
    it("returns the first matching city", async (t) => {
        const expected = {
            name: "Istanbul",
            country: "Turkey",
            latitude: 41.0082,
            longitude: 28.9784,
        };

        const fetchMock = t.mock.method(globalThis, "fetch", async () => {
            return new Response(
                JSON.stringify({ results: [expected] }),
                { status: 200 }
            )
        })

        const result = await findLocation("Istanbul");

        assert.deepEqual(result, expected);
        assert.equal(fetchMock.mock.callCount(), 1);
    });

    it("throws CityNotFoundError when no results are found", async (t) => {
        t.mock.method(globalThis, "fetch", async () => {
            return new Response(
                JSON.stringify({}),
                { status: 200 }
            )
        })

        await assert.rejects(
            () => findLocation("InvalidCity"),
            (err: unknown) => err instanceof CityNotFoundError
        );
    });

    it("throws ApiError when the server returns HTTP status 500", async (t) => {
        t.mock.method(globalThis, "fetch", async () => {
            return new Response(
                JSON.stringify({}),
                { status: 500 }
            )
        });

        await assert.rejects(
            () => findLocation("Paris"),
            (err: unknown) => err instanceof ApiError
        );
    });
});