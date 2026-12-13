# weather-cli

A small command-line app that prints the current weather for a city.
Built with TypeScript and Node.js, using the [Open-Meteo](https://open-meteo.com) API (no API key needed).

## Requirements

- Node.js 18 or newer (uses the built-in `fetch`)

## Install

```bash
npm install
```

## Usage

```bash
npm start -- --city Istanbul
npm start -- --city "New York"
```

The `--` after `npm start` passes the arguments to the app. City names with
spaces need quotes.

Example output:

```
Weather in Istanbul, Türkiye
Temperature: 12.3°C
Wind: 8.4 km/h
Condition: Partly cloudy
```

Temperature is in °C and wind speed in km/h.

## Errors and exit codes

Errors are printed to stderr.

| Situation | Message | Exit code |
| --- | --- | --- |
| Success | weather output | 0 |
| Missing or unknown argument | `usage: npm start -- --city <name>` or `unknown argument: <arg>` | 2 |
| City not found | `city not found: <name>` | 1 |
| No internet, HTTP error, timeout, or unexpected response | `weather service problem: ...` | 1 |
| Any other error | `unexpected: ...` | 1 |

## How it works

1. `parseArgs` reads `--city` from the command line.
2. The geocoding API turns the city name into coordinates.
3. The forecast API returns the current temperature, wind speed and weather code.
4. Every API response is `unknown` until a type predicate checks its shape, so
   unexpected data becomes a clear error instead of a crash later on.
5. Network calls have a 5 second timeout and are tried up to 3 times.
6. `main()` has the only `try/catch`. It maps each error class to a message
   and an exit code.

## Project structure

```
src/
  main.ts          entry point, the only try/catch
  args.ts          command-line argument parsing
  weather.ts       API calls, response validation, formatting
  async-utils.ts   retry and withTimeout
  errors.ts        custom error classes
```

## Scripts

| Command | What it does |
| --- | --- |
| `npm start -- --city <name>` | Runs the app |
| `npm run typecheck` | Type-checks the project without building |

## Limitations

- **Timeouts do not cancel requests.** `withTimeout` stops waiting for a slow
  request, but the request keeps running in the background. Real cancellation
  would need an `AbortController`.
- **HTTP errors are not retried.** `retry` only repeats a request when the
  network call itself fails or times out. A 500 response is reported
  immediately, even though it may be temporary.
- **Worst-case wait is about 15 seconds** (3 attempts with a 5 second timeout
  each). The timeout and attempt count are constants in `weather.ts`, not
  command-line options.
- **Only the first geocoding match is used.** For ambiguous names (for example
  a city that exists in several countries) you get the API's top result and
  cannot pick another one.
- **Current weather only,** one city per run, in metric units. There is no
  forecast and no unit option.
- **Needs an internet connection.** There is no offline mode or caching.
- **No automated tests yet.** The app was checked manually (see exit codes
  above).

## Data source

Weather data by [Open-Meteo](https://open-meteo.com).