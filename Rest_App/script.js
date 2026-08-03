const cityInput = document.getElementById("city");
const apiKeyInput = document.getElementById("apiKey");
const searchBtn = document.getElementById("searchBtn");
const statusMessage = document.getElementById("status");
const currentWeather = document.getElementById("currentWeather");
const forecastContainer = document.getElementById("forecast");

const apiBaseUrl = "https://api.open-meteo.com/v1/forecast";
const savedApiKey = localStorage.getItem("owm-api-key") || "";

apiKeyInput.value = savedApiKey;
localStorage.setItem("owm-api-key", savedApiKey);

function formatTemperature(temp) {
    return `${Math.round(temp)}°C`;
}

function getWeatherIcon(icon) {
    return `https://openweathermap.org/img/wn/${icon}@2x.png`;
}

function renderCurrentWeather(data) {
    currentWeather.innerHTML = `
        <article class="weather-card">
            <h2>${data.name}</h2>
            <div class="weather-main">
                <div>
                    <img src="${getWeatherIcon(data.icon)}" alt="${data.description}">
                    <p>${data.description}</p>
                </div>
                <div class="weather-meta">
                    <strong>${formatTemperature(data.temperature)}</strong>
                    <span>Humidity: ${data.humidity}%</span>
                    <span>Pressure: ${data.pressure} hPa</span>
                </div>
            </div>
        </article>
    `;
}

function renderForecast(items) {
    forecastContainer.innerHTML = items.slice(0, 5).map((item) => {
        const date = new Date(item.time);

        return `
            <article class="forecast-item">
                <h3>${date.toLocaleDateString(undefined, { weekday: "short" })}</h3>
                <img src="${getWeatherIcon(item.icon)}" alt="${item.description}">
                <p>${item.description}</p>
                <strong>${formatTemperature(item.temperature)}</strong>
            </article>
        `;
    }).join("");
}

async function loadWeather(city) {
    const coords = city.split(",").map((value) => Number(value.trim()));
    let latitude = 19.0728;
    let longitude = 72.8826;

    if (coords.length === 2 && coords.every((value) => !Number.isNaN(value))) {
        latitude = coords[0];
        longitude = coords[1];
    }

    const response = await fetch(`${apiBaseUrl}?latitude=${latitude}&longitude=${longitude}&hourly=temperature_2m,relative_humidity_2m,pressure_msl,surface_pressure,dew_point_2m,precipitation&current=temperature_2m,relative_humidity_2m,pressure_msl,surface_pressure,weather_code&timezone=auto`);

    if (!response.ok) {
        throw new Error("Unable to load weather data.");
    }

    const data = await response.json();
    const current = data.current;
    const hourly = data.hourly;

    const weatherData = {
        name: city || "Mumbai",
        temperature: current.temperature_2m,
        humidity: current.relative_humidity_2m,
        pressure: current.surface_pressure,
        description: getDescriptionFromCode(current.weather_code),
        icon: getIconFromCode(current.weather_code)
    };

    const forecastItems = hourly.time.slice(0, 5).map((time, index) => ({
        time,
        temperature: hourly.temperature_2m[index],
        humidity: hourly.relative_humidity_2m[index],
        description: getDescriptionFromCode(hourly.weather_code ? hourly.weather_code[index] : 0),
        icon: getIconFromCode(hourly.weather_code ? hourly.weather_code[index] : 0)
    }));

    renderCurrentWeather(weatherData);
    renderForecast(forecastItems);
}

function getDescriptionFromCode(code) {
    const descriptions = {
        0: "Clear sky",
        1: "Mainly clear",
        2: "Partly cloudy",
        3: "Overcast",
        45: "Fog",
        48: "Depositing rime fog",
        51: "Light drizzle",
        53: "Moderate drizzle",
        55: "Dense drizzle",
        61: "Slight rain",
        63: "Moderate rain",
        65: "Heavy rain",
        71: "Slight snow",
        73: "Moderate snow",
        75: "Heavy snow",
        95: "Thunderstorm"
    };
    return descriptions[code] || "Weather update";
}

function getIconFromCode(code) {
    if (code >= 95) return "11d";
    if (code >= 61) return "10d";
    if (code >= 51) return "09d";
    if (code >= 45) return "50d";
    if (code >= 3) return "04d";
    if (code === 1 || code === 2) return "02d";
    if (code === 0) return "01d";
    return "01d";
}


searchBtn.addEventListener("click", async () => {
    const city = cityInput.value.trim();

    if (!city) {
        statusMessage.textContent = "Please enter a city or coordinates.";
        return;
    }

    statusMessage.textContent = "Loading weather...";

    try {
        await loadWeather(city);
        statusMessage.textContent = `Showing weather for ${city}.`;
    } catch (error) {
        currentWeather.innerHTML = "";
        forecastContainer.innerHTML = "";
        statusMessage.textContent = error instanceof Error ? error.message : "Something went wrong.";
    }
});

cityInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
        searchBtn.click();
    }
});
