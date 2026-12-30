# TripWise – Smart Travel Planner

TripWise is a browser-based travel planning application. It brings destination discovery, weather information, currency conversion, itinerary planning, and basic budget tracking into one simple interface.

The project is built with **HTML, CSS, and vanilla JavaScript**. It does not require a frontend framework, package manager, or build step.

---

## 1. Project objectives

TripWise is designed to help a traveller:

- Search for a destination and view basic location information.
- Check current weather and a seven-day forecast.
- See the destination's local time and timezone.
- Convert between supported currencies.
- Create, edit, delete, filter, and organise itinerary activities.
- Track estimated activity spending against a trip budget.
- Save trips in the browser and reopen them later.
- Compare the weather and location details of two destinations.
- Keep useful preferences, such as theme and favourite destinations, in browser storage.

---

## 2. Technologies used

| Technology / service | Purpose |
|---|---|
| HTML5 | Page structure, forms, sections, and accessible controls |
| CSS3 | Layout, responsive styling, cards, and dark theme |
| Vanilla JavaScript | Application logic, DOM updates, validation, and event handling |
| LocalStorage | Saving trips, activities, favourites, budget, theme, and selected destination in the browser |
| Open-Meteo Geocoding API | Finding a destination and its coordinates |
| Open-Meteo Forecast API | Current weather and daily forecast |
| Frankfurter API | Currency exchange rates |

No API key is required for the public API endpoints used in this version.

---

## 3. Project structure

```text
tripwise/
├── index.html   # Application layout and forms
├── style.css    # Visual design and responsive styles
├── script.js    # Application behaviour and API integration
└── README.md    # Project documentation
```

### What each file does

**`index.html`**
- Defines the navigation and dashboard.
- Contains destination search, weather, forecast, currency, and budget sections.
- Contains itinerary, saved-trip, and comparison views.
- Defines the activity form dialog.

**`style.css`**
- Defines colours, typography, cards, buttons, and layouts.
- Includes responsive rules for smaller screens.
- Includes dark-theme styles and print-specific styles.

**`script.js`**
- Manages application state.
- Calls the external APIs.
- Validates and saves activities.
- Renders itinerary and budget information.
- Saves and loads browser data.
- Handles user interactions using event listeners and delegated click handling.

---

## 4. Features

### 4.1 Destination search
- Search for a city by name.
- View matching results with region and country.
- Select a result to make it the active destination.
- Uses the Open-Meteo Geocoding API.

### 4.2 Weather and destination information
- Displays current temperature, apparent temperature, humidity, wind speed, and precipitation.
- Displays a seven-day forecast with high and low temperatures and precipitation probability.
- Shows the destination's timezone and local time.
- Provides a retry action if weather data cannot be loaded.

Weather data is supplied by Open-Meteo. It is an online service, so an internet connection is required.

### 4.3 Currency converter
- Enter an amount and choose the source and target currencies.
- Requests the latest available reference rate from Frankfurter.
- Displays the converted amount, exchange rate, and rate date.
- Handles invalid amounts and unavailable rates.

The converter supports currencies available through the Frankfurter API. Exchange rates are reference rates and may differ from the rates charged by banks or payment providers.

### 4.4 Itinerary management
- Add activities with a title, date, category, start time, end time, location, estimated cost, and notes.
- Edit or delete an activity.
- Filter activities by date or category.
- Sort activities by date and start time.
- Validate required fields, non-negative costs, and time order.
- Detect overlapping activities on the same date and ask whether the user wants to save anyway.

### 4.5 Budget tracking
- Set a total trip budget.
- Calculate total estimated activity spending.
- Show the remaining budget and a progress bar.
- Show spending totals by activity category.
- Calculate an average spend per date that has at least one itinerary activity.

The daily average is calculated using the number of distinct dates represented in the itinerary. It is not a calendar-day average across the full trip date range.

### 4.6 Saved trips
- Save the current destination, budget, and activities as a named trip.
- Provide start and end dates when saving.
- Open a saved trip.
- Rename, duplicate, or delete a saved trip.

**Current limitation:** the current interface saves the active destination as a one-item destination list. It does not yet provide a complete workflow for adding and managing multiple destinations inside one trip.

### 4.7 Destination comparison
- Enter two city names.
- Fetch location and weather information for both.
- Compare current temperature, weather conditions, today's rain probability, timezone, local time, coordinates, and seven-day average high/low temperatures.

### 4.8 Favourites and theme
- The active destination can be added to or removed from favourites.
- Switch between light and dark themes.

**Current limitation:** favourites are stored in LocalStorage, but this version does not yet include a dedicated screen listing all favourite destinations.

### 4.9 Export and print
- Export the current trip's destination, budget, activities, and export timestamp as a JSON file.
- Print the itinerary using the browser print dialog.

---

## 5. APIs and data flow

### Open-Meteo Geocoding API

Used to search for matching destinations and obtain latitude, longitude, country, and timezone-related location information.

Endpoint pattern:

```text
https://geocoding-api.open-meteo.com/v1/search
```

### Open-Meteo Forecast API

Used to request current conditions and daily forecast data for the selected coordinates.

Endpoint pattern:

```text
https://api.open-meteo.com/v1/forecast
```

### Frankfurter API

Used to retrieve exchange rates for the selected currency pair.

Endpoint pattern:

```text
https://api.frankfurter.dev/v1/latest
```

The app uses JavaScript `fetch()` with `async` and `await` to make these requests. It checks response status and displays an error message when a request fails.

---

## 6. LocalStorage data

TripWise stores data in the browser, using these keys:

| LocalStorage key | Stored information |
|---|---|
| `tripwiseActivities` | Current itinerary activities |
| `tripwiseTrips` | Saved trip records |
| `tripwiseFavorites` | Favourite destinations |
| `tripwiseBudget` | Current trip budget |
| `tripwiseTheme` | Light or dark theme |
| `tripwiseDestination` | Currently selected destination |

This means data remains available in the same browser profile after refreshing or reopening the page. LocalStorage is device/browser-specific; it does not synchronise data between devices or users. Clearing browser site data can remove saved information.

---

## 7. Validation, loading, and error handling

The application includes:
- Required-field checks for itinerary activities.
- Checks that the end time is later than the start time.
- Checks that estimated costs and currency amounts are valid.
- A confirmation prompt when an activity overlaps another activity.
- Loading messages while destination, weather, currency, or comparison data is requested.
- Error messages when API requests fail.
- Retry controls for destination search, weather, currency conversion, and destination comparison.
- Empty-state messages when there are no search results or itinerary activities.
- Defensive LocalStorage parsing so invalid stored JSON does not immediately crash the application.

---

## 8. How to run the project

### Option A: Open directly
1. Download and extract the project folder.
2. Open the `tripwise` folder.
3. Double-click `index.html`, or open it in a modern browser such as Chrome, Firefox, Safari, or Edge.
4. Make sure the device has an internet connection to use the external APIs.

### Option B: Use Visual Studio Code
1. Open the `tripwise` folder in Visual Studio Code.
2. Open `index.html`.
3. Run it using the Live Server extension, if installed.
4. Open the local address shown by Live Server in your browser.

There is no `npm install` or compilation step.

---

## 9. Suggested test checklist

- [ ] Search for a valid city and select a result.
- [ ] Search for a misspelled or unknown city and check the empty state.
- [ ] Turn off the internet briefly and check the search/weather error and retry messages.
- [ ] Load the current weather and seven-day forecast.
- [ ] Convert between two different currencies.
- [ ] Try an invalid or zero currency amount.
- [ ] Add an itinerary activity with valid information.
- [ ] Try saving an activity with an end time earlier than its start time.
- [ ] Add two activities that overlap and check the confirmation.
- [ ] Edit and delete an activity.
- [ ] Filter activities by date and category, then clear the filters.
- [ ] Set a budget and add activities with different categories and costs.
- [ ] Save a trip, refresh the page, and check that it remains saved.
- [ ] Open, rename, duplicate, and delete a saved trip.
- [ ] Compare two valid destinations.
- [ ] Add and remove a destination from favourites.
- [ ] Switch themes and refresh the page.
- [ ] Export trip data and open the downloaded JSON file.
- [ ] Print the itinerary or use the browser's print preview.

---

## 10. Current scope and known limitations

This version is a functional starter implementation, but it does not claim to implement every possible extension in a full travel-planner specification.

Not currently included:
- A complete multi-destination trip editor.
- A dedicated favourites management screen.
- Map integration or route planning.
- Drag-and-drop itinerary reordering.
- Advanced budget charts or daily budget breakdowns across a manually selected trip date range.
- Cloud accounts, sign-in, or cross-device synchronisation.

These can be added in later iterations if they are required by the final project acceptance criteria.

---

## 11. Privacy and attribution

TripWise stores the trip information described above in the browser's LocalStorage. Destination search, weather, and currency requests are sent to the external API services listed in this README. Do not enter confidential or sensitive information into activity notes.

Weather and currency data depend on the availability and terms of the respective external services. Refer to the Open-Meteo and Frankfurter websites for their current documentation and attribution requirements.

- Open-Meteo: https://open-meteo.com/
- Frankfurter: https://www.frankfurter.dev/

---

## 12. Project summary

TripWise demonstrates how a small front-end application can combine external APIs, asynchronous JavaScript, form validation, dynamic page rendering, browser storage, and responsive design to support a practical travel-planning workflow.
