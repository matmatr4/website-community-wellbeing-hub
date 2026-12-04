// =====================================================================================
// News and stories page
// It works the same way as the services page (services.js), without the search bar.
// Everything is already written in the HTML, in the page's language.
// This file only hides, shows and orders things, and changes a few numbers:
//   - filters (checkboxes in the dropdown, popular filters, active filters with an X)
//   - sort (Newest, Category)
//   - numbered pages (6 articles per page, with Previous and Next)
//   - "Read more" opens the whole article in a pop-up
//   - remembers the page, sort and filters when you reload or come back with Back
// =====================================================================================


// -------------------------------------------------------------------------------------
// 1. Parts of the page this file uses
// Each line finds one part of the page once, so the rest of the file can use it by name.
// getElementById finds one element by its id; querySelectorAll finds every element that matches, as a list.
// -------------------------------------------------------------------------------------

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
const sortSelect = document.getElementById("news-sort");

// ---- Active filters ----
// The dark buttons with an X.
// They are all in the HTML already, hidden: one for each checkbox (data-for = the checkbox's id).
const activeFilters = document.querySelectorAll("#active-filters li[data-for]");

// ---- Articles and the text around them ----
// The list the cards sit in – cards are moved inside it to sort them, so its children are always in the chosen order
const list = document.getElementById("news-list");
// One card per article (they look the same as the services page's cards, so they share its class, service-card)
const cards = document.querySelectorAll(".service-card");
// "Articles 1–6 (10 in total)" – also gets focus on a page change
const countText = document.getElementById("news-count");
// The 1 in that sentence
const fromNumber = document.getElementById("news-from");
// The 6
const toNumber = document.getElementById("news-to");
// The 10
const totalNumber = document.getElementById("news-total");
// Hidden line that screen readers read out after a change
const statusLine = document.getElementById("news-status");
// "No articles match your filters" – shown when nothing matches
const noResults = document.getElementById("news-none");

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
// How many articles one page shows
const perPage = 6;


// -------------------------------------------------------------------------------------
// 2. What the visitor has chosen
// This changes while the page is used (that's why it's "let", not "const").
// -------------------------------------------------------------------------------------

// The page of articles that is showing
let page = 1;


// -------------------------------------------------------------------------------------
// 3. Checking an article against the filters
// Each card has its type and category in data- attributes, e.g.
// <li class="service-card" data-type="story" data-category="family-support">
// -------------------------------------------------------------------------------------

// The options ticked in one filter group, e.g. getTicked("type") → ["story"]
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

// true if the article should be shown, false if not
function matches(card) {
  // Type and category: if anything is ticked in a group, the article has to be one of the ticked options (News OR Story), and it has to pass both groups (Story AND Family support)
  const groups = ["type", "category"];
  for (const group of groups) {
    const ticked = getTicked(group);
    // card.dataset[group] reads data-type and data-category
    if (ticked.length > 0 && !ticked.includes(card.dataset[group])) {
      return false;
    }
  }

  // It passed every filter
  return true;
}


// -------------------------------------------------------------------------------------
// 4. Sorting
// Each card already knows its place in both orders: data-newest and data-by-category hold 1, 2, 3, …
// The sort list's values are the same names.
// -------------------------------------------------------------------------------------

// Moves the cards into the chosen order.
// For place 1, then place 2, … find the card that has that number for the chosen order (sortSelect.value is "newest" or "byCategory", so card.dataset[…] reads that number).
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
// 5. Showing one page of articles
// -------------------------------------------------------------------------------------

// Shows the matching articles on the current page and hides the rest.
// Returns how many articles match in total.
function showNews() {
  // The articles that match, in the chosen order (the order they sit in the list)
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

  // "Articles 1–6 (10 in total)" – only the numbers change (hidden when nothing matches)
  fromNumber.textContent = first + 1;
  toNumber.textContent = Math.min(last, matching.length);
  totalNumber.textContent = matching.length;
  countText.hidden = matching.length === 0;
  noResults.hidden = matching.length > 0;

  updatePageButtons(pageCount);
  // Remembered for reload and the Back button (section 11)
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
// 7. After the filters or sort change
// Starts again from page 1 and tells screen readers how many were found.
// -------------------------------------------------------------------------------------

function update() {
  // Back to page 1, put the cards in the chosen order, show them and the dark buttons
  page = 1;
  sortCards();
  const total = showNews();
  showActiveFilters();

  // Read out by screen readers: the "Articles 1–6 (10 in total)" sentence, or "No articles match your filters"
  if (total === 0) {
    statusLine.textContent = noResults.querySelector("h3").textContent;
  } else {
    statusLine.textContent = countText.textContent;
  }
}


// -------------------------------------------------------------------------------------
// 8. Filters and sort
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

// "Clear all filters" unticks everything and updates the list
clearAllButton.addEventListener("click", function () {
  for (const box of checkboxes) {
    box.checked = false;
  }
  update();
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

// Choosing another order in "Sort by" updates the list
sortSelect.addEventListener("change", update);


// -------------------------------------------------------------------------------------
// 9. Numbered pages
// -------------------------------------------------------------------------------------

// Shows another page, then moves keyboard focus to "Articles 7–10 (10 in total)" above the cards.
// focus() also scrolls the page there, and screen readers read the sentence out.
function goToPage(number) {
  page = number;
  showNews();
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
// 10. "Read more" – opens the whole article in a pop-up
// showModal() opens a <dialog> on top of the page: keyboard focus stays inside it and Escape closes it.
// The X and "Go back" buttons inside close it without any JavaScript.
// -------------------------------------------------------------------------------------

// Each "Read more" opens the pop-up whose id is in its data-dialog, e.g. "details-yoga-returns"
for (const button of readMoreButtons) {
  button.addEventListener("click", function () {
    document.getElementById(button.dataset.dialog).showModal();
  });
}


// -------------------------------------------------------------------------------------
// 11. Remembering where you were
// Everything is saved here for this browser tab (sessionStorage) every time the list changes: the ticked filters, the sort and the page.
// It's used again in section 12.
// sessionStorage keeps text under a name until the tab is closed.
// -------------------------------------------------------------------------------------

function saveChoices() {
  // The ids of the ticked checkboxes, joined with spaces: "filter-type-story filter-category-mental-health"
  const ticked = [];
  for (const box of checkboxes) {
    if (box.checked) {
      ticked.push(box.id);
    }
  }
  sessionStorage.setItem("news-filters", ticked.join(" "));

  // The chosen order and the page number
  sessionStorage.setItem("news-sort", sortSelect.value);
  sessionStorage.setItem("news-page", page);
}


// -------------------------------------------------------------------------------------
// 12. Start
// Reloading the page or coming back with the browser's Back button (e.g. after "See events") shows the same page of articles as before.
// Opening the page from a link starts from page 1.
// -------------------------------------------------------------------------------------

// How the page was opened: "navigate" (a link), "reload" or "back_forward" (if the browser doesn't say, treat it as a fresh visit)
const navigation = performance.getEntriesByType("navigation")[0];
let howOpened = "navigate";
if (navigation !== undefined) {
  howOpened = navigation.type;
}

// Put back what was saved – only after a reload or Back, and only if something was saved
// The saved order (null if nothing was saved yet)
const savedSort = sessionStorage.getItem("news-sort");
if (howOpened !== "navigate" && savedSort !== null) {
  // Tick the saved filters, and choose the saved sort and page
  const savedFilters = sessionStorage.getItem("news-filters").split(" ");
  for (const box of checkboxes) {
    box.checked = savedFilters.includes(box.id);
  }
  sortSelect.value = savedSort;
  page = Number(sessionStorage.getItem("news-page"));

  // Put the cards in that order, show that page and the dark buttons for the ticked filters
  sortCards();
  showNews();
  showActiveFilters();
} else {
  // A fresh visit starts from page 1 with nothing chosen (showNews() saves that straight away).
  // The cards are already in "Newest" order in the HTML, so they don't need sorting.
  showNews();
}
