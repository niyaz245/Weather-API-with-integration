const form = document.querySelector("#searchForm");
const input = document.querySelector("#cityInput");
const btn = document.querySelector("#searchBtn");
const loader = document.querySelector("#loader");
const result = document.querySelector("#result");
const errorBox = document.querySelector("#error");
const favoriteBtn = document.querySelector("#favoriteBtn");
const favoritesToggle = document.querySelector("#favoritesToggle");
const favoritesPanel = document.querySelector("#favoritesPanel");
const favoritesList = document.querySelector("#favoritesList");
const favoritesEmpty = document.querySelector("#favoritesEmpty");
const themeToggle = document.querySelector("#themeToggle");
const worldClockForm = document.querySelector("#worldClockForm");
const worldClockCityInput = document.querySelector("#worldClockCityInput");
const worldClockAddButton = document.querySelector("#worldClockAddButton");
const worldClockError = document.querySelector("#worldClockError");
const worldClockEmpty = document.querySelector("#worldClockEmpty");
const worldClockList = document.querySelector("#worldClockList");
const placePhoto = document.querySelector("#placePhoto");
const placePhotoImage = document.querySelector("#placePhotoImage");
const photoPlaceholder = document.querySelector("#photoPlaceholder");
const photoDescription = document.querySelector("#photoDescription");
const photoCredit = document.querySelector("#photoCredit");

const elCity = document.querySelector("#cityName");
const elTemp = document.querySelector("#temperature");
const elText = document.querySelector("#weatherText");
const elEmoji = document.querySelector("#weatherEmoji");
const elWind = document.querySelector("#wind");
const elHum = document.querySelector("#humidity");
const elTZ = document.querySelector("#timezone");
const elUpd = document.querySelector("#updated");
const elForecast = document.querySelector("#forecast");

const FAVORITES_KEY = "weather-favorites";
const THEME_KEY = "weather-theme";
const WORLD_CLOCKS_KEY = "weather-world-clocks";
const THEMES = [
  { id: "graphite", label: "Графит" },
  { id: "light", label: "Светлая" },
  { id: "ocean", label: "Морская" },
];

const WEATHER = {
  0: { text: "Ясно", emoji: "☀️" },
  1: { text: "Преимущественно ясно", emoji: "🌤️" },
  2: { text: "Переменная облачность", emoji: "⛅" },
  3: { text: "Пасмурно", emoji: "☁️" },
  45: { text: "Туман", emoji: "🌫️" },
  48: { text: "Изморозь", emoji: "🌫️" },
  51: { text: "Лёгкая морось", emoji: "🌦️" },
  53: { text: "Морось", emoji: "🌦️" },
  55: { text: "Сильная морось", emoji: "🌧️" },
  56: { text: "Ледяная морось", emoji: "🌧️" },
  57: { text: "Сильная ледяная морось", emoji: "🌧️" },
  61: { text: "Лёгкий дождь", emoji: "🌦️" },
  63: { text: "Дождь", emoji: "🌧️" },
  65: { text: "Ливень", emoji: "🌧️" },
  66: { text: "Ледяной дождь", emoji: "🌧️" },
  67: { text: "Сильный ледяной дождь", emoji: "🌧️" },
  71: { text: "Снег", emoji: "🌨️" },
  73: { text: "Снегопад", emoji: "❄️" },
  75: { text: "Сильный снег", emoji: "❄️" },
  77: { text: "Снежная крупа", emoji: "🌨️" },
  80: { text: "Слабый ливневый дождь", emoji: "🌦️" },
  81: { text: "Ливневый дождь", emoji: "🌧️" },
  82: { text: "Сильный ливень", emoji: "🌧️" },
  85: { text: "Снегопад", emoji: "🌨️" },
  86: { text: "Сильный снегопад", emoji: "❄️" },
  95: { text: "Гроза", emoji: "⛈️" },
  96: { text: "Гроза с градом", emoji: "⛈️" },
  99: { text: "Сильная гроза с градом", emoji: "⛈️" },
};

let currentPlace = null;
let photoRequestId = 0;
let favorites = readFavorites();
let worldClocks = readWorldClocks();
const worldClockDisplays = [];

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const city = input.value.trim();
  if (!city) {
    showError("Введите название города.");
    return;
  }
  loadByCity(city);
});

favoriteBtn.addEventListener("click", toggleCurrentFavorite);
favoritesToggle.addEventListener("click", toggleFavoritesPanel);
themeToggle.addEventListener("click", cycleTheme);
worldClockForm.addEventListener("submit", addWorldClock);

function readFavorites() {
  try {
    const saved = JSON.parse(localStorage.getItem(FAVORITES_KEY) || "[]");
    if (!Array.isArray(saved)) return [];
    return saved.filter(
      (place) =>
        place &&
        typeof place.name === "string" &&
        typeof place.latitude === "number" &&
        typeof place.longitude === "number"
    );
  } catch (error) {
    console.error("Не удалось прочитать список избранного:", error);
    return [];
  }
}

function saveFavorites() {
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
    renderFavorites();
    return true;
  } catch (error) {
    showError("Не удалось сохранить избранное в этом браузере.");
    console.error("Не удалось сохранить избранное:", error);
    return false;
  }
}

function toggleFavoritesPanel() {
  const isOpening = favoritesPanel.classList.contains("hidden");
  favoritesPanel.classList.toggle("hidden", !isOpening);
  favoritesToggle.setAttribute("aria-expanded", String(isOpening));
}

function renderFavorites() {
  favoritesList.replaceChildren();
  favoritesEmpty.classList.toggle("hidden", favorites.length > 0);

  favorites.forEach((place) => {
    const item = document.createElement("div");
    item.className = "favorite-item";

    const selectButton = document.createElement("button");
    selectButton.className = "favorite-city";
    selectButton.type = "button";
    selectButton.textContent = `${place.name}${place.country ? `, ${place.country}` : ""}`;
    selectButton.addEventListener("click", () => loadFavorite(place));

    const removeButton = document.createElement("button");
    removeButton.className = "favorite-remove";
    removeButton.type = "button";
    removeButton.textContent = "×";
    removeButton.setAttribute("aria-label", `Удалить ${place.name} из избранного`);
    removeButton.addEventListener("click", () => removeFavorite(place));

    item.append(selectButton, removeButton);
    favoritesList.appendChild(item);
  });
}

function readWorldClocks() {
  try {
    const saved = JSON.parse(localStorage.getItem(WORLD_CLOCKS_KEY) || "[]");
    if (!Array.isArray(saved)) return [];
    return saved.filter(
      (city) =>
        city &&
        typeof city.name === "string" &&
        typeof city.timezone === "string" &&
        isValidTimezone(city.timezone)
    );
  } catch (error) {
    console.error("Не удалось прочитать список мировых часов:", error);
    return [];
  }
}

function isValidTimezone(timezone) {
  try {
    new Intl.DateTimeFormat("ru-RU", { timeZone: timezone });
    return true;
  } catch {
    return false;
  }
}

async function addWorldClock(event) {
  event.preventDefault();
  const cityName = worldClockCityInput.value.trim();
  if (!cityName) {
    showWorldClockError("Введите название города.");
    return;
  }

  worldClockAddButton.disabled = true;
  worldClockAddButton.textContent = "Ищем…";
  hideWorldClockError();

  try {
    const place = await findCity(cityName);
    if (!place.timezone || !isValidTimezone(place.timezone)) {
      throw new Error("Для этого города не удалось определить часовой пояс.");
    }

    const city = {
      name: place.name,
      country: place.country || "",
      timezone: place.timezone,
    };
    if (worldClocks.some((saved) => getWorldClockKey(saved) === getWorldClockKey(city))) {
      throw new Error("Этот город уже есть в мировых часах.");
    }

    worldClocks.push(city);
    if (saveWorldClocks()) {
      worldClockCityInput.value = "";
      renderWorldClocks();
    }
  } catch (error) {
    showWorldClockError(error.message || "Не удалось добавить город.");
  } finally {
    worldClockAddButton.disabled = false;
    worldClockAddButton.textContent = "Добавить город";
  }
}

function getWorldClockKey(city) {
  return `${city.name}|${city.country || ""}|${city.timezone}`.toLocaleLowerCase();
}

function saveWorldClocks() {
  try {
    localStorage.setItem(WORLD_CLOCKS_KEY, JSON.stringify(worldClocks));
    return true;
  } catch (error) {
    worldClocks.pop();
    showWorldClockError("Не удалось сохранить города в этом браузере.");
    console.error("Не удалось сохранить мировые часы:", error);
    return false;
  }
}

function removeWorldClock(city) {
  const previousClocks = worldClocks;
  worldClocks = worldClocks.filter(
    (saved) => getWorldClockKey(saved) !== getWorldClockKey(city)
  );
  try {
    localStorage.setItem(WORLD_CLOCKS_KEY, JSON.stringify(worldClocks));
    renderWorldClocks();
  } catch (error) {
    worldClocks = previousClocks;
    showWorldClockError("Не удалось обновить список мировых часов.");
    console.error("Не удалось обновить список мировых часов:", error);
  }
}

function renderWorldClocks() {
  worldClockList.replaceChildren();
  worldClockDisplays.splice(0, worldClockDisplays.length);
  worldClockEmpty.classList.toggle("hidden", worldClocks.length > 0);

  worldClocks.forEach((city) => {
    const card = document.createElement("article");
    card.className = "world-clock-card";

    const name = document.createElement("h3");
    name.className = "world-clock-city";
    name.textContent = `${city.name}${city.country ? `, ${city.country}` : ""}`;

    const zone = document.createElement("p");
    zone.className = "world-clock-zone";
    zone.textContent = city.timezone;

    const time = document.createElement("time");
    time.className = "world-clock-time";

    const date = document.createElement("p");
    date.className = "world-clock-date";

    const removeButton = document.createElement("button");
    removeButton.className = "world-clock-remove";
    removeButton.type = "button";
    removeButton.textContent = "×";
    removeButton.setAttribute("aria-label", `Удалить ${city.name} из мировых часов`);
    removeButton.addEventListener("click", () => removeWorldClock(city));

    card.append(name, zone, time, date, removeButton);
    worldClockList.appendChild(card);
    worldClockDisplays.push({
      city,
      time,
      date,
      timeFormatter: new Intl.DateTimeFormat("ru-RU", {
        timeZone: city.timezone,
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23",
      }),
      dateFormatter: new Intl.DateTimeFormat("ru-RU", {
        timeZone: city.timezone,
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }),
    });
  });

  updateWorldClockTimes();
}

function updateWorldClockTimes() {
  const now = new Date();
  worldClockDisplays.forEach(({ time, date, timeFormatter, dateFormatter }) => {
    time.dateTime = now.toISOString();
    time.textContent = timeFormatter.format(now);
    date.textContent = dateFormatter.format(now);
  });
}

function showWorldClockError(message) {
  worldClockError.textContent = message;
  worldClockError.classList.remove("hidden");
}

function hideWorldClockError() {
  worldClockError.textContent = "";
  worldClockError.classList.add("hidden");
}

function isFavorite(place) {
  return favorites.some(
    (favorite) =>
      favorite.latitude === place.latitude &&
      favorite.longitude === place.longitude
  );
}

function updateFavoriteButton() {
  const saved = currentPlace && isFavorite(currentPlace);
  favoriteBtn.textContent = saved ? "★ В избранном" : "☆ Добавить в избранное";
  favoriteBtn.classList.toggle("is-favorite", Boolean(saved));
  favoriteBtn.disabled = !currentPlace;
}

function toggleCurrentFavorite() {
  if (!currentPlace) return;
  if (isFavorite(currentPlace)) {
    removeFavorite(currentPlace);
    return;
  }

  favorites.push({
    name: currentPlace.name,
    country: currentPlace.country || "",
    latitude: currentPlace.latitude,
    longitude: currentPlace.longitude,
    timezone: currentPlace.timezone || "",
  });
  if (saveFavorites()) updateFavoriteButton();
}

function removeFavorite(place) {
  favorites = favorites.filter(
    (favorite) =>
      favorite.latitude !== place.latitude ||
      favorite.longitude !== place.longitude
  );
  if (saveFavorites()) updateFavoriteButton();
}

function readTheme() {
  try {
    return localStorage.getItem(THEME_KEY) || "graphite";
  } catch (error) {
    console.error("Не удалось прочитать тему оформления:", error);
    return "graphite";
  }
}

function applyTheme(themeId) {
  const theme = THEMES.find((item) => item.id === themeId) || THEMES[0];
  document.body.dataset.theme = theme.id;
  themeToggle.textContent = `Фон: ${theme.label}`;
  try {
    localStorage.setItem(THEME_KEY, theme.id);
  } catch (error) {
    console.error("Не удалось сохранить тему оформления:", error);
  }
}

function cycleTheme() {
  const currentIndex = THEMES.findIndex(
    (theme) => theme.id === document.body.dataset.theme
  );
  const nextTheme = THEMES[(currentIndex + 1) % THEMES.length];
  applyTheme(nextTheme.id);
}

async function loadByCity(city) {
  try {
    toggleLoading(true);
    hideError();

    const place = await findCity(city);
    await loadPlace(place);
  } catch (error) {
    showError(error.message || "Не удалось загрузить прогноз. Попробуйте ещё раз.");
  } finally {
    toggleLoading(false);
  }
}

async function findCity(city) {
  const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
  url.search = new URLSearchParams({
    name: city,
    count: "1",
    language: "ru",
    format: "json",
  });

  const response = await fetch(url);
  if (!response.ok) throw new Error("Не удалось найти этот город.");

  const data = await response.json();
  const place = data.results?.[0];
  if (!place) throw new Error("Город не найден. Проверьте название и попробуйте снова.");
  return place;
}

async function loadFavorite(place) {
  try {
    toggleLoading(true);
    hideError();
    await loadPlace(place);
    favoritesPanel.classList.add("hidden");
    favoritesToggle.setAttribute("aria-expanded", "false");
  } catch (error) {
    showError(error.message || "Не удалось загрузить прогноз для избранного города.");
  } finally {
    toggleLoading(false);
  }
}

async function loadPlace(place) {
  const weather = await loadWeather(place.latitude, place.longitude);
  currentPlace = place;
  renderCurrent(place, weather.current, weather.timezone);
  renderForecast(weather.daily);
  updateFavoriteButton();
  loadPlacePhoto(place);
}

async function loadWeather(latitude, longitude) {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.search = new URLSearchParams({
    latitude,
    longitude,
    current: "temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code",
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

  console.info("Weather API connected successfully.");
  return data;
}

function getWeatherInfo(code) {
  return WEATHER[code] || { text: "Нет данных", emoji: "❔" };
}

function renderCurrent(place, current, timezone) {
  const country = place.country ? `, ${place.country}` : "";
  const weather = getWeatherInfo(current.weather_code);

  elCity.textContent = `${place.name}${country}`;
  elTemp.textContent =
    current.temperature_2m == null ? "—" : Math.round(current.temperature_2m);
  elText.textContent = weather.text;
  elEmoji.textContent = weather.emoji;
  elWind.textContent = current.wind_speed_10m ?? "—";
  elHum.textContent = current.relative_humidity_2m ?? "—";
  elTZ.textContent = timezone || place.timezone || "—";
  elUpd.textContent = new Date().toLocaleTimeString("ru-RU", {
    hour: "2-digit",
    minute: "2-digit",
  });
  result.classList.remove("hidden");
}

function renderForecast(daily) {
  elForecast.replaceChildren();
  const daysCount = Math.min(daily.time.length, 7);

  for (let index = 0; index < daysCount; index += 1) {
    const weather = getWeatherInfo(daily.weather_code?.[index]);
    const card = document.createElement("article");
    card.className = "card-day";

    const date = document.createElement("div");
    date.className = "date";
    date.textContent = formatDay(daily.time[index], index);

    const emoji = document.createElement("div");
    emoji.className = "emoji";
    emoji.setAttribute("aria-hidden", "true");
    emoji.textContent = weather.emoji;

    const description = document.createElement("div");
    description.className = "text";
    description.textContent = weather.text;

    const temperatures = document.createElement("div");
    temperatures.className = "temps";
    const minimumValue = daily.temperature_2m_min?.[index];
    const maximumValue = daily.temperature_2m_max?.[index];
    const maximum = document.createTextNode(`${formatTemperature(maximumValue)}° `);
    const minimum = document.createElement("span");
    minimum.textContent = `${formatTemperature(minimumValue)}°`;
    temperatures.append(maximum, minimum);

    const outfitTip = document.createElement("div");
    outfitTip.className = "outfit-tip";
    const outfitLabel = document.createElement("span");
    outfitLabel.className = "outfit-label";
    outfitLabel.textContent = "ЧТО НАДЕТЬ";
    const outfitText = document.createElement("p");
    outfitText.textContent = getClothingAdvice(
      minimumValue,
      maximumValue,
      daily.weather_code?.[index]
    );
    outfitTip.append(outfitLabel, outfitText);

    card.append(date, emoji, description, temperatures, outfitTip);
    elForecast.appendChild(card);
  }
}

function getClothingAdvice(minimum, maximum, weatherCode) {
  if (minimum == null || maximum == null) {
    return "Нет данных о температуре для рекомендации.";
  }

  let advice;
  if (maximum <= 0) {
    advice = "Тёплая куртка, шапка и перчатки.";
  } else if (minimum <= 0) {
    advice = "Надень куртку и закрытую обувь: утром и вечером холоднее.";
  } else if (maximum <= 10) {
    advice = "Подойдут демисезонная куртка и свитер.";
  } else if (maximum <= 17) {
    advice = "Возьми лёгкую куртку или тёплый свитер.";
  } else if (maximum <= 25) {
    advice = "Надень лёгкую одежду; захвати тонкий слой на вечер.";
  } else {
    advice = "Выбирай лёгкую одежду из дышащей ткани.";
  }

  const snowCodes = [71, 73, 75, 77, 85, 86];
  const rainCodes = [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82];
  const stormCodes = [95, 96, 99];

  if (snowCodes.includes(weatherCode)) {
    advice += " Выбери обувь с нескользящей подошвой.";
  } else if (stormCodes.includes(weatherCode)) {
    advice += " При грозе лучше переждать непогоду в помещении.";
  } else if (rainCodes.includes(weatherCode)) {
    advice += " Возьми зонт или непромокаемую куртку.";
  }

  return advice;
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

function formatTemperature(value) {
  return value == null ? "—" : Math.round(value);
}

async function loadPlacePhoto(place) {
  const requestId = ++photoRequestId;
  placePhoto.classList.remove("hidden", "has-image");
  placePhotoImage.hidden = true;
  placePhotoImage.removeAttribute("src");
  photoDescription.textContent = "";
  photoCredit.classList.add("hidden");
  photoCredit.removeAttribute("href");
  photoCredit.textContent = "Статья-источник";
  photoPlaceholder.classList.remove("hidden");
  photoPlaceholder.textContent = "Ищем фото из статьи о городе…";

  try {
    const photo = await searchWikipediaPhoto(place);
    if (!photo?.imageUrl) {
      throw new Error("Для этого города и страны не найдено качественное фото.");
    }
    if (requestId !== photoRequestId) return;

    const subject = photo.isCountry ? place.country : place.name;
    placePhotoImage.alt = `Фото из статьи «${photo.title}» о ${photo.isCountry ? "стране" : "городе"} ${subject}`;
    photoDescription.textContent = photo.isCountry
      ? `Достопримечательность страны ${place.country} · статья «${photo.title}»`
      : `${place.name}${place.country ? `, ${place.country}` : ""} · статья «${photo.title}»`;
    photoCredit.href = photo.pageUrl;
    photoCredit.classList.remove("hidden");

    placePhotoImage.onload = () => {
      if (requestId !== photoRequestId) return;
      placePhoto.classList.add("has-image");
      placePhotoImage.hidden = false;
      photoPlaceholder.classList.add("hidden");
    };
    placePhotoImage.onerror = () => {
      if (requestId !== photoRequestId) return;
      photoPlaceholder.textContent = "Фото для этого города недоступно.";
      placePhotoImage.hidden = true;
      photoCredit.classList.add("hidden");
    };
    placePhotoImage.src = photo.imageUrl;
  } catch (error) {
    if (requestId !== photoRequestId) return;
    photoPlaceholder.textContent =
      "Не найдено качественное фото, подтверждённое статьёй об этом городе или стране.";
    console.warn("Не удалось загрузить фото города:", error.message);
  }
}

async function searchWikipediaPhoto(place) {
  const cityPhoto = await getWikipediaArticlePhoto(place.name);
  if (cityPhoto) return { ...cityPhoto, isCountry: false };
  if (!place.country) return null;

  const countryPhoto = await getWikipediaArticlePhoto(place.country);
  return countryPhoto ? { ...countryPhoto, isCountry: true } : null;
}

async function getWikipediaArticlePhoto(title) {
  const url = `https://ru.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`;
  const response = await fetch(url);
  if (!response.ok) return null;

  const article = await response.json();
  const image = article.originalimage;
  if (!image?.source || image.width < 1200 || isGenericImage(image.source)) return null;
  return {
    title: article.title,
    imageUrl: image.source,
    pageUrl: article.content_urls?.desktop?.page || url,
  };
}

function isGenericImage(source) {
  return /(?:flag|map|coat[ _-]?of[ _-]?arms|locator|blank)[^/]*\.(?:svg|png|jpe?g)/i.test(
    decodeURIComponent(source)
  );
}

function getPhotoSearchTerms(place) {
  const name = place.name.toLocaleLowerCase("ru-RU");
  const terms = [
    `${place.name} ${place.country || ""} landmark`,
    `${place.name} ${place.country_code || ""}`,
    place.name,
  ];
  if (name.includes("paris") || name.includes("париж")) {
    terms.unshift("Eiffel Tower Paris France");
  }
  return [...new Set(terms.map((term) => term.trim()).filter(Boolean))];
}

function toggleLoading(isLoading) {
  loader.classList.toggle("hidden", !isLoading);
  btn.disabled = isLoading;
  btn.setAttribute("aria-busy", String(isLoading));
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
renderWorldClocks();
setInterval(updateWorldClockTimes, 1000);
applyTheme(readTheme());
loadByCity("Бишкек");
