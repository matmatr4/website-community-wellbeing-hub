// =====================================================================================
// Events page
// Everything is already written in the HTML, in the page's language.
// This file only hides and shows things and changes a few numbers:
//   - search bar (title contains the typed text, upper/lower case doesn't matter)
//   - filters (checkboxes in the dropdown, popular filters, active filters with an X)
//   - day tiles (number of events per day, arrows, choosing a day, which turns light again when you scroll)
//   - "Load more" (10 events at a time)
//   - opened from "See events" on the Services page: searches for that service and says so
// =====================================================================================


// -------------------------------------------------------------------------------------
// 1. Parts of the page this file uses
// -------------------------------------------------------------------------------------

// ---- Search bar ----
// The whole search form – listened to for Enter / the Search button
const searchForm = document.getElementById("event-search");
// The text field people type in
const searchInput = document.getElementById("event-search-input");
// The X in the field – shown after a search, clears it
const searchClear = document.getElementById("event-search-clear");
// The magnifying glass – hidden while the X shows
const searchIcon = document.querySelector(".event-search__icon");

// ---- Filters ----
// "Filters" button – opens and closes the dropdown
const filtersButton = document.getElementById("filters-toggle");
// The dropdown with all the checkboxes
const filtersPanel = document.getElementById("filters-panel");
// Every checkbox in it – read to know what's ticked
const checkboxes = document.querySelectorAll("#filters-panel input");
// "Clear all filters" – unticks everything
const clearAllButton = document.getElementById("filters-clear");
// The white popular filters – each ticks one checkbox (data-for = the checkbox's id)
const suggestions = document.querySelectorAll("#filter-suggestions li");

// ---- Active filters ----
// The dark buttons with an X.
// They are all in the HTML already, hidden: one for the search and one for each checkbox (data-for = the checkbox's id).

// The dark button for the search
const activeSearch = document.getElementById("active-search");
// The place in it for the searched words
const activeSearchText = document.getElementById("active-search-text");
// One dark button per checkbox
const activeFilters = document.querySelectorAll("#active-filters li[data-for]");

// ---- Day tiles ----
// The row of day tiles that scrolls sideways
const strip = document.getElementById("week-strip");
// One tile per day
const tiles = document.querySelectorAll(".day-tile");
// Keys that scroll the page (pressing one turns the chosen day light again)
const scrollKeys = ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "];
// The left arrow – switched off at the start of the row
const prevButton = document.getElementById("week-prev");
// The right arrow – switched off at the end of the row
const nextButton = document.getElementById("week-next");

// ---- Events and the text around them ----
// One section per day
const days = document.querySelectorAll(".event-day");
// One row per event
const events = document.querySelectorAll(".event-row");
// "Upcoming events: 10 of 22 shown"
const countText = document.getElementById("events-count");
// The 10 in that sentence
const shownNumber = document.getElementById("events-shown");
// The 22 in that sentence
const totalNumber = document.getElementById("events-total");
// Hidden line that screen readers read out after a change
const statusLine = document.getElementById("events-status");
// "No events match your search" – shown when nothing matches
const noResults = document.getElementById("events-none");
// "Load more" – shows 10 more events
const loadMoreButton = document.getElementById("events-load-more");
// "No more upcoming events…" – shown once every match is showing
const endText = document.getElementById("events-end");

// ---- Note shown when the page is opened from "See events" on the Services page ----
// The whole note
const serviceNote = document.getElementById("service-note");
// The service's name in the note
const serviceNoteName = document.getElementById("service-note-name");
// "Show all events" – clears that search
const serviceNoteClear = document.getElementById("service-note-clear");


// -------------------------------------------------------------------------------------
// 2. What the visitor has chosen
// -------------------------------------------------------------------------------------

// What was searched for, in lower case ("" = no search)
let searchText = "";
// How many events are shown; "Load more" adds 10
let limit = 10;


// -------------------------------------------------------------------------------------
// 3. Checking an event against the search and the filters
// Each event row has its details in data- attributes, e.g.
// <li class="event-row" data-category="mental-health" data-cost="free" data-access="step-free hearing-loop">
// -------------------------------------------------------------------------------------

// The options ticked in one filter group, e.g. getTicked("cost") → ["free"]
function getTicked(group) {
  // Go through every checkbox and keep the values of the ticked ones in this group
  const ticked = [];
  for (const box of checkboxes) {
    if (box.name === group && box.checked) {
      ticked.push(box.value);
    }
  }
  return ticked;
}

// true if the event should be shown, false if not
function matches(event) {
  // Search: the title has to contain exactly what was typed (both in lower case)
  const title = event.querySelector(".event-row__title").textContent.toLowerCase();
  if (searchText !== "" && !title.includes(searchText)) {
    return false;
  }

  // Category, cost, equipment, location and group size: if anything is ticked in a group, the event has to be one of the ticked options (Indoor OR Outdoor), and it has to pass every group (Free AND Outdoor)
  const groups = ["category", "cost", "equipment", "location", "groupSize"];
  for (const group of groups) {
    const ticked = getTicked(group);
    // event.dataset[group] reads data-category, data-cost, … (data-group-size becomes dataset.groupSize)
    if (ticked.length > 0 && !ticked.includes(event.dataset[group])) {
      return false;
    }
  }

  // Accessibility: the event has to have every ticked feature (data-access holds them separated by spaces, so split(" ") turns them into a list)
  const features = event.dataset.access.split(" ");
  for (const feature of getTicked("accessibility")) {
    if (!features.includes(feature)) {
      return false;
    }
  }

  // It passed the search and every filter
  return true;
}


// -------------------------------------------------------------------------------------
// 4. Showing and hiding events
// -------------------------------------------------------------------------------------

// Shows the first [limit] events that match and hides the rest.
// Returns how many events match in total.
function showEvents() {
  // Events that match
  let total = 0;
  // Events actually on the page
  let shown = 0;

  for (const event of events) {
    if (matches(event) && shown < limit) {
      event.hidden = false;
      shown = shown + 1;
      total = total + 1;
    } else if (matches(event)) {
      // Matches, but waits for "Load more"
      event.hidden = true;
      total = total + 1;
    } else {
      // Doesn't match
      event.hidden = true;
    }
  }

  // Hide a day's heading when none of its events are showing
  for (const day of days) {
    let visible = 0;
    for (const event of day.querySelectorAll(".event-row")) {
      if (!event.hidden) {
        visible = visible + 1;
      }
    }
    day.hidden = visible === 0;
  }

  updateTiles();

  // "Upcoming events: 10 of 22 shown" – only the two numbers change (hidden when nothing matches)
  shownNumber.textContent = shown;
  totalNumber.textContent = total;
  countText.hidden = total === 0;

  // "No events match your search" only when nothing matches
  noResults.hidden = total > 0;

  // "Load more" while some are still hidden, then the end text instead
  loadMoreButton.hidden = shown === total;
  endText.hidden = shown < total || total === 0;

  return total;
}

// Updates the number on each day tile ("Events: 2").
// A day with no matching events shows "No events" instead and can't be clicked.
function updateTiles() {
  for (const tile of tiles) {
    let number = 0;
    const dayEvents = document.querySelectorAll("#day-" + tile.dataset.day + " .event-row");
    for (const event of dayEvents) {
      if (matches(event)) {
        number = number + 1;
      }
    }

    tile.querySelector(".day-tile__number").textContent = number;
    // "Events: 2" shows when there are some, "No events" when there are none
    tile.querySelector(".day-tile__events").hidden = number === 0;
    tile.querySelector(".day-tile__none").hidden = number > 0;
    tile.disabled = number === 0;
    if (number === 0) {
      tile.setAttribute("aria-pressed", "false");
    }
  }
}


// -------------------------------------------------------------------------------------
// 5. Active filters and popular filters
// -------------------------------------------------------------------------------------

// Shows the dark buttons for what's chosen, and hides the popular filters that are already ticked
function showActiveFilters() {
  // The search one shows while a search is applied, with the searched text in it
  activeSearch.hidden = searchText === "";
  activeSearchText.textContent = searchInput.value;

  // A filter's dark button shows while its checkbox is ticked
  for (const item of activeFilters) {
    const box = document.getElementById(item.dataset.for);
    item.hidden = !box.checked;
  }

  // A popular filter hides while it's ticked (its dark button shows instead)
  for (const item of suggestions) {
    const box = document.getElementById(item.dataset.for);
    item.hidden = box.checked;
  }
}


// -------------------------------------------------------------------------------------
// 6. After the search or filter changes
// Starts again from the first 10 events and tells screen readers how many were found.
// -------------------------------------------------------------------------------------

function update() {
  // Back to the first 10 events, show them and the dark buttons
  limit = 10;
  const total = showEvents();
  showActiveFilters();

  // No day is chosen any more
  unchooseDays();

  // Read out by screen readers: the "Upcoming events: …" sentence, or "No events match your search"
  if (total === 0) {
    statusLine.textContent = noResults.querySelector("h3").textContent;
  } else {
    statusLine.textContent = countText.textContent;
  }
}


// -------------------------------------------------------------------------------------
// 7. Search bar
// -------------------------------------------------------------------------------------

// Applies a search (an empty one clears it) and updates the list
function search(value) {
  // Tidy the text (no spaces at the start or end) and keep a lower-case copy for comparing
  searchInput.value = value.trim();
  searchText = searchInput.value.toLowerCase();

  // Any new search replaces the one from the Services page, so its note goes away
  serviceNote.hidden = true;

  // While a search is applied the X replaces the magnifying glass
  searchClear.hidden = searchText === "";
  searchIcon.hidden = searchText !== "";

  update();
}

// Search button or Enter
searchForm.addEventListener("submit", function (event) {
  // Stay on the page instead of sending the form
  event.preventDefault();
  search(searchInput.value);
});

// The X in the field clears the search, and puts the cursor back in the field
searchClear.addEventListener("click", function () {
  search("");
  searchInput.focus();
});


// -------------------------------------------------------------------------------------
// 8. Filters
// -------------------------------------------------------------------------------------

// "Filters" button opens and closes the dropdown.
// aria-expanded holds "true" or "false" as text and tells screen readers whether it's open.
filtersButton.addEventListener("click", function () {
  const isOpen = filtersButton.getAttribute("aria-expanded") === "true";
  filtersButton.setAttribute("aria-expanded", String(!isOpen));
  filtersPanel.hidden = isOpen;
});

// Ticking or unticking a checkbox updates the list straight away
for (const box of checkboxes) {
  box.addEventListener("change", update);
}

// "Clear all filters" unticks everything and clears the search (search("") also updates the list)
clearAllButton.addEventListener("click", function () {
  for (const box of checkboxes) {
    box.checked = false;
  }
  search("");
});

// A popular filter ticks its checkbox and updates the list
for (const item of suggestions) {
  item.querySelector("button").addEventListener("click", function () {
    document.getElementById(item.dataset.for).checked = true;
    update();
    // The button disappears, so move keyboard focus somewhere sensible
    filtersButton.focus();
  });
}

// A filter's dark button unticks its checkbox and updates the list
for (const item of activeFilters) {
  item.querySelector("button").addEventListener("click", function () {
    document.getElementById(item.dataset.for).checked = false;
    update();
    // This button disappears too, so focus moves to "Filters"
    filtersButton.focus();
  });
}

// The search's dark button clears the search
activeSearch.querySelector("button").addEventListener("click", function () {
  search("");
  filtersButton.focus();
});


// -------------------------------------------------------------------------------------
// 9. Day tiles
// -------------------------------------------------------------------------------------

// The arrows move the row of tiles one day left or right
function scrollOneDay(direction) {
  // One tile's width plus the 8px gap between tiles
  const tileWidth = strip.querySelector("li").offsetWidth + 8;
  strip.scrollBy({ left: direction * tileWidth });
}

// An arrow is turned off when the row can't go any further that way
function updateArrows() {
  prevButton.disabled = strip.scrollLeft < 5;
  nextButton.disabled = strip.scrollLeft + strip.clientWidth > strip.scrollWidth - 5;
}

// The left and right arrows move the row one day
prevButton.addEventListener("click", function () {
  scrollOneDay(-1);
});
nextButton.addEventListener("click", function () {
  scrollOneDay(1);
});
// Scrolling the row or resizing the window can reach an end, so the arrows are checked again
strip.addEventListener("scroll", updateArrows);
window.addEventListener("resize", updateArrows);

// Makes every day tile light again (no day chosen)
function unchooseDays() {
  for (const tile of tiles) {
    tile.setAttribute("aria-pressed", "false");
  }
}

// Choosing a day: it turns dark and the page scrolls to that day
for (const tile of tiles) {
  tile.addEventListener("click", function () {
    unchooseDays();
    tile.setAttribute("aria-pressed", "true");

    // If that day is still hidden behind "Load more", load more until it shows
    const day = document.getElementById("day-" + tile.dataset.day);
    while (day.hidden && !loadMoreButton.hidden) {
      limit = limit + 10;
      showEvents();
    }

    // Scroll to the day's heading and move keyboard focus there
    const heading = day.querySelector("h3");
    heading.scrollIntoView();
    // Focus without jumping again
    heading.focus({ preventScroll: true });
  });
}

// ---- Scrolling the page away from the chosen day ----
// When the visitor scrolls the page themselves, the chosen day turns light again.
// Only the visitor's own scrolling counts (mouse wheel, touch, keys), not the jump to the day, and not scrolling the row of tiles.
function scrolledByVisitor(event) {
  if (!strip.contains(event.target)) {
    unchooseDays();
  }
}
window.addEventListener("wheel", scrolledByVisitor);
window.addEventListener("touchmove", scrolledByVisitor);
window.addEventListener("keydown", function (event) {
  if (scrollKeys.includes(event.key)) {
    scrolledByVisitor(event);
  }
});


// -------------------------------------------------------------------------------------
// 10. Load more – shows 10 more events
// -------------------------------------------------------------------------------------

loadMoreButton.addEventListener("click", function () {
  // Remember how many were showing, so we know which event is the first new one
  let before = 0;
  for (const event of events) {
    if (!event.hidden) {
      before = before + 1;
    }
  }

  limit = limit + 10;
  showEvents();

  // Move keyboard focus to the first new event
  let count = 0;
  for (const event of events) {
    if (!event.hidden) {
      if (count === before) {
        event.querySelector(".event-row__title").focus();
        break;
      }
      count = count + 1;
    }
  }
});


// -------------------------------------------------------------------------------------
// 11. Coming from the Services page
// "See events" links here with the service's name: events/?search=Park%20yoga
// -------------------------------------------------------------------------------------

// "Show all events" in the note clears that search
serviceNoteClear.addEventListener("click", function () {
  search("");
  searchInput.focus();
});


// -------------------------------------------------------------------------------------
// 12. Start – show the first 10 events when the page opens (or, if a service's name is in the link, only that service's events, with the note above)
// -------------------------------------------------------------------------------------

// The service's name from the link, e.g. "Park yoga" (null if there isn't one)
const fromService = new URLSearchParams(window.location.search).get("search");

if (fromService !== null && fromService.trim() !== "") {
  search(fromService);
  serviceNoteName.textContent = searchInput.value;
  serviceNote.hidden = false;
} else {
  showEvents();
}
updateArrows();
