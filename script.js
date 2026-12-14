const $ = (id) => document.getElementById(id);

const form = $("searchForm");
const input = $("cityInput");
const searchButton = $("searchBtn");
const loader = $("loader");
const result = $("result");
const errorBox = $("error");
const favoriteButton = $("favoriteBtn");
const favoritesToggle = $("favoritesToggle");
const favoritesPanel = $("favoritesPanel");
const favoritesList = $("favoritesList");
const favoritesEmpty = $("favoritesEmpty");
const themeToggle = $("themeToggle");

const cityName = $("cityName");
const temperature = $("temperature");
const weatherText = $("weatherText");
const weatherEmoji = $("weatherEmoji");
const wind = $("wind");
const windStrength = $("windStrength");
const windDirection = $("windDirection");
const windGust = $("windGust");
const humidity = $("humidity");
const timezone = $("timezone");
const updated = $("updated");
const forecast = $("forecast");

const FAVORITES_KEY = "weather-favorites";
const THEME_KEY = "weather-theme";

// --- Конфигурация внешнего API, которому нужен собственный ключ ---
// Сервис: OpenWeatherMap Air Pollution API (индекс качества воздуха).
// Бесплатный ключ можно получить на https://openweathermap.org/api — после
// регистрации вставьте его вместо строки-заглушки ниже.
/* ============================================================ */
/* ⚠️  ВСТАВЬТЕ СВОЙ API-КЛЮЧ СЮДА, ВМЕСТО СТРОКИ-ЗАГЛУШКИ  ⚠️   */
/* ============================================================ */
const AIR_QUALITY_API_KEY = "a060a798b6c382defac04e70b1e9bf3f";
/* ============================================================ */

const AIR_QUALITY_API_URL = "https://api.openweathermap.org/data/2.5/air_pollution";

const AQI_LEVELS = {
  1: { label: "Хорошо", description: "Воздух чистый, ограничений нет." },
  2: { label: "Приемлемо", description: "Качество воздуха в пределах нормы." },
  3: { label: "Умеренно", description: "Чувствительным людям стоит сократить время на улице." },
  4: { label: "Плохо", description: "Рекомендуется ограничить длительные прогулки на улице." },
  5: { label: "Очень плохо", description: "Лучше оставаться в помещении, особенно людям с заболеваниями." },
};

const WEATHER = {
  0: ["Ясно", "☀️"], 1: ["Преимущественно ясно", "🌤️"],
  2: ["Переменная облачность", "⛅"], 3: ["Пасмурно", "☁️"],
  45: ["Туман", "🌫️"], 48: ["Изморозь", "🌫️"],
  51: ["Лёгкая морось", "🌦️"], 53: ["Морось", "🌦️"],
  55: ["Сильная морось", "🌧️"], 56: ["Ледяная морось", "🌧️"],
  57: ["Сильная ледяная морось", "🌧️"], 61: ["Лёгкий дождь", "🌦️"],
  63: ["Дождь", "🌧️"], 65: ["Ливень", "🌧️"],
  66: ["Ледяной дождь", "🌧️"], 67: ["Сильный ледяной дождь", "🌧️"],
  71: ["Снег", "🌨️"], 73: ["Снегопад", "❄️"],
  75: ["Сильный снег", "❄️"], 77: ["Снежная крупа", "🌨️"],
  80: ["Слабый ливневый дождь", "🌦️"], 81: ["Ливневый дождь", "🌧️"],
  82: ["Сильный ливень", "🌧️"], 85: ["Снегопад", "🌨️"],
  86: ["Сильный снегопад", "❄️"], 95: ["Гроза", "⛈️"],
  96: ["Гроза с градом", "⛈️"], 99: ["Сильная гроза с градом", "⛈️"],
};

let currentPlace = null;
let requestId = 0;
let airQualityRequestId = 0;
let favorites = readFavorites();

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const city = input.value.trim();
  if (city) loadCity(city);
  else showError("Введите название города.");
});

favoriteButton.addEventListener("click", toggleFavorite);

favoritesToggle.addEventListener("click", () => {
  const opening = favoritesPanel.classList.contains("hidden");
  favoritesPanel.classList.toggle("hidden", !opening);
  favoritesToggle.setAttribute("aria-expanded", String(opening));
});

themeToggle?.addEventListener("click", () => {
  applyTheme(document.body.dataset.theme === "light" ? "dark" : "light");
});

function readStorage(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key) || fallback);
  } catch {
    return JSON.parse(fallback);
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    showError("Не удалось сохранить данные в этом браузере.");
    return false;
  }
}

function readFavorites() {
  const saved = readStorage(FAVORITES_KEY, "[]");
  if (!Array.isArray(saved)) return [];
  return saved.filter((place) =>
    place &&
    typeof place.name === "string" &&
    Number.isFinite(place.latitude) &&
    Number.isFinite(place.longitude)
  );
}

function placeKey(place) {
  return `${place.latitude}:${place.longitude}`;
}

function isFavorite(place) {
  return favorites.some((item) => placeKey(item) === placeKey(place));
}

function saveFavorites() {
  if (writeStorage(FAVORITES_KEY, favorites)) {
    renderFavorites();
    updateFavoriteButton();
  }
}

function renderFavorites() {
  favoritesList.replaceChildren();
  favoritesEmpty.classList.toggle("hidden", favorites.length > 0);

  const fragment = document.createDocumentFragment();
  for (const place of favorites) {
    const item = document.createElement("div");
    item.className = "favorite-item";

    const select = document.createElement("button");
    select.type = "button";
    select.className = "favorite-city";
    select.textContent = `${place.name}${place.country ? `, ${place.country}` : ""}`;
    select.addEventListener("click", () => loadPlace(place), { once: true });

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "favorite-remove";
    remove.textContent = "×";
    remove.setAttribute("aria-label", `Удалить ${place.name} из избранного`);
    remove.addEventListener("click", () => {
      favorites = favorites.filter((item) => placeKey(item) !== placeKey(place));
      saveFavorites();
    });

    item.append(select, remove);
    fragment.append(item);
  }
  favoritesList.append(fragment);
}

function updateFavoriteButton() {
  const saved = Boolean(currentPlace && isFavorite(currentPlace));
  favoriteButton.disabled = !currentPlace;
  favoriteButton.textContent = saved ? "★ В избранном" : "☆ Добавить в избранное";
  favoriteButton.classList.toggle("is-favorite", saved);
}

function toggleFavorite() {
  if (!currentPlace) return;
  if (isFavorite(currentPlace)) {
    favorites = favorites.filter((place) => placeKey(place) !== placeKey(currentPlace));
  } else {
    favorites.push({
      name: currentPlace.name,
      country: currentPlace.country || "",
      latitude: currentPlace.latitude,
      longitude: currentPlace.longitude,
      timezone: currentPlace.timezone || "",
    });
  }
  saveFavorites();
}

function applyTheme(theme) {
  const isLight = theme === "light";
  document.body.dataset.theme = isLight ? "light" : "dark";
  if (themeToggle) {
    themeToggle.textContent = isLight ? "🌙 Тёмная" : "☀️ Светлая";
    themeToggle.setAttribute(
      "aria-label",
      isLight ? "Переключить на тёмную тему" : "Переключить на светлую тему"
    );
  }
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.content = isLight ? "#eef4f4" : "#111820";
  try {
    localStorage.setItem(THEME_KEY, isLight ? "light" : "dark");
  } catch {
    // Тема всё равно применяется, если localStorage недоступен.
  }
}

function readTheme() {
  try {
    return localStorage.getItem(THEME_KEY) === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

async function loadCity(city) {
  const activeRequest = ++requestId;
  setLoading(true);
  hideError();

  try {
    const place = await findCity(city);
    if (activeRequest !== requestId) return;
    await loadPlace(place, activeRequest);
  } catch (error) {
    if (activeRequest !== requestId) return;
    showError(error.message || "Не удалось загрузить прогноз.");
  } finally {
    if (activeRequest === requestId) setLoading(false);
  }
}

async function loadPlace(place, activeRequest = ++requestId) {
  setLoading(true);
  hideError();
  try {
    const weather = await loadWeather(place.latitude, place.longitude);
    if (activeRequest !== requestId) return;
    currentPlace = place;
    renderCurrent(place, weather.current, weather.timezone);
    renderForecast(weather.daily);
    updateFavoriteButton();
    loadAirQuality(place);
  } catch (error) {
    if (activeRequest !== requestId) return;
    showError(error.message || "Не удалось загрузить прогноз.");
  } finally {
    if (activeRequest === requestId) setLoading(false);
  }
}

async function findCity(city) {
  const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
  url.search = new URLSearchParams({ name: city, count: "1", language: "ru", format: "json" });
  const response = await fetch(url);
  if (!response.ok) throw new Error("Не удалось найти этот город.");
  const data = await response.json();
  if (!data.results?.[0]) throw new Error("Город не найден. Проверьте название и попробуйте снова.");
  return data.results[0];
}

async function loadWeather(latitude, longitude) {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.search = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: "temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m,wind_gusts_10m,weather_code",
    daily: "weather_code,temperature_2m_max,temperature_2m_min",
    forecast_days: "7",
    timezone: "auto",
  });

  const response = await fetch(url);
  if (!response.ok) throw new Error("Не удалось получить прогноз погоды.");
  const data = await response.json();
  if (!data.current || !data.daily?.time?.length) {
    throw new Error("Сервис погоды вернул неполные данные.");
  }
  return data;
}

function getWeather(code) {
  return WEATHER[code] || ["Нет данных", "❔"];
}

function formatTemperature(value) {
  return value == null ? "—" : String(Math.round(value));
}

function getWindDirection(degrees) {
  if (!Number.isFinite(degrees)) return "—";
  const names = ["С", "СВ", "В", "ЮВ", "Ю", "ЮЗ", "З", "СЗ"];
  return names[Math.round(degrees / 45) % names.length];
}

function getWindStrength(speed) {
  if (!Number.isFinite(speed)) return "нет данных";
  if (speed < 2) return "тихий";
  if (speed < 6) return "лёгкий";
  if (speed < 12) return "умеренный";
  if (speed < 20) return "сильный";
  return "штормовой";
}

function renderCurrent(place, current, zone) {
  const [description, emoji] = getWeather(current.weather_code);
  cityName.textContent = `${place.name}${place.country ? `, ${place.country}` : ""}`;
  temperature.textContent = formatTemperature(current.temperature_2m);
  weatherText.textContent = description;
  weatherEmoji.textContent = emoji;
  wind.textContent = formatTemperature(current.wind_speed_10m);
  if (windStrength) windStrength.textContent = `Скорость ветра · ${getWindStrength(current.wind_speed_10m)}`;
  if (windDirection) windDirection.textContent = getWindDirection(current.wind_direction_10m);
  if (windGust) windGust.textContent = formatTemperature(current.wind_gusts_10m);
  humidity.textContent = formatTemperature(current.relative_humidity_2m);
  timezone.textContent = zone || place.timezone || "—";
  updated.textContent = new Date().toLocaleTimeString("ru-RU", {
    hour: "2-digit",
    minute: "2-digit",
  });
  result.classList.remove("hidden");
}

function formatDay(dateString, index) {
  if (index === 0) return "Сегодня";
  const [year, month, day] = dateString.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("ru-RU", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

function getClothingAdvice(minimum, maximum, weatherCode) {
  if (minimum == null || maximum == null) return "Нет данных о температуре.";

  let advice;
  if (maximum <= 0) advice = "Тёплая куртка, шапка и перчатки.";
  else if (minimum <= 0) advice = "Надень куртку и закрытую обувь.";
  else if (maximum <= 10) advice = "Подойдут демисезонная куртка и свитер.";
  else if (maximum <= 17) advice = "Возьми лёгкую куртку или тёплый свитер.";
  else if (maximum <= 25) advice = "Надень лёгкую одежду; захвати тонкий слой на вечер.";
  else advice = "Выбирай лёгкую одежду из дышащей ткани.";

  if ([71, 73, 75, 77, 85, 86].includes(weatherCode)) {
    advice += " Обувь с нескользящей подошвой.";
  } else if ([95, 96, 99].includes(weatherCode)) {
    advice += " При грозе лучше переждать непогоду в помещении.";
  } else if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(weatherCode)) {
    advice += " Возьми зонт или непромокаемую куртку.";
  }
  return advice;
}

function renderForecast(daily) {
  forecast.replaceChildren();
  const fragment = document.createDocumentFragment();

  for (let index = 0; index < Math.min(daily.time.length, 7); index += 1) {
    const [description, emoji] = getWeather(daily.weather_code?.[index]);
    const minimum = daily.temperature_2m_min?.[index];
    const maximum = daily.temperature_2m_max?.[index];

    const card = document.createElement("article");
    card.className = "card-day";
    card.innerHTML = `
      <div class="date">${formatDay(daily.time[index], index)}</div>
      <div class="emoji" aria-hidden="true">${emoji}</div>
      <div class="text">${description}</div>
      <div class="temps">${formatTemperature(maximum)}° <span>${formatTemperature(minimum)}°</span></div>
      <div class="outfit-tip">
        <span class="outfit-label">ЧТО НАДЕТЬ</span>
        <p>${getClothingAdvice(minimum, maximum, daily.weather_code?.[index])}</p>
      </div>
    `;
    fragment.append(card);
  }
  forecast.append(fragment);
}

function ensureAirQualityElement() {
  let container = $("airQuality");
  if (container) return container;

  container = document.createElement("section");
  container.id = "airQuality";
  container.className = "air-quality";
  container.setAttribute("aria-live", "polite");
  $(".current-weather").insertAdjacentElement("afterend", container);
  return container;
}

async function loadAirQuality(place) {
  const activeRequest = ++airQualityRequestId;
  const container = ensureAirQualityElement();

  if (!AIR_QUALITY_API_KEY || AIR_QUALITY_API_KEY.startsWith("ВАШ_")) {
    container.textContent =
      "Чтобы увидеть индекс качества воздуха, вставьте свой бесплатный API-ключ OpenWeatherMap.";
    return;
  }

  container.textContent = "Загружаем индекс качества воздуха…";
  try {
    const url = new URL(AIR_QUALITY_API_URL);
    url.search = new URLSearchParams({
      lat: String(place.latitude),
      lon: String(place.longitude),
      appid: AIR_QUALITY_API_KEY,
    });
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(
        response.status === 401
          ? "Неверный или неактивный API-ключ OpenWeatherMap."
          : "Сервис качества воздуха сейчас недоступен."
      );
    }
    const data = await response.json();
    if (activeRequest !== airQualityRequestId) return;
    const entry = data.list?.[0];
    if (!entry) throw new Error("Данные о качестве воздуха недоступны.");

    const level = AQI_LEVELS[entry.main?.aqi] || { label: "Нет данных", description: "" };
    const pm25 = entry.components?.pm2_5;
    container.innerHTML =
      `<strong>Качество воздуха: ${level.label}</strong>` +
      `<p>${level.description}${pm25 != null ? ` PM2.5: ${Math.round(pm25)} мкг/м³.` : ""}</p>`;
  } catch (error) {
    if (activeRequest !== airQualityRequestId) return;
    container.textContent = error.message || "Не удалось получить индекс качества воздуха.";
  }
}

function setLoading(isLoading) {
  loader.classList.toggle("hidden", !isLoading);
  searchButton.disabled = isLoading;
  searchButton.setAttribute("aria-busy", String(isLoading));
  if (isLoading) result.classList.add("hidden");
}

function showError(message) {
  errorBox.textContent = message;
  errorBox.classList.remove("hidden");
  result.classList.remove("hidden");
}

function hideError() {
  errorBox.textContent = "";
  errorBox.classList.add("hidden");
}

renderFavorites();
applyTheme(readTheme());
loadCity("Бишкек");
