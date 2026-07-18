import { useState, useEffect, useCallback } from 'react';
import { Cloud, CloudRain, Sun, Wind, Droplets, RefreshCw, AlertCircle, Loader2, Search } from 'lucide-react';

// Main Application Component
export default function App() {
  // State to store the weather data retrieved from the API
  const [weatherData, setWeatherData] = useState(null);
  
  // State to track if the application is currently fetching data
  const [loading, setLoading] = useState(true);
  
  // State to store any error messages if the fetch fails
  const [error, setError] = useState(null);

  // State to track the value typed into the search input field
  const [cityInput, setCityInput] = useState('');

  // State to keep track of the currently displayed city's name
  const [currentCityName, setCurrentCityName] = useState('New York City');

  // Function to fetch weather data, wrapped in useCallback to prevent unnecessary re-creations
  const fetchWeather = useCallback(async (cityToSearch, abortController) => {
    // Set loading to true when starting a new fetch and clear previous errors
    setLoading(true);
    setError(null);
    
    try {
      // Default coordinates for New York City
      let lat = 40.7128;
      let lon = -74.0060;
      let displayCity = "New York City";

      // If a city is provided, use the Geocoding API to get its coordinates first
      if (cityToSearch && cityToSearch.trim() !== "") {
        const geoResponse = await fetch(
          `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityToSearch)}&count=1&language=en&format=json`,
          { signal: abortController?.signal }
        );
        
        if (!geoResponse.ok) {
          throw new Error("Failed to search for city location.");
        }
        
        const geoData = await geoResponse.json();

        // Check if the geocoding API returned any matching locations
        if (!geoData.results || geoData.results.length === 0) {
          throw new Error(`City "${cityToSearch}" not found. Please check your spelling.`);
        }

        // Extract coordinates and formatted name of the top result
        const location = geoData.results[0];
        lat = location.latitude;
        lon = location.longitude;
        
        // Format the display name to include the state/province if available
        displayCity = `${location.name}${location.admin1 ? `, ${location.admin1}` : ''}`;
      }

      // Fetching weather data using the Open-Meteo API with the dynamic coordinates
      const response = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&hourly=relative_humidity_2m`,
        { signal: abortController?.signal }
      );

      // Check if the weather response is not OK
      if (!response.ok) {
        throw new Error(`Error: ${response.status} ${response.statusText}`);
      }

      // Parse the JSON data from the weather API response
      const data = await response.json();
      
      // Open-Meteo returns hourly humidity, we use the first hour as an approximation for the current humidity
      const currentHumidity = data.hourly?.relative_humidity_2m?.[0] ?? 50;

      // Update our weather data state
      setWeatherData({
        temperature: data.current_weather.temperature,
        windspeed: data.current_weather.windspeed,
        weathercode: data.current_weather.weathercode,
        humidity: currentHumidity,
      });

      // Update the name of the currently displayed city
      setCurrentCityName(displayCity);
      
    } catch (err) {
      // Only set the error state if the error wasn't caused by an intentional abort
      if (err.name !== 'AbortError') {
        setError(err.message || 'Failed to fetch weather data.');
      }
    } finally {
      // Ensure loading state is turned off regardless of success or failure
      if (!abortController || !abortController.signal.aborted) {
         setLoading(false);
      }
    }
  }, []);

  // useEffect hook to trigger the initial data fetch when the component mounts
  useEffect(() => {
    // Create an AbortController to manage cancelling the fetch request
    const abortController = new AbortController();
    
    // Call the fetch function with the default city (New York City)
    fetchWeather("New York City", abortController);

    // Cleanup function: cancels any pending fetch request to prevent memory leaks
    return () => {
      abortController.abort();
    };
  }, [fetchWeather]);

  // Handler for form submission when user searches for a city
  const handleSearchSubmit = (e) => {
    // Prevent the default browser form submission behavior which reloads the page
    e.preventDefault();
    if (cityInput.trim() !== "") {
      fetchWeather(cityInput);
      setCityInput(""); // Clear the input field after searching
    }
  };

  // Handler for the refresh button
  const handleRefresh = () => {
    // Re-fetch the weather data for the currently displayed city
    fetchWeather(currentCityName);
  };

  // Helper function to map WMO Weather interpretation codes to icons and descriptions
  const getWeatherDetails = (code) => {
    if (code === undefined) return { icon: <Sun className="w-24 h-24 text-yellow-400" />, desc: 'Unknown' };
    
    // Clear sky
    if (code === 0) return { icon: <Sun className="w-24 h-24 text-yellow-400" />, desc: 'Clear Sky' };
    // Partly cloudy, overcast
    if ([1, 2, 3].includes(code)) return { icon: <Cloud className="w-24 h-24 text-gray-300" />, desc: 'Cloudy' };
    // Rain, drizzle, showers
    if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return { icon: <CloudRain className="w-24 h-24 text-blue-400" />, desc: 'Rainy' };
    
    // Default fallback
    return { icon: <Sun className="w-24 h-24 text-yellow-400" />, desc: 'Sunny' };
  };

  return (
    // Main container with a dark, premium gradient background
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 flex items-center justify-center p-6 text-slate-100 font-sans">
      
      {/* Weather Card Container with glassmorphism effects */}
      <div className="relative w-full max-w-md bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-8 shadow-[0_8px_32px_0_rgba(0,0,0,0.37)] overflow-hidden">
        
        {/* Decorative background blobs for aesthetic enhancement */}
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-blue-500/30 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-purple-500/30 rounded-full blur-3xl pointer-events-none"></div>

        {/* Header section with Title and Refresh Button */}
        <div className="flex justify-between items-center mb-6 relative z-10">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">Weather</h1>
            <p className="text-sm text-slate-400">{currentCityName}</p>
          </div>
          
          {/* Refresh button with conditional animation when loading */}
          <button 
            onClick={handleRefresh}
            disabled={loading}
            className={`p-2 rounded-full bg-white/5 hover:bg-white/15 border border-white/10 transition-all duration-300 ${loading ? 'opacity-50 cursor-not-allowed' : 'hover:scale-105 active:scale-95'}`}
            aria-label="Refresh weather data"
          >
            <RefreshCw className={`w-5 h-5 text-slate-300 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* Search Form: Only triggers fetch on form submit (not keystroke) */}
        <form onSubmit={handleSearchSubmit} className="relative z-10 mb-8">
          <div className="relative flex items-center">
            <Search className="absolute left-3 w-5 h-5 text-slate-400 pointer-events-none" />
            <input 
              type="text"
              value={cityInput}
              onChange={(e) => setCityInput(e.target.value)}
              placeholder="Search for a city..."
              className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-10 pr-[5.5rem] text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all backdrop-blur-md"
            />
            <button 
              type="submit"
              disabled={loading || !cityInput.trim()}
              className="absolute right-2 px-3 py-1.5 bg-blue-500/20 hover:bg-blue-500/40 disabled:opacity-50 disabled:cursor-not-allowed text-blue-200 text-sm font-medium rounded-lg transition-colors border border-blue-500/30"
            >
              Search
            </button>
          </div>
        </form>

        {/* Conditional Rendering based on state */}
        <div className="relative z-10 min-h-[250px] flex flex-col justify-center">
          
          {/* 1. Loading State */}
          {loading && !weatherData && (
            <div className="flex flex-col items-center justify-center text-blue-400 space-y-4 animate-pulse">
              <Loader2 className="w-12 h-12 animate-spin" />
              <p className="text-sm font-medium tracking-wider uppercase">Fetching forecast...</p>
            </div>
          )}

          {/* 2. Error State */}
          {error && !loading && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-6 flex flex-col items-center text-center space-y-3">
              <AlertCircle className="w-10 h-10 text-red-400" />
              <p className="text-red-200 font-medium">{error}</p>
              <button 
                onClick={() => fetchWeather(currentCityName)}
                className="mt-2 px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-100 text-sm rounded-lg transition-colors border border-red-500/20"
              >
                Try Again
              </button>
            </div>
          )}

          {/* 3. Data Display State */}
          {!loading && !error && weatherData && (
            <div className="flex flex-col items-center animate-in fade-in zoom-in duration-500">
              
              {/* Dynamic Weather Icon based on current weather code */}
              <div className="mb-6 drop-shadow-[0_0_15px_rgba(255,255,255,0.2)]">
                {getWeatherDetails(weatherData.weathercode).icon}
              </div>
              
              {/* Temperature Display */}
              <div className="flex items-start justify-center mb-2">
                <span className="text-7xl font-extrabold tracking-tighter text-transparent bg-clip-text bg-gradient-to-br from-white to-slate-400">
                  {Math.round(weatherData.temperature)}
                </span>
                <span className="text-3xl font-medium text-slate-400 mt-2">°C</span>
              </div>
              
              {/* Textual Weather Description */}
              <p className="text-xl text-slate-300 font-medium mb-8">
                {getWeatherDetails(weatherData.weathercode).desc}
              </p>

              {/* Auxiliary Metrics (Wind & Humidity) */}
              <div className="grid grid-cols-2 gap-4 w-full">
                
                {/* Wind Metric */}
                <div className="bg-white/5 border border-white/10 rounded-2xl p-4 flex items-center space-x-3 backdrop-blur-md">
                  <div className="p-2 bg-blue-500/20 rounded-full">
                    <Wind className="w-5 h-5 text-blue-300" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-400 font-medium uppercase tracking-wider mb-1">Wind</p>
                    <p className="text-sm font-semibold text-slate-200">{weatherData.windspeed} km/h</p>
                  </div>
                </div>
                
                {/* Humidity Metric */}
                <div className="bg-white/5 border border-white/10 rounded-2xl p-4 flex items-center space-x-3 backdrop-blur-md">
                  <div className="p-2 bg-purple-500/20 rounded-full">
                    <Droplets className="w-5 h-5 text-purple-300" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-400 font-medium uppercase tracking-wider mb-1">Humidity</p>
                    <p className="text-sm font-semibold text-slate-200">{weatherData.humidity}%</p>
                  </div>
                </div>
                
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
