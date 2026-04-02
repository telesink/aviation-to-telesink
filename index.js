import "dotenv/config";
import express from "express";
import telesink from "telesink";

const app = express();

app.get("/up", (req, res) => res.status(200).send("OK"));

app.listen(3000, () => {
  console.log("🚀 running on port 3000");
  pollAviation();
});

async function pollAviation() {
  const seen = new Set();

  const AIRPORTS = [
    {
      name: "Atlanta (ATL)",
      lamin: 33.3,
      lomin: -84.7,
      lamax: 34.0,
      lomax: -84.1,
    },
    { name: "Dubai (DXB)", lamin: 24.9, lomin: 55.0, lamax: 25.5, lomax: 55.7 },
    {
      name: "Dallas (DFW)",
      lamin: 32.7,
      lomin: -97.4,
      lamax: 33.1,
      lomax: -96.7,
    },
    {
      name: "Tokyo Haneda (HND)",
      lamin: 35.4,
      lomin: 139.5,
      lamax: 35.7,
      lomax: 140.0,
    },
    {
      name: "London Heathrow (LHR)",
      lamin: 51.3,
      lomin: -0.7,
      lamax: 51.6,
      lomax: -0.2,
    },
    {
      name: "Denver (DEN)",
      lamin: 39.6,
      lomin: -105.0,
      lamax: 40.1,
      lomax: -104.3,
    },
    {
      name: "Istanbul (IST)",
      lamin: 41.0,
      lomin: 28.4,
      lamax: 41.5,
      lomax: 29.0,
    },
    {
      name: "Chicago O'Hare (ORD)",
      lamin: 41.7,
      lomin: -88.0,
      lamax: 42.1,
      lomax: -87.6,
    },
    {
      name: "New Delhi (DEL)",
      lamin: 28.3,
      lomin: 76.9,
      lamax: 28.8,
      lomax: 77.3,
    },
    {
      name: "Los Angeles (LAX)",
      lamin: 33.8,
      lomin: -118.5,
      lamax: 34.1,
      lomax: -118.1,
    },
  ];

  async function poll() {
    try {
      const promises = AIRPORTS.map((airport) =>
        fetch(
          `https://opensky-network.org/api/states/all?` +
            `lamin=${airport.lamin}&lomin=${airport.lomin}&` +
            `lamax=${airport.lamax}&lomax=${airport.lomax}`,
        )
          .then((res) => (res.ok ? res.json() : { states: [] }))
          .then((data) => ({ airport, states: data.states || [] })),
      );

      const results = await Promise.all(promises);

      for (const { airport, states } of results) {
        let count = 0;
        for (const state of states) {
          if (count >= 3) break;

          const [
            icao24,
            callsign,
            origin_country,
            ,
            ,
            ,
            ,
            baro_altitude,
            on_ground,
            velocity,
            true_track,
          ] = state;

          if (
            on_ground ||
            !callsign ||
            callsign.trim() === "" ||
            baro_altitude == null
          )
            continue;

          const key = icao24;
          if (seen.has(key)) continue;
          seen.add(key);

          const altFt = Math.round(baro_altitude * 3.28084);
          const speedKts = Math.round((velocity || 0) * 1.94384);
          const heading = Math.round(true_track || 0);

          const success = await telesink.track({
            event: "Aircraft in flight",
            text: `${callsign.trim()} (${origin_country}) at ${altFt}ft, ${speedKts}kts, heading ${heading}° near ${airport.name}`,
            emoji: "✈️",
            properties: {
              airport: airport.name,
              callsign: callsign.trim(),
              icao24,
              altitudeFt: altFt,
              speedKts,
              heading,
              originCountry: origin_country,
            },
          });

          if (success) {
            console.log(`✅ ✈️ Aircraft in flight → ${airport.name}`);
          }

          count++;
        }
      }

      if (seen.size > 2000) {
        const trimmed = Array.from(seen).slice(-1000);
        seen.clear();
        trimmed.forEach((id) => seen.add(id));
      }
    } catch (err) {
      console.error("Aviation poll error:", err.message);
    }

    schedule();
  }

  function schedule() {
    const delay = 90000 + Math.random() * 60000; // 90–150 seconds
    setTimeout(poll, delay);
  }

  poll();
}
