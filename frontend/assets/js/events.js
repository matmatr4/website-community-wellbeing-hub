// =====================================================================================
// Events page
// Everything is already written in the HTML, in the page's language. This file only
// hides and shows things and changes a few numbers:
//   - search bar (title contains the typed text, upper/lower case doesn't matter)
//   - filters (checkboxes in the dropdown, popular filters, active filters with an X)
//   - day tiles (number of events per day, arrows, choosing a day)
//   - "Load more" (10 events at a time)
// =====================================================================================


// -------------------------------------------------------------------------------------
// 1. Parts of the page this file uses
// -------------------------------------------------------------------------------------

// Search bar
const searchForm = document.getElementById("event-search");
const searchInput = document.getElementById("event-search-input");
const searchClear = document.getElementById("event-search-clear");      // the X in the field
const searchIcon = document.querySelector(".event-search__icon");      // the magnifying glass

// Filters
const filtersButton = document.getElementById("filters-toggle");       // "Filters" with the arrow
const filtersPanel = document.getElementById("filters-panel");         // the dropdown with checkboxes
const checkboxes = document.querySelectorAll("#filters-panel input");
const clearAllButton = document.getElementById("filters-clear");
const suggestions = document.querySelectorAll("#filter-suggestions li");

// Active filters – the dark buttons with an X. They are all in the HTML already, hidden:
// one for the search and one for each checkbox (data-for = the checkbox's id)
const activeSearch = document.getElementById("active-search");
const activeSearchText = document.getElementById("active-search-text");
const activeFilters = document.querySelectorAll("#active-filters li[data-for]");

// Day tiles
const strip = document.getElementById("week-strip");
const tiles = document.querySelectorAll(".day-tile");
const prevButton = document.getElementById("week-prev");
const nextButton = document.getElementById("week-next");

// Events and the text around them
const days = document.querySelectorAll(".event-day");                  // one section per day
const events = document.querySelectorAll(".event-row");                // one row per event
const countText = document.getElementById("events-count");             // "Showing 10 of 22 upcoming events"
const shownNumber = document.getElementById("events-shown");           // the 10 in that sentence
const totalNumber = document.getElementById("events-total");           // the 22 in that sentence
const statusLine = document.getElementById("events-status");           // hidden, read out by screen readers
const noResults = document.getElementById("events-none");              // "No events match your search"
const loadMoreButton = document.getElementById("events-load-more");
const endText = document.getElementById("events-end");                 // "No more upcoming events…"


// -------------------------------------------------------------------------------------
// 2. What the visitor has chosen
// -------------------------------------------------------------------------------------

let searchText = "";   // what was searched for, in lower case ("" = no search)
let limit = 10;        // how many events are shown; "Load more" adds 10


// -------------------------------------------------------------------------------------
// 3. Checking an event against the search and the filters
// Each event row has its details in data- attributes, e.g.
// <li class="event-row" data-category="mental-health" data-cost="free" data-access="step-free hearing-loop">
// -------------------------------------------------------------------------------------

// The options ticked in one filter group, e.g. getTicked("cost") → ["free"]
function getTicked(group) {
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

  // Category, cost, equipment, location and group size:
  // if anything is ticked in a group, the event has to be one of the ticked options
  // (Indoor OR Outdoor), and it has to pass every group (Free AND Outdoor)
  const groups = ["category", "cost", "equipment", "location", "groupSize"];
  for (const group of groups) {
    const ticked = getTicked(group);
    // event.dataset[group] reads data-category, data-cost, … (data-group-size becomes dataset.groupSize)
    if (ticked.length > 0 && !ticked.includes(event.dataset[group])) {
      return false;
    }
  }

  // Accessibility: the event has to have every ticked feature
  const features = event.dataset.access.split(" ");
  for (const feature of getTicked("accessibility")) {
    if (!features.includes(feature)) {
      return false;
    }
  }

  return true;
}


// -------------------------------------------------------------------------------------
// 4. Showing and hiding events
// -------------------------------------------------------------------------------------

// Shows the first [limit] events that match and hides the rest.
// Returns how many events match in total.
function showEvents() {
  let total = 0;   // events that match
  let shown = 0;   // events actually on the page

  for (const event of events) {
    if (matches(event) && shown < limit) {
      event.hidden = false;
      shown = shown + 1;
      total = total + 1;
    } else if (matches(event)) {
      event.hidden = true;           // matches, but waits for "Load more"
      total = total + 1;
    } else {
      event.hidden = true;           // doesn't match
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

  // "Showing 10 of 22 upcoming events" – only the two numbers change (hidden when nothing matches)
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

// Updates the number on each day tile ("Events: 2"). A day with no matching events
// shows "No events" instead and can't be clicked.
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
    tile.querySelector(".day-tile__events").hidden = number === 0;   // "Events: 2"
    tile.querySelector(".day-tile__none").hidden = number > 0;       // "No events"
    tile.disabled = number === 0;
    if (number === 0) {
      tile.setAttribute("aria-pressed", "false");
    }
  }
}


// -------------------------------------------------------------------------------------
// 5. Active filters and popular filters
// -------------------------------------------------------------------------------------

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
    const button = item.querySelector("button");
    const box = document.getElementById("filter-" + button.dataset.group + "-" + button.dataset.value);
    item.hidden = box.checked;
  }
}


// -------------------------------------------------------------------------------------
// 6. After the search or filter changes
// Starts again from the first 10 events and tells screen readers how many were found.
// -------------------------------------------------------------------------------------

function update() {
  limit = 10;
  const total = showEvents();
  showActiveFilters();

  // No day is chosen any more
  for (const tile of tiles) {
    tile.setAttribute("aria-pressed", "false");
  }

  // Read out by screen readers: the "Showing…" sentence, or "No events match your search"
  if (total === 0) {
    statusLine.textContent = noResults.querySelector("h3").textContent;
  } else {
    statusLine.textContent = countText.textContent;
  }
}


// -------------------------------------------------------------------------------------
// 7. Search bar
// -------------------------------------------------------------------------------------

function search(value) {
  searchInput.value = value.trim();
  searchText = searchInput.value.toLowerCase();

  // While a search is applied the X replaces the magnifying glass
  searchClear.hidden = searchText === "";
  searchIcon.hidden = searchText !== "";

  update();
}

// Search button or Enter
searchForm.addEventListener("submit", function (event) {
  event.preventDefault();   // stay on the page instead of sending the form
  search(searchInput.value);
});

// The X in the field clears the search
searchClear.addEventListener("click", function () {
  search("");
  searchInput.focus();
});


// -------------------------------------------------------------------------------------
// 8. Filters
// -------------------------------------------------------------------------------------

// "Filters" button opens and closes the dropdown
filtersButton.addEventListener("click", function () {
  const isOpen = filtersButton.getAttribute("aria-expanded") === "true";
  filtersButton.setAttribute("aria-expanded", !isOpen);
  filtersPanel.hidden = isOpen;
});

// Ticking or unticking a checkbox
for (const box of checkboxes) {
  box.addEventListener("change", update);
}

// "Clear all filters" unticks everything and clears the search
clearAllButton.addEventListener("click", function () {
  for (const box of checkboxes) {
    box.checked = false;
  }
  search("");
});

// A popular filter ticks its checkbox
for (const item of suggestions) {
  const button = item.querySelector("button");
  button.addEventListener("click", function () {
    document.getElementById("filter-" + button.dataset.group + "-" + button.dataset.value).checked = true;
    update();
    filtersButton.focus();   // the button disappears, so move keyboard focus somewhere sensible
  });
}

// A filter's dark button unticks its checkbox
for (const item of activeFilters) {
  item.querySelector("button").addEventListener("click", function () {
    document.getElementById(item.dataset.for).checked = false;
    update();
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
  const tileWidth = strip.querySelector("li").offsetWidth + 8;   // tile + 8px gap
  strip.scrollBy({ left: direction * tileWidth });
}

// An arrow is turned off when the row can't go any further that way
function updateArrows() {
  prevButton.disabled = strip.scrollLeft < 5;
  nextButton.disabled = strip.scrollLeft + strip.clientWidth > strip.scrollWidth - 5;
}

prevButton.addEventListener("click", function () {
  scrollOneDay(-1);
});
nextButton.addEventListener("click", function () {
  scrollOneDay(1);
});
strip.addEventListener("scroll", updateArrows);
window.addEventListener("resize", updateArrows);

// Choosing a day: it turns dark and the page scrolls to that day
for (const tile of tiles) {
  tile.addEventListener("click", function () {
    for (const other of tiles) {
      other.setAttribute("aria-pressed", "false");
    }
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
    heading.focus({ preventScroll: true });   // focus without jumping again
  });
}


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
// 11. Start – show the first 10 events when the page opens
// -------------------------------------------------------------------------------------

showEvents();
updateArrows();
