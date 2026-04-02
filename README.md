# aviation-to-telesink

This project relays events from the OpenSky Network API to the [Telesink demo
instance](https://demo.telesink.com), specifically to the "aviation" sink:

- [aviation sink](https://demo.telesink.com/sinks/5)
- [Telesink](https://telesink.com)

## Overview

Polls the OpenSky Network States API and forwards live aircraft tracking data
(flights around major airports) to a Telesink sink in real-time.

## Requirements

- Node.js
- Docker (for Kamal deploys)
- A Telesink sink

## Configuration

Create a `.env` file:

```
TELESINK_ENDPOINT=https://demo.telesink.com/api/v1/sinks/<token>/events
```

## How it works

- Polls the OpenSky `/states/all` endpoint every 90–150 seconds
- Focuses on aircraft in flight near major airports
- Uses a `seen` Set (by icao24) to avoid duplicate events
- Transforms flight data (callsign, altitude in feet, speed in knots, heading, etc.)
- Sends formatted "Aircraft in flight" events using `telesink.track()`

## Run locally

```sh
npm install
node index.js
```

## Deploy

1. Install `kamal` and `dotenv`:

   ```sh
   gem install kamal dotenv
   ```

2. Copy and edit `config/deploy.yml.example`:

   ```sh
   cp config/deploy.yml.example config/deploy.yml
   ```

3. Copy and edit `.env.example`:

   ```sh
   cp .env.example .env
   ```

4. Deploy:

   ```sh
   dotenv kamal deploy
   ```

## Notes

- The OpenSky Network API is public (no authentication required for basic use)
- Polling provides near real-time aircraft tracking updates
- Includes a simple `/up` health-check endpoint
- Only airborne aircraft with valid callsigns are reported

## License

MIT (see [LICENSE.md](/LICENSE)).
