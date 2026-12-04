// =====================================================================================
// Services page
// Everything is already written in the HTML, in the page's language.
// This file only hides, shows and orders things, and changes a few numbers:
//   - search bar (title contains the typed text, upper/lower case doesn't matter)
//   - filters (checkboxes in the dropdown, popular filters, active filters with an X)
//   - sort (Most popular, A to Z, Category)
//   - numbered pages (6 services per page, with Previous and Next)
//   - "Read more" opens the service's details in a pop-up
//   - remembers the page, sort, search and filters when you reload or come back with Back
// =====================================================================================


// -------------------------------------------------------------------------------------
// 1. Parts of the page this file uses
// Each line finds one part of the page once, so the rest of the file can use it by name.
// getElementById finds one element by its id; querySelectorAll finds every element that matches, as a list.
// -------------------------------------------------------------------------------------

// ---- Search bar ----
// The whole search form – listened to for Enter / the Search button
const searchForm = document.getElementById("service-search");
// The text field people type in
const searchInput = document.getElementById("service-search-input");
// The X in the field – shown after a search, clears it
const searchClear = document.getElementById("service-search-clear");
// The magnifying glass – hidden while the X shows
const searchIcon = document.querySelector(".event-search__icon");

// ---- Filters and sort ----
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
// "Sort by" list – its value is the chosen order
const sortSelect = document.getElementById("services-sort");

// ---- Active filters ----
// The dark buttons with an X.
// They are all in the HTML already, hidden: one for the search and one for each checkbox (data-for = the checkbox's id).

// The dark button for the search
const activeSearch = document.getElementById("active-search");
// The place in it for the searched words
const activeSearchText = document.getElementById("active-search-text");
// One dark button per checkbox
const activeFilters = document.querySelectorAll("#active-filters li[data-for]");

// ---- Services and the text around them ----
// The list the cards sit in – cards are moved inside it to sort them, so its children are always in the chosen order
const list = document.getElementById("service-list");
// One card per service
const cards = document.querySelectorAll(".service-card");
// "Services 1–6 (10 in total)" – also gets focus on a page change
const countText = document.getElementById("services-count");
// The 1 in that sentence
const fromNumber = document.getElementById("services-from");
// The 6
const toNumber = document.getElementById("services-to");
// The 10
const totalNumber = document.getElementById("services-total");
// Hidden line that screen readers read out after a change
const statusLine = document.getElementById("services-status");
// "No services match your search" – shown when nothing matches
const noResults = document.getElementById("services-none");

// ---- Numbered pages ----
// The whole row of page buttons – hidden when there's only one page
const pagination = document.getElementById("pagination");
// "Previous" – switched off on the first page
const prevButton = document.getElementById("page-prev");
// "Next" – switched off on the last page
const nextButton = document.getElementById("page-next");
// The numbered buttons 1, 2, … (data-page = their number)
const pageButtons = document.querySelectorAll(".pagination__page");

// ---- "Read more" buttons ----
// Each one opens the pop-up named in its data-dialog
const readMoreButtons = document.querySelectorAll("[data-dialog]");

// ---- Settings ----
// How many services one page shows
const perPage = 6;


// -------------------------------------------------------------------------------------
// 2. What the visitor has chosen
// These change while the page is used (that's why they're "let", not "const").
// -------------------------------------------------------------------------------------

// What was searched for, in lower case ("" = no search)
let searchText = "";
// The page of services that is showing
let page = 1;


// -------------------------------------------------------------------------------------
// 3. Checking a service against the search and the filters
// Each card has its details in data- attributes, e.g.
// <li class="service-card" data-category="mental-health" data-location="remote" data-access="step-free">
// -------------------------------------------------------------------------------------

// The options ticked in one filter group, e.g. getTicked("location") → ["remote"]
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

// true if the service should be shown, false if not
function matches(card) {
  // Search: the title has to contain exactly what was typed (both in lower case)
  const title = card.querySelector(".service-card__title").textContent.toLowerCase();
  if (searchText !== "" && !title.includes(searchText)) {
    return false;
  }

  // Category, location and group size: if anything is ticked in a group, the service has to be one of the ticked options (Indoor OR Remote), and it has to pass every group (Remote AND One on one)
  const groups = ["category", "location", "groupSize"];
  for (const group of groups) {
    const ticked = getTicked(group);
    // card.dataset[group] reads data-category, data-location, … (data-group-size becomes dataset.groupSize)
    if (ticked.length > 0 && !ticked.includes(card.dataset[group])) {
      return false;
    }
  }

  // Accessibility: the service has to have every ticked feature (data-access holds them separated by spaces, so split(" ") turns them into a list)
  const features = card.dataset.access.split(" ");
  for (const feature of getTicked("accessibility")) {
    if (!features.includes(feature)) {
      return false;
    }
  }

  // It passed the search and every filter
  return true;
}


// -------------------------------------------------------------------------------------
// 4. Sorting
// Each card already knows its place in every order: data-popular, data-name (A to Z) and data-by-category hold 1, 2, 3, …
// The sort list's values are the same names.
// -------------------------------------------------------------------------------------

// Moves the cards into the chosen order.
// For place 1, then place 2, … find the card that has that number for the chosen order (sortSelect.value is "popular", "name" or "byCategory", so card.dataset[…] reads that number).
// append() moves a card that is already in the list to the end, so appending them one by one puts them in order.
function sortCards() {
  for (let position = 1; position <= cards.length; position++) {
    for (const card of cards) {
      if (Number(card.dataset[sortSelect.value]) === position) {
        list.append(card);
      }
    }
  }
}


// -------------------------------------------------------------------------------------
// 5. Showing one page of services
// -------------------------------------------------------------------------------------

// Shows the matching services on the current page and hides the rest.
// Returns how many services match in total.
function showServices() {
  // The services that match, in the chosen order (the order they sit in the list)
  const matching = [];
  for (const card of list.children) {
    if (matches(card)) {
      matching.push(card);
    }
  }

  // How many pages are needed (at least 1), and stay inside them (e.g. on page 2, ticking a filter can leave only one page of results)
  const pageCount = Math.max(1, Math.ceil(matching.length / perPage));
  if (page > pageCount) {
    page = pageCount;
  }

  // Which ones are on this page: page 1 shows numbers 0–5 in the list, page 2 shows 6–11, …
  const first = (page - 1) * perPage;
  // The first one NOT on this page
  const last = first + perPage;

  // Hide every card, then show only the matching ones that belong on this page
  for (const card of cards) {
    card.hidden = true;
  }
  for (let i = first; i < last && i < matching.length; i++) {
    matching[i].hidden = false;
  }

  // "Services 1–6 (10 in total)" – only the numbers change (hidden when nothing matches)
  fromNumber.textContent = first + 1;
  toNumber.textContent = Math.min(last, matching.length);
  totalNumber.textContent = matching.length;
  countText.hidden = matching.length === 0;
  noResults.hidden = matching.length > 0;

  updatePageButtons(pageCount);
  // Remembered for reload and the Back button (section 12)
  saveChoices();
  return matching.length;
}

// Page buttons: only the pages that are needed, the current one marked, and Previous / Next switched off on the first / last page.
// Hidden when there is only one page.
function updatePageButtons(pageCount) {
  pagination.hidden = pageCount === 1;
  prevButton.disabled = page === 1;
  nextButton.disabled = page === pageCount;

  // Each numbered button: hidden if that page isn't needed, and marked if it's the current page (aria-current="page" tells screen readers which one it is, and the CSS makes it dark)
  for (const button of pageButtons) {
    const number = Number(button.dataset.page);
    button.parentElement.hidden = number > pageCount;
    if (number === page) {
      button.setAttribute("aria-current", "page");
    } else {
      button.removeAttribute("aria-current");
    }
  }
}


// -------------------------------------------------------------------------------------
// 6. Active filters and popular filters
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
// 7. After the search, filters or sort change
// Starts again from page 1 and tells screen readers how many were found.
// -------------------------------------------------------------------------------------

function update() {
  // Back to page 1, put the cards in the chosen order, show them and the dark buttons
  page = 1;
  sortCards();
  const total = showServices();
  showActiveFilters();

  // Read out by screen readers: the "Services 1–6 (10 in total)" sentence, or "No services match your search"
  if (total === 0) {
    statusLine.textContent = noResults.querySelector("h3").textContent;
  } else {
    statusLine.textContent = countText.textContent;
  }
}


// -------------------------------------------------------------------------------------
// 8. Search bar
// -------------------------------------------------------------------------------------

// Applies a search (an empty one clears it) and updates the list
function search(value) {
  // Tidy the text (no spaces at the start or end) and keep a lower-case copy for comparing
  searchInput.value = value.trim();
  searchText = searchInput.value.toLowerCase();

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
// 9. Filters and sort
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

// Choosing another order in "Sort by" updates the list
sortSelect.addEventListener("change", update);


// -------------------------------------------------------------------------------------
// 10. Numbered pages
// -------------------------------------------------------------------------------------

// Shows another page, then moves keyboard focus to "Services 7–10 (10 in total)" above the cards.
// focus() also scrolls the page there, and screen readers read the sentence out.
function goToPage(number) {
  page = number;
  showServices();
  countText.focus();
}

// A numbered button goes to its page (data-page holds the number)
for (const button of pageButtons) {
  button.addEventListener("click", function () {
    goToPage(Number(button.dataset.page));
  });
}

// "Previous" and "Next" go one page back or forward
prevButton.addEventListener("click", function () {
  goToPage(page - 1);
});
nextButton.addEventListener("click", function () {
  goToPage(page + 1);
});


// -------------------------------------------------------------------------------------
// 11. "Read more" – opens the service's details in a pop-up
// showModal() opens a <dialog> on top of the page: keyboard focus stays inside it and Escape closes it.
// The "Go back" buttons inside close it without any JavaScript.
// -------------------------------------------------------------------------------------

// Each "Read more" opens the pop-up whose id is in its data-dialog, e.g. "details-yoga"
for (const button of readMoreButtons) {
  button.addEventListener("click", function () {
    document.getElementById(button.dataset.dialog).showModal();
  });
}


// -------------------------------------------------------------------------------------
// 12. Remembering where you were
// Everything is saved here for this browser tab (sessionStorage) every time the list changes: the search, the ticked filters, the sort and the page.
// It's used again in section 13.
// sessionStorage keeps text under a name until the tab is closed.
// -------------------------------------------------------------------------------------

function saveChoices() {
  // The searched words, as typed
  sessionStorage.setItem("services-search", searchInput.value);

  // The ids of the ticked checkboxes, joined with spaces: "filter-location-remote filter-category-…"
  const ticked = [];
  for (const box of checkboxes) {
    if (box.checked) {
      ticked.push(box.id);
    }
  }
  sessionStorage.setItem("services-filters", ticked.join(" "));

  // The chosen order and the page number
  sessionStorage.setItem("services-sort", sortSelect.value);
  sessionStorage.setItem("services-page", page);
}


// -------------------------------------------------------------------------------------
// 13. Start
// Reloading the page or coming back with the browser's Back button (e.g. after "See events") shows the same page of services as before.
// Opening the page from a link starts from page 1.
// -------------------------------------------------------------------------------------

// How the page was opened: "navigate" (a link), "reload" or "back_forward" (if the browser doesn't say, treat it as a fresh visit)
const navigation = performance.getEntriesByType("navigation")[0];
let howOpened = "navigate";
if (navigation !== undefined) {
  howOpened = navigation.type;
}

// Put back what was saved – only after a reload or Back, and only if something was saved
// The saved search (null if nothing was saved yet)
const savedSearch = sessionStorage.getItem("services-search");
if (howOpened !== "navigate" && savedSearch !== null) {
  // Read the saved page first: search() below saves page 1 over it
  const savedPage = Number(sessionStorage.getItem("services-page"));

  // Tick the saved filters and choose the saved sort
  const savedFilters = sessionStorage.getItem("services-filters").split(" ");
  for (const box of checkboxes) {
    box.checked = savedFilters.includes(box.id);
  }
  sortSelect.value = sessionStorage.getItem("services-sort");

  // search() applies the search, filters and sort (and starts from page 1), then go to the saved page
  search(savedSearch);
  page = savedPage;
  showServices();
} else {
  // A fresh visit starts from page 1 with nothing chosen (showServices() saves that straight away).
  // The cards are already in "Most popular" order in the HTML, so they don't need sorting.
  showServices();
}
