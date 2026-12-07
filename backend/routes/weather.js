
import express from "express";
const router = express.Router();

const OPENWEATHER_API_KEY = process.env.OPENWEATHER_API_KEY;

// Search for cities, districts, upazilas, villages and other locations

router.get("/search", async (req, res) => {
  try {
    const query = req.query.query?.trim();

    if (!query) {
      return res.status(400).json({
        message: "Please provide a location to search."
      });
    }

    const url = new URL(
      "https://nominatim.openstreetmap.org/search"
    );

    url.searchParams.set("q", query);
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("addressdetails", "1");
    url.searchParams.set("namedetails", "1");
    url.searchParams.set("limit", "10");
    url.searchParams.set("dedupe", "1");

    const response = await fetch(url, {
      headers: {
        "User-Agent": "AgTechWeatherApp/1.0 (weather location search)"
      }
    });

    if (!response.ok) {
      throw new Error("Location search service failed.");
    }

    const results = await response.json();

    // Identify administrative and settlement locations
    const settlementTypes = [
      "city",
      "town",
      "village",
      "hamlet",
      "suburb",
      "neighbourhood",
      "quarter",
      "municipality"
    ];

    const locations = results.map((place) => {
      const address = place.address || {};

      const isAdministrative =
        place.class === "boundary" &&
        place.type === "administrative";

      const isSettlement =
        place.class === "place" &&
        settlementTypes.includes(place.type);

      let locationType = "Other location";
      let priority = 10;

      if (isAdministrative) {
        locationType = "Administrative area";
        priority = 100;
      } else if (isSettlement) {
        locationType = "City / Town / Village";
        priority = 80;
      } else if (
        address.county ||
        address.state_district ||
        address.city
      ) {
        locationType = "Local area";
        priority = 40;
      }

      return {
        name:
          place.name ||
          address.county ||
          address.town ||
          address.village ||
          address.city ||
          place.display_name.split(",")[0],

        displayName: place.display_name,

        latitude: Number(place.lat),
        longitude: Number(place.lon),

        type: place.type,
        category: place.class,
        locationType,
        priority,

        address: {
          village: address.village || "",
          town: address.town || "",
          city: address.city || "",
          suburb: address.suburb || "",
          upazila: address.county || "",
          district: address.state_district || "",
          division: address.state || "",
          country: address.country || "",
          postcode: address.postcode || ""
        },

        importance: place.importance || 0
      };
    });

    // Administrative areas first, settlements second,
    // businesses and other locations afterward.
    locations.sort((a, b) => {
      if (b.priority !== a.priority) {
        return b.priority - a.priority;
      }

      return b.importance - a.importance;
    });

    res.json({
      query,
      total: locations.length,
      locations
    });

  } catch (error) {
    console.error("Location search error:", error.message);

    res.status(502).json({
      message: "Unable to search for this location."
    });
  }
});


// Get weather for a selected location
router.get("/", async (req, res) => {
  try {
    if (!OPENWEATHER_API_KEY) {
      return res.status(500).json({
        message: "OpenWeather API key is missing."
      });
    }

    let latitude;
    let longitude;
    let locationName;
    let country;

    // Option 1: use coordinates from a selected search result
    if (req.query.lat && req.query.lon) {
      latitude = Number(req.query.lat);
      longitude = Number(req.query.lon);
      locationName = req.query.name || "Selected location";
      country = req.query.country || "";
    } else {
      // Option 2: search directly by location name
      const location = (
        req.query.location ||
        req.query.city ||
        ""
      ).trim();

      if (!location) {
        return res.status(400).json({
          message: "Provide a location or latitude and longitude."
        });
      }

      const url = new URL("https://nominatim.openstreetmap.org/search");
      url.searchParams.set("q", location);
      url.searchParams.set("format", "jsonv2");
      url.searchParams.set("addressdetails", "1");
      url.searchParams.set("limit", "1");

      const geoResponse = await fetch(url, {
        headers: {
          "User-Agent": "AgTechWeatherApp/1.0 (weather location search)"
        }
      });

      if (!geoResponse.ok) {
        throw new Error("Location lookup failed.");
      }

      const places = await geoResponse.json();

      if (!places.length) {
        return res.status(404).json({
          message: `Location "${location}" was not found.`
        });
      }

      const place = places[0];

      latitude = Number(place.lat);
      longitude = Number(place.lon);
      locationName = place.name || place.display_name.split(",")[0];
      country = place.address?.country || "";
    }

    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      return res.status(400).json({
        message: "Invalid location coordinates."
      });
    }

    // Request current weather and 5-day forecast
    const currentUrl = new URL(
      "https://api.openweathermap.org/data/2.5/weather"
    );
    currentUrl.searchParams.set("lat", latitude);
    currentUrl.searchParams.set("lon", longitude);
    currentUrl.searchParams.set("units", "metric");
    currentUrl.searchParams.set("appid", OPENWEATHER_API_KEY);

    const forecastUrl = new URL(
      "https://api.openweathermap.org/data/2.5/forecast"
    );
    forecastUrl.searchParams.set("lat", latitude);
    forecastUrl.searchParams.set("lon", longitude);
    forecastUrl.searchParams.set("units", "metric");
    forecastUrl.searchParams.set("appid", OPENWEATHER_API_KEY);

    const [currentResponse, forecastResponse] = await Promise.all([
      fetch(currentUrl),
      fetch(forecastUrl)
    ]);

    const current = await currentResponse.json();
    const forecastData = await forecastResponse.json();

    if (!currentResponse.ok) {
      throw new Error(current.message || "Current weather request failed.");
    }

    if (!forecastResponse.ok) {
      throw new Error(forecastData.message || "Forecast request failed.");
    }

    // Select the forecast closest to midday for each date
    const daily = {};

    for (const item of forecastData.list) {
      const date = item.dt_txt.split(" ")[0];
      const hour = Number(item.dt_txt.split(" ")[1].slice(0, 2));

      if (
        !daily[date] ||
        Math.abs(hour - 12) < Math.abs(daily[date].hour - 12)
      ) {
        daily[date] = { item, hour };
      }
    }

    const forecast = Object.values(daily)
      .slice(0, 5)
      .map(({ item }) => ({
        day: new Date(item.dt * 1000).toLocaleDateString("en-US", {
          weekday: "short",
          timeZone: "UTC"
        }),
        temp: Math.round(item.main.temp),
        condition: item.weather[0].description
      }));

    res.json({
      district: locationName,
      country,
      latitude,
      longitude,
      temp: Math.round(current.main.temp),
      condition: current.weather[0].description,
      alert: "",
      forecast
    });

  } catch (error) {
    console.error("Weather API error:", error.message);

    res.status(502).json({
      message: "Unable to retrieve weather data.",
      error: error.message
    });
  }
});

export default router;
