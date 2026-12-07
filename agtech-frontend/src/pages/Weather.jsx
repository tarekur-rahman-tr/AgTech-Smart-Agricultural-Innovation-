
import { useEffect, useState } from 'react';
import {
  searchWeatherLocations,
  getWeatherByLocation
} from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import Loader from '../components/Loader.jsx';

export default function Weather() {
  const { user } = useAuth();

  const [query, setQuery] = useState(user?.district || 'Dhaka');
  const [locations, setLocations] = useState([]);
  const [selectedLocation, setSelectedLocation] = useState(null);

  const [data, setData] = useState(null);
  const [searching, setSearching] = useState(false);
  const [loading, setLoading] = useState(false);

  const [searchError, setSearchError] = useState('');
  const [error, setError] = useState('');

  // Search locations when the user types
  useEffect(() => {
    const trimmedQuery = query.trim();

    if (trimmedQuery.length < 2) {
      setLocations([]);
      setSearchError('');
      return;
    }

    let cancelled = false;

    const timer = setTimeout(async () => {
      setSearching(true);
      setSearchError('');

      try {
        const results = await searchWeatherLocations(trimmedQuery);

        if (!cancelled) {
          setLocations(results);
        }
      } catch (err) {
        if (!cancelled) {
          setLocations([]);
          setSearchError(
            'Could not search locations. Check your backend connection.'
          );
        }
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 500);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  // Load weather after selecting a location
  useEffect(() => {
    if (!selectedLocation) return;

    let cancelled = false;

    const loadWeather = async () => {
      setLoading(true);
      setError('');
      setData(null);

      try {
        const result = await getWeatherByLocation(selectedLocation);

        if (!cancelled) setData(result);
      } catch (err) {
        if (!cancelled) {
          setError(
            'Could not load weather. Please try another location.'
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadWeather();

    return () => {
      cancelled = true;
    };
  }, [selectedLocation]);

  const selectLocation = (location) => {
    setSelectedLocation(location);
    setQuery(location.displayName || location.name);
    setLocations([]);
    setData(null);
  };

  return (
    <div className="container">
      <div className="between">
        <h1 className="title">Weather Alerts</h1>
      </div>

      {/* Location search */}
      <div className="card" style={{ marginBottom: 20 }}>
        <label htmlFor="weather-location">
          Search location
        </label>

        <input
          id="weather-location"
          className="input"
          type="text"
          value={query}
          placeholder="Search city, district, upazila or village..."
          onChange={(e) => {
            setQuery(e.target.value);
            setSelectedLocation(null);
            setData(null);
          }}
          style={{ width: '100%', marginTop: 8 }}
        />

        {searching && (
          <p className="muted">Searching locations...</p>
        )}

        {searchError && (
          <div className="alert" role="alert">
            {searchError}
          </div>
        )}

        {/* Location suggestions */}
        {locations.length > 0 && (
          <div style={{ marginTop: 12 }}>
            {locations.map((location, index) => (
              <button
                key={`${location.latitude}-${location.longitude}-${index}`}
                type="button"
                className="card"
                onClick={() => selectLocation(location)}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  marginBottom: 8,
                  cursor: 'pointer',
                  display: 'block'
                }}
              >
                <strong>{location.name}</strong>
                <p className="muted">
                  {location.displayName}
                </p>
                <small className="muted">
                  {location.locationType || location.type || 'Location'}
                </small>
              </button>
            ))}
          </div>
        )}

        {!searching &&
          query.trim().length >= 2 &&
          locations.length === 0 &&
          !searchError && (
            <p className="muted">
              No locations found. Try another search.
            </p>
          )}
      </div>

      {/* Selected location */}
      {selectedLocation && (
        <p className="muted">
          Weather location: {selectedLocation.name}
        </p>
      )}

      {error && (
        <div className="alert" role="alert">
          {error}
        </div>
      )}

      {loading && <Loader />}

      {/* Current weather and forecast */}
      {data && !loading && (
        <>
          {data.alert && (
            <div className="alert" style={{ fontSize: 19 }}>
              {data.alert}
            </div>
          )}

          <div className="card">
            <p className="muted">
              Now in {data.district}
              {data.country ? `, ${data.country}` : ''}
            </p>

            <p className="big-temp">
              {data.temp}°C
            </p>

            <p className="muted">
              {data.condition}
            </p>
          </div>

          <h2 style={{ marginTop: 24 }}>5-Day Forecast</h2>

          <div className="forecast">
            {data.forecast?.map((f, index) => (
              <div
                className="card"
                key={`${f.day}-${index}`}
                style={{ alignItems: 'center' }}
              >
                <h3>{f.day}</h3>
                <p>{f.temp}°C</p>
                <p className="muted">{f.condition}</p>
              </div>
            ))}
          </div>
        </>
      )}

      {!selectedLocation && !loading && (
        <p className="muted">
          Search for a location and select a result to see its weather.
        </p>
      )}
    </div>
  );
}
