// TripWise - beginner-friendly JavaScript
const $ = (id) => document.getElementById(id);

const state = {
  destination: null,
  weather: null,
  activities: [],
  trips: [],
  favorites: [],
  budget: 0,
  theme: "light",
  searchResults: []
};

// Read saved information safely. A broken LocalStorage value will not crash the app.
function readStorage(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch (error) {
    console.warn("Could not read saved data:", key, error);
    return fallback;
  }
}

function saveData() {
  try {
    localStorage.setItem("tripwiseActivities", JSON.stringify(state.activities));
    localStorage.setItem("tripwiseTrips", JSON.stringify(state.trips));
    localStorage.setItem("tripwiseFavorites", JSON.stringify(state.favorites));
    localStorage.setItem("tripwiseBudget", JSON.stringify(state.budget));
    localStorage.setItem("tripwiseTheme", JSON.stringify(state.theme));
    localStorage.setItem("tripwiseDestination", JSON.stringify(state.destination));
  } catch (error) {
    showMessage("Your browser could not save the latest changes.");
    console.error(error);
  }
}

function loadSavedData() {
  state.activities = readStorage("tripwiseActivities", []);
  state.trips = readStorage("tripwiseTrips", []);
  state.favorites = readStorage("tripwiseFavorites", []);
  state.budget = Number(readStorage("tripwiseBudget", 0)) || 0;
  state.theme = readStorage("tripwiseTheme", "light");
  state.destination = readStorage("tripwiseDestination", null);
  if (!Array.isArray(state.activities)) state.activities = [];
  if (!Array.isArray(state.trips)) state.trips = [];
  if (!Array.isArray(state.favorites)) state.favorites = [];
}

function showMessage(message) {
  $("message").textContent = message;
  $("message").classList.remove("hidden");
  clearTimeout(showMessage.timer);
  showMessage.timer = setTimeout(() => $("message").classList.add("hidden"), 4000);
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function weatherLabel(code) {
  if (code === 0) return ["Clear sky", "☀️"];
  if ([1, 2, 3].includes(code)) return ["Partly cloudy", "⛅"];
  if ([45, 48].includes(code)) return ["Foggy", "🌫️"];
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return ["Rainy", "🌧️"];
  if ([71, 73, 75, 77, 85, 86].includes(code)) return ["Snow", "❄️"];
  if ([95, 96, 99].includes(code)) return ["Thunderstorm", "⛈️"];
  return ["Mixed conditions", "🌤️"];
}

async function searchDestination() {
  const query = $("citySearch").value.trim();
  if (query.length < 2) return showMessage("Enter at least two characters to search.");
  $("searchBtn").disabled = true;
  $("searchBtn").textContent = "Searching...";
  $("searchResults").classList.remove("hidden");
  $("searchResults").innerHTML = '<div class="search-result loading">Searching destinations...</div>';

  try {
    const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=8&language=en&format=json`);
    if (!response.ok) throw new Error("Destination search failed.");
    const data = await response.json();
    state.searchResults = data.results || [];
    if (!state.searchResults.length) {
      $("searchResults").innerHTML = '<div class="search-result">No destinations found. Try another city.</div>';
      return;
    }
    $("searchResults").innerHTML = state.searchResults.map((place, index) => `
      <div class="search-result">
        <div><strong>${escapeHTML(place.name)}</strong><p>${escapeHTML([place.admin1, place.country].filter(Boolean).join(", "))}</p></div>
        <button class="small-btn" data-place="${index}" type="button">Select</button>
      </div>`).join("");
  } catch (error) {
    $("searchResults").innerHTML = `<div class="search-result"><span class="error">${escapeHTML(error.message)} Please retry.</span><button type="button" data-retry-search>Retry</button></div>`;
  } finally {
    $("searchBtn").disabled = false;
    $("searchBtn").textContent = "Search";
  }
}

function renderDestination() {
  const place = state.destination;
  if (!place) return;
  $("destinationTitle").textContent = `${place.name}, ${place.country || ""}`;
  $("destinationDetails").innerHTML = `
    <div class="detail"><span>Country</span><strong>${escapeHTML(place.country || "—")}</strong></div>
    <div class="detail"><span>Region</span><strong>${escapeHTML(place.admin1 || "—")}</strong></div>
    <div class="detail"><span>Latitude</span><strong>${Number(place.latitude).toFixed(3)}</strong></div>
    <div class="detail"><span>Longitude</span><strong>${Number(place.longitude).toFixed(3)}</strong></div>
    <div class="detail"><span>Timezone</span><strong>${escapeHTML(place.timezone || "—")}</strong></div>
    <div class="detail"><span>Population</span><strong>${place.population ? Number(place.population).toLocaleString() : "Not available"}</strong></div>`;
  $("refreshBtn").disabled = false;
  $("favoriteBtn").disabled = false;
  updateFavoriteButton();
}

async function selectDestination(place) {
  state.destination = place;
  saveData();
  $("searchResults").classList.add("hidden");
  renderDestination();
  showView("dashboard");
  await loadWeather();
}

async function loadWeather() {
  if (!state.destination) return;
  const place = state.destination;
  $("currentWeather").innerHTML = '<p class="loading">Loading weather information...</p>';
  $("forecast").innerHTML = '<p class="loading">Loading seven-day forecast...</p>';
  $("refreshBtn").disabled = true;

  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset&timezone=auto&forecast_days=7`;
    const response = await fetch(url);
    if (!response.ok) throw new Error("Weather information could not be loaded.");
    const data = await response.json();
    if (!data.current || !data.daily) throw new Error("The weather service returned incomplete data.");
    state.weather = data;
    const current = data.current;
    const [label, icon] = weatherLabel(current.weather_code);
    const local = new Date().toLocaleString("en-IN", { timeZone: data.timezone, dateStyle: "medium", timeStyle: "short" });
    $("destinationSub").textContent = `${place.admin1 || place.country || ""} · ${data.timezone} · Local time: ${local}`;
    $("currentWeather").innerHTML = `
      <div class="weather-big">${Math.round(current.temperature_2m)}°C</div>
      <div><div class="weather-icon">${icon}</div><strong>${label}</strong><p class="muted">Feels like ${Math.round(current.apparent_temperature)}°C</p></div>
      <div class="muted">💧 ${current.relative_humidity_2m}% humidity<br>💨 ${current.wind_speed_10m} km/h wind<br>🌧 ${current.precipitation} mm precipitation</div>`;
    $("weatherDate").textContent = "Updated just now";
    $("forecast").innerHTML = data.daily.time.map((day, index) => {
      const [condition, symbol] = weatherLabel(data.daily.weather_code[index]);
      const date = new Date(`${day}T12:00:00`).toLocaleDateString("en", { weekday: "short", day: "numeric" });
      return `<div class="forecast-day"><strong>${date}</strong><div class="symbol">${symbol}</div><div>${Math.round(data.daily.temperature_2m_max[index])}° / ${Math.round(data.daily.temperature_2m_min[index])}°</div><p class="muted">${condition}</p><small>Rain ${data.daily.precipitation_probability_max[index] ?? 0}%</small></div>`;
    }).join("");
  } catch (error) {
    $("currentWeather").innerHTML = `<div class="error">${escapeHTML(error.message)}<br><button type="button" data-retry-weather>Retry weather</button></div>`;
    $("forecast").innerHTML = '<p class="error">Forecast unavailable. Use Retry weather above.</p>';
  } finally {
    $("refreshBtn").disabled = false;
  }
}

async function convertCurrency(event) {
  event.preventDefault();
  const amount = Number($("amount").value);
  const from = $("fromCurrency").value;
  const to = $("toCurrency").value;
  if (!Number.isFinite(amount) || amount <= 0) return showMessage("Enter an amount greater than zero.");
  if (from === to) {
    $("currencyResult").textContent = `${amount.toLocaleString()} ${from} = ${amount.toLocaleString()} ${to}`;
    return;
  }

  $("convertBtn").disabled = true;
  $("convertBtn").textContent = "Converting...";
  $("currencyResult").textContent = "Calculating exchange rate...";
  try {
    const response = await fetch(`https://api.frankfurter.dev/v1/latest?base=${from}&symbols=${to}`);
    if (!response.ok) throw new Error("Currency conversion failed.");
    const data = await response.json();
    const rate = data.rates?.[to];
    if (!rate) throw new Error("Exchange rate is not available for this currency pair.");
    $("currencyResult").innerHTML = `${amount.toLocaleString()} ${from} = <strong>${(amount * rate).toLocaleString(undefined, { maximumFractionDigits: 2 })} ${to}</strong><br><small>Rate: 1 ${from} = ${rate} ${to} · Date: ${data.date}</small>`;
  } catch (error) {
    $("currencyResult").innerHTML = `<span class="error">${escapeHTML(error.message)}</span> <button type="button" data-retry-currency>Retry</button>`;
  } finally {
    $("convertBtn").disabled = false;
    $("convertBtn").textContent = "Convert";
  }
}

function openActivity(activity = null) {
  $("activityForm").reset();
  $("formError").textContent = "";
  $("activityId").value = activity?.id || "";
  $("dialogTitle").textContent = activity ? "Edit activity" : "Add activity";
  $("activityTitle").value = activity?.title || "";
  $("activityDate").value = activity?.date || new Date().toISOString().slice(0, 10);
  $("activityCategory").value = activity?.category || "Sightseeing";
  $("startTime").value = activity?.start || "09:00";
  $("endTime").value = activity?.end || "10:00";
  $("activityLocation").value = activity?.location || "";
  $("activityCost").value = activity?.cost ?? 0;
  $("activityNotes").value = activity?.notes || "";
  $("activityDialog").showModal();
}

function saveActivity(event) {
  event.preventDefault();
  const activity = {
    id: $("activityId").value || String(Date.now()),
    title: $("activityTitle").value.trim(),
    date: $("activityDate").value,
    category: $("activityCategory").value,
    start: $("startTime").value,
    end: $("endTime").value,
    location: $("activityLocation").value.trim(),
    cost: Number($("activityCost").value || 0),
    notes: $("activityNotes").value.trim()
  };

  if (!activity.title || !activity.date || !activity.start || !activity.end || !activity.location) {
    $("formError").textContent = "Title, date, start time, end time and location are required.";
    return;
  }
  if (activity.end <= activity.start) {
    $("formError").textContent = "End time must be after start time.";
    return;
  }
  if (!Number.isFinite(activity.cost) || activity.cost < 0) {
    $("formError").textContent = "Estimated cost must be a valid number and cannot be negative.";
    return;
  }

  const conflict = state.activities.find(item =>
    item.id !== activity.id && item.date === activity.date &&
    activity.start < item.end && activity.end > item.start
  );
  if (conflict && !confirm(`This activity overlaps with "${conflict.title}". Save it anyway?`)) return;

  const index = state.activities.findIndex(item => item.id === activity.id);
  if (index >= 0) state.activities[index] = activity;
  else state.activities.push(activity);

  saveData();
  renderActivities();
  $("activityDialog").close();
  showMessage("Activity saved.");
}

function renderActivityCard(activity) {
  return `<div class="activity">
    <div><h3>${escapeHTML(activity.title)}</h3><p>📅 ${escapeHTML(activity.date)} · ${escapeHTML(activity.start)}–${escapeHTML(activity.end)} · ${escapeHTML(activity.category)}</p><p>📍 ${escapeHTML(activity.location)} · ₹${Number(activity.cost || 0).toLocaleString()}</p>${activity.notes ? `<p>${escapeHTML(activity.notes)}</p>` : ""}</div>
    <div class="activity-actions"><button class="small-btn secondary" data-edit="${escapeHTML(activity.id)}" type="button">Edit</button><button class="small-btn" data-delete="${escapeHTML(activity.id)}" type="button">Delete</button></div>
  </div>`;
}

function renderActivities() {
  const sorted = [...state.activities].sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start));
  $("activityList").innerHTML = sorted.length ? sorted.map(renderActivityCard).join("") : '<p class="muted">No activities yet. Add your first activity.</p>';

  const date = $("dateFilter").value;
  const category = $("categoryFilter").value;
  const filtered = sorted.filter(item => (!date || item.date === date) && (!category || item.category === category));
  $("allActivities").innerHTML = filtered.length ? filtered.map(renderActivityCard).join("") : '<p class="muted">No activities match these filters. Try clearing the filters or add an activity.</p>';

  const spent = state.activities.reduce((sum, item) => sum + Number(item.cost || 0), 0);
  $("spentAmount").textContent = `₹${spent.toLocaleString()}`;
  $("remainingAmount").textContent = `₹${(state.budget - spent).toLocaleString()}`;
  $("budgetProgress").style.width = `${state.budget > 0 ? Math.min(100, spent / state.budget * 100) : 0}%`;

  const categories = {};
  state.activities.forEach(item => {
    categories[item.category] = (categories[item.category] || 0) + Number(item.cost || 0);
  });
  const days = new Set(state.activities.map(item => item.date)).size;
  const dailyAverage = days ? spent / days : 0;
  $("budgetAnalytics").innerHTML = `<div class="analytics-row"><span>Daily average (active itinerary days)</span><strong>₹${dailyAverage.toFixed(2)}</strong></div>` +
    (Object.keys(categories).length ? Object.entries(categories).map(([name, cost]) => `<div class="analytics-row"><span>${escapeHTML(name)}</span><strong>₹${cost.toLocaleString()}</strong></div>`).join("") : '<p class="muted">Category spending will appear after you add activities.</p>');
}

function saveTrip() {
  const defaultName = state.destination ? `${state.destination.name} Trip` : "My Trip";
  const name = prompt("Give this trip a name:", defaultName);
  if (!name || !name.trim()) return;
  const startDate = prompt("Trip start date (YYYY-MM-DD):", state.activities[0]?.date || new Date().toISOString().slice(0, 10));
  if (!startDate) return;
  const endDate = prompt("Trip end date (YYYY-MM-DD):", state.activities[state.activities.length - 1]?.date || startDate);
  if (!endDate) return;
  if (endDate < startDate) return showMessage("End date cannot be before start date.");

  const destinations = state.destination ? [state.destination] : [];
  state.trips.push({
    id: String(Date.now()), name: name.trim(), startDate, endDate,
    budget: state.budget, activities: JSON.parse(JSON.stringify(state.activities)),
    destinations, notes: "", createdAt: new Date().toISOString()
  });
  saveData();
  renderTrips();
  showMessage("Trip saved.");
}

function renderTrips() {
  $("savedTrips").innerHTML = state.trips.length ? state.trips.map(trip => `
    <div class="trip-card">
      <div><strong>${escapeHTML(trip.name)}</strong><p class="muted">${escapeHTML(trip.startDate || "Date not set")} to ${escapeHTML(trip.endDate || "Date not set")} · ${(trip.activities || []).length} activities · Budget ₹${Number(trip.budget || 0).toLocaleString()}</p>
      <p class="muted">Destinations: ${(trip.destinations || []).map(place => escapeHTML(place.name)).join(", ") || "None added"}</p></div>
      <div class="activity-actions">
        <button class="small-btn secondary" data-open-trip="${escapeHTML(trip.id)}" type="button">Open</button>
        <button class="small-btn secondary" data-rename-trip="${escapeHTML(trip.id)}" type="button">Rename</button>
        <button class="small-btn secondary" data-duplicate-trip="${escapeHTML(trip.id)}" type="button">Duplicate</button>
        <button class="small-btn" data-delete-trip="${escapeHTML(trip.id)}" type="button">Delete</button>
      </div>
    </div>`).join("") : '<p class="muted">You have not saved any trips yet. Save your current plan to see it here.</p>';
}

function openSavedTrip(trip) {
  state.activities = JSON.parse(JSON.stringify(trip.activities || []));
  state.budget = Number(trip.budget || 0);
  state.destination = trip.destinations?.[0] || null;
  $("tripBudget").value = state.budget || "";
  if (state.destination) renderDestination();
  saveData();
  renderActivities();
  showView("dashboard");
  if (state.destination) loadWeather();
  showMessage(`Opened "${trip.name}".`);
}

function exportTrip() {
  const data = {
    destination: state.destination,
    budget: state.budget,
    activities: state.activities,
    exportedAt: new Date().toISOString()
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "tripwise-trip.json";
  link.click();
  URL.revokeObjectURL(url);
  showMessage("Trip data exported.");
}

function showView(view) {
  ["dashboard", "itinerary", "saved", "compare"].forEach(name => {
    $(`${name}View`).classList.toggle("hidden", name !== view);
  });
  document.querySelectorAll(".nav-btn").forEach(button => button.classList.toggle("active", button.dataset.view === view));
  if (view === "saved") renderTrips();
}

function updateFavoriteButton() {
  if (!state.destination) return;
  const exists = state.favorites.some(place => place.id === state.destination.id);
  $("favoriteBtn").textContent = exists ? "★ Favourited" : "☆ Favourite";
}

function toggleFavorite() {
  if (!state.destination) return;
  const index = state.favorites.findIndex(place => place.id === state.destination.id);
  if (index >= 0) state.favorites.splice(index, 1);
  else state.favorites.push(state.destination);
  saveData();
  updateFavoriteButton();
  showMessage(index >= 0 ? "Removed from favourites." : "Added to favourites.");
}

async function getPlaceAndWeather(query) {
  const geoResponse = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=en&format=json`);
  if (!geoResponse.ok) throw new Error(`Could not find ${query}.`);
  const geoData = await geoResponse.json();
  const place = geoData.results?.[0];
  if (!place) throw new Error(`No destination found for ${query}.`);
  const weatherResponse = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=7`);
  if (!weatherResponse.ok) throw new Error(`Weather unavailable for ${query}.`);
  const weather = await weatherResponse.json();
  return { place, weather };
}

async function compareDestinations(event) {
  event.preventDefault();
  const first = $("compareCityA").value.trim();
  const second = $("compareCityB").value.trim();
  if (first.length < 2 || second.length < 2) return showMessage("Enter two city names with at least two characters.");
  $("compareBtn").disabled = true;
  $("comparisonResults").innerHTML = '<p class="loading">Loading both destinations and weather information...</p>';
  try {
    const results = await Promise.all([getPlaceAndWeather(first), getPlaceAndWeather(second)]);
    $("comparisonResults").innerHTML = results.map(({ place, weather }) => {
      const [condition, icon] = weatherLabel(weather.current.weather_code);
      const local = new Date().toLocaleString("en-IN", { timeZone: weather.timezone, dateStyle: "medium", timeStyle: "short" });
      const rain = weather.daily.precipitation_probability_max?.[0] ?? "N/A";
      const averageHigh = weather.daily.temperature_2m_max.reduce((a, b) => a + b, 0) / weather.daily.temperature_2m_max.length;
      const averageLow = weather.daily.temperature_2m_min.reduce((a, b) => a + b, 0) / weather.daily.temperature_2m_min.length;
      return `<div class="compare-card"><h3>${escapeHTML(place.name)}, ${escapeHTML(place.country || "")}</h3>
        <p><strong>${Math.round(weather.current.temperature_2m)}°C</strong> · ${icon} ${condition}</p>
        <p>Rain probability today: ${rain}%</p><p>Timezone: ${escapeHTML(weather.timezone)}</p>
        <p>Local time: ${escapeHTML(local)}</p><p>Coordinates: ${Number(place.latitude).toFixed(2)}, ${Number(place.longitude).toFixed(2)}</p>
        <p>7-day average high / low: ${averageHigh.toFixed(1)}°C / ${averageLow.toFixed(1)}°C</p></div>`;
    }).join("");
  } catch (error) {
    $("comparisonResults").innerHTML = `<p class="error">${escapeHTML(error.message)} Please check the city names and try again.</p><button type="button" data-retry-compare>Retry comparison</button>`;
  } finally {
    $("compareBtn").disabled = false;
  }
}

// One delegated click listener handles buttons created dynamically in result cards.
document.addEventListener("click", event => {
  const target = event.target.closest("button");
  if (!target) return;

  if (target.dataset.place !== undefined) {
    selectDestination(state.searchResults[Number(target.dataset.place)]);
  } else if (target.hasAttribute("data-retry-search")) {
    searchDestination();
  } else if (target.hasAttribute("data-retry-weather")) {
    loadWeather();
  } else if (target.hasAttribute("data-retry-currency")) {
    $("currencyForm").requestSubmit();
  } else if (target.hasAttribute("data-retry-compare")) {
    $("compareForm").requestSubmit();
  } else if (target.dataset.edit) {
    const activity = state.activities.find(item => item.id === target.dataset.edit);
    if (activity) openActivity(activity);
  } else if (target.dataset.delete) {
    state.activities = state.activities.filter(item => item.id !== target.dataset.delete);
    saveData(); renderActivities(); showMessage("Activity deleted.");
  } else if (target.dataset.openTrip) {
    const trip = state.trips.find(item => item.id === target.dataset.openTrip);
    if (trip) openSavedTrip(trip);
  } else if (target.dataset.deleteTrip) {
    state.trips = state.trips.filter(item => item.id !== target.dataset.deleteTrip);
    saveData(); renderTrips(); showMessage("Saved trip deleted.");
  } else if (target.dataset.renameTrip) {
    const trip = state.trips.find(item => item.id === target.dataset.renameTrip);
    const name = prompt("New trip name:", trip?.name || "");
    if (trip && name?.trim()) { trip.name = name.trim(); saveData(); renderTrips(); }
  } else if (target.dataset.duplicateTrip) {
    const trip = state.trips.find(item => item.id === target.dataset.duplicateTrip);
    if (trip) {
      const copy = JSON.parse(JSON.stringify(trip));
      copy.id = String(Date.now()); copy.name += " (Copy)"; copy.createdAt = new Date().toISOString();
      state.trips.push(copy); saveData(); renderTrips(); showMessage("Trip duplicated.");
    }
  }
});

$("searchForm").addEventListener("submit", event => { event.preventDefault(); searchDestination(); });
$("refreshBtn").addEventListener("click", loadWeather);
$("favoriteBtn").addEventListener("click", toggleFavorite);
$("currencyForm").addEventListener("submit", convertCurrency);
$("activityForm").addEventListener("submit", saveActivity);
$("addActivityBtn").addEventListener("click", () => openActivity());
$("addActivityBtn2").addEventListener("click", () => openActivity());
$("closeDialog").addEventListener("click", () => $("activityDialog").close());
$("cancelDialog").addEventListener("click", () => $("activityDialog").close());
$("dateFilter").addEventListener("change", renderActivities);
$("categoryFilter").addEventListener("change", renderActivities);
$("clearFilters").addEventListener("click", () => { $("dateFilter").value = ""; $("categoryFilter").value = ""; renderActivities(); });
$("saveTripBtn").addEventListener("click", saveTrip);
$("tripBudget").addEventListener("input", () => { state.budget = Math.max(0, Number($("tripBudget").value || 0)); saveData(); renderActivities(); });
$("themeBtn").addEventListener("click", () => {
  state.theme = document.body.classList.contains("dark") ? "light" : "dark";
  document.body.classList.toggle("dark", state.theme === "dark");
  saveData();
});
$("compareForm").addEventListener("submit", compareDestinations);
$("exportBtn").addEventListener("click", exportTrip);
$("printBtn").addEventListener("click", () => window.print());
document.querySelectorAll(".nav-btn").forEach(button => button.addEventListener("click", () => showView(button.dataset.view)));

loadSavedData();
document.body.classList.toggle("dark", state.theme === "dark");
$("tripBudget").value = state.budget || "";
renderActivities();
renderTrips();
if (state.destination) {
  renderDestination();
  loadWeather();
}
