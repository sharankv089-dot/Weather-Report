const API_KEY = '3128ff16bcf214bd1ca996dad2a4f01a';
const BASE_URL = 'https://api.openweathermap.org/data/2.5/';

// DOM Elements
const cityInput = document.getElementById('city-input');
const searchBtn = document.getElementById('search-btn');
const geoBtn = document.getElementById('geo-btn');
const weatherContent = document.getElementById('weather-content');
const loading = document.getElementById('loading');
const errorMsg = document.getElementById('error-message');
const errorText = document.getElementById('error-text');

// Weather Display Elements
const cityName = document.getElementById('city-name');
const currentDate = document.getElementById('current-date');
const tempEl = document.getElementById('temperature');
const weatherIcon = document.getElementById('weather-icon');
const condition = document.getElementById('weather-condition');
const minTemp = document.getElementById('min-temp');
const maxTemp = document.getElementById('max-temp');
const humidity = document.getElementById('humidity');
const windSpeed = document.getElementById('wind-speed');
const pressure = document.getElementById('pressure');
const sunriseTime = document.getElementById('sunrise-time');
const sunsetTime = document.getElementById('sunset-time');
const localTime = document.getElementById('local-time');
const forecastContainer = document.getElementById('forecast-container');

// Initialization
document.addEventListener('DOMContentLoaded', () => {
    // Try to get user location on load
    getUserLocation();

    // Search listeners
    searchBtn.addEventListener('click', () => {
        const city = cityInput.value.trim();
        if (city) fetchWeather(city);
    });

    cityInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            const city = cityInput.value.trim();
            if (city) fetchWeather(city);
        }
    });

    geoBtn.addEventListener('click', getUserLocation);
});

async function fetchWeather(query, isCoords = false) {
    showLoading();
    try {
        let currentUrl, forecastUrl;

        if (isCoords) {
            currentUrl = `${BASE_URL}weather?lat=${query.lat}&lon=${query.lon}&appid=${API_KEY}&units=metric`;
            forecastUrl = `${BASE_URL}forecast?lat=${query.lat}&lon=${query.lon}&appid=${API_KEY}&units=metric`;
        } else {
            currentUrl = `${BASE_URL}weather?q=${query}&appid=${API_KEY}&units=metric`;
            forecastUrl = `${BASE_URL}forecast?q=${query}&appid=${API_KEY}&units=metric`;
        }

        const [weatherRes, forecastRes] = await Promise.all([
            fetch(currentUrl),
            fetch(forecastUrl)
        ]);

        if (weatherRes.status === 404) {
            throw new Error('City not found. Please check the spelling.');
        } else if (weatherRes.status === 401) {
            throw new Error('Invalid API Key. Please check your credentials.');
        } else if (!weatherRes.ok || !forecastRes.ok) {
            throw new Error('Unable to fetch weather data. Please try again later.');
        }

        const weatherData = await weatherRes.json();
        const forecastData = await forecastRes.json();

        updateUI(weatherData, forecastData);
    } catch (err) {
        // If it's a network error (failed to fetch)
        if (err.name === 'TypeError' && err.message === 'Failed to fetch') {
            showError('Network error. Please check your connection.');
        } else {
            showError(err.message);
        }
    }
}

function updateUI(weather, forecast) {
    // Hide loaders and errors
    loading.classList.add('hidden');
    errorMsg.classList.add('hidden');
    weatherContent.classList.remove('hidden');

    // Basic Info
    cityName.textContent = `${weather.name}, ${weather.sys.country}`;
    currentDate.textContent = formatDate(new Date());
    tempEl.textContent = Math.round(weather.main.temp);
    weatherIcon.src = `https://openweathermap.org/img/wn/${weather.weather[0].icon}@4x.png`;
    condition.textContent = weather.weather[0].description;
    minTemp.textContent = Math.round(weather.main.temp_min);
    maxTemp.textContent = Math.round(weather.main.temp_max);

    // Detailed Info
    humidity.textContent = weather.main.humidity;
    windSpeed.textContent = (weather.wind.speed * 3.6).toFixed(1); // Convert m/s to km/h
    pressure.textContent = weather.main.pressure;
    sunriseTime.textContent = formatTime(weather.sys.sunrise, weather.timezone);
    sunsetTime.textContent = formatTime(weather.sys.sunset, weather.timezone);

    // Update Local Time
    const now = new Date();
    const utc = now.getTime() + (now.getTimezoneOffset() * 60000);
    const localDate = new Date(utc + (1000 * weather.timezone));
    localTime.textContent = localDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    // Background Change
    updateBackground(weather.weather[0].main.toLowerCase());

    // Forecast
    renderForecast(forecast.list);
}

function renderForecast(list) {
    forecastContainer.innerHTML = '';
    // OpenWeather forecast gives data every 3 hours. We want daily (approx same time each day)
    const dailyData = list.filter(item => item.dt_txt.includes('12:00:00'));

    dailyData.forEach(item => {
        const date = new Date(item.dt_txt);
        const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });

        const div = document.createElement('div');
        div.className = 'forecast-item';
        div.innerHTML = `
            <p class="day">${dayName}</p>
            <img src="https://openweathermap.org/img/wn/${item.weather[0].icon}.png" alt="forecast icon">
            <p class="temp">${Math.round(item.main.temp)}°C</p>
            <p style="font-size: 0.8rem; color: var(--text-secondary)">${item.weather[0].main}</p>
        `;
        forecastContainer.appendChild(div);
    });
}

function updateBackground(condition) {
    document.body.className = '';
    if (condition.includes('cloud')) {
        document.body.classList.add('weather-clouds');
    } else if (condition.includes('rain') || condition.includes('drizzle')) {
        document.body.classList.add('weather-rain');
    } else if (condition.includes('clear')) {
        document.body.classList.add('weather-clear');
    } else if (condition.includes('snow')) {
        document.body.classList.add('weather-snow');
    } else if (condition.includes('thunder')) {
        document.body.classList.add('weather-thunderstorm');
    } else {
        document.body.classList.add('weather-mist');
    }
}

// Helpers
function formatDate(date) {
    return date.toLocaleDateString('en-US', {
        weekday: 'long',
        day: 'numeric',
        month: 'long'
    });
}

function formatTime(timestamp, timezone) {
    const date = new Date((timestamp + timezone) * 1000);
    return date.getUTCHours().toString().padStart(2, '0') + ':' +
        date.getUTCMinutes().toString().padStart(2, '0');
}

function getUserLocation() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                fetchWeather({ lat: pos.coords.latitude, lon: pos.coords.longitude }, true);
            },
            () => {
                // Fallback to a default city if geo fails
                fetchWeather('London');
            }
        );
    } else {
        fetchWeather('London');
    }
}

function showLoading() {
    weatherContent.classList.add('hidden');
    errorMsg.classList.add('hidden');
    loading.classList.remove('hidden');
}

function showError(message) {
    loading.classList.add('hidden');
    weatherContent.classList.add('hidden');
    errorMsg.classList.remove('hidden');
    errorText.textContent = message;
}
