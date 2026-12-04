// Mobile Menu button – only flips aria-expanded; CSS shows/hides the menu and swaps "Menu" / "Close" (header.css).

// Listen for any click on the page (one listener covers the button wherever it is)
document.addEventListener("click", function (event) {

  // Find the Menu button – either the clicked element or the button around it (e.g. a click on the icon or the "Menu" text inside the button)
  const button = event.target.closest(".menu-toggle");

  // The click was somewhere else on the page (no Menu button found, so closest() gives null) – do nothing
  if (button === null) {
    return;
  }

  // Is the menu open right now? aria-expanded holds "true" or "false" as text
  const isOpen = button.getAttribute("aria-expanded") === "true";

  // Flip it: open → closed, closed → open.
  // Screen readers announce the new state ("expanded" / "collapsed") and the CSS shows or hides the menu
  button.setAttribute("aria-expanded", String(!isOpen));
});


// Help dropdown (<details>) – close it when clicking outside it, so it doesn't stay open on tablet and desktop
document.addEventListener("click", function (event) {
  for (const dropdown of document.querySelectorAll(".nav-dropdown[open]")) {
    if (!dropdown.contains(event.target)) {
      dropdown.removeAttribute("open");
    }
  }
});

// Close it when keyboard focus moves out of it (e.g. tabbing past the last link)
document.addEventListener("focusin", function (event) {
  for (const dropdown of document.querySelectorAll(".nav-dropdown[open]")) {
    if (!dropdown.contains(event.target)) {
      dropdown.removeAttribute("open");
    }
  }
});

// Close it with Escape, and put focus back on "Help" so keyboard users stay in place
document.addEventListener("keydown", function (event) {
  if (event.key !== "Escape") {
    return;
  }
  for (const dropdown of document.querySelectorAll(".nav-dropdown[open]")) {
    dropdown.removeAttribute("open");
    dropdown.querySelector("summary").focus();
  }
});
