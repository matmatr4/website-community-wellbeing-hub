// Contact page

// --- Google map – loaded only after the visitor agrees (GDPR) ------------------------
// Until then nothing is requested from Google. The button replaces the notice with the map.

// The consent notice box that sits where the map will go
const consent = document.getElementById("map-consent");

// Only run on pages that have the notice (and if the notice is still there)
if (consent) {
  // When the "show map" button inside the notice is clicked
  consent.querySelector(".map-consent__button").addEventListener("click", function () {
    // Build the map frame
    const frame = document.createElement("iframe");
    frame.className = "map-frame"; // styled in contact.css
    frame.src = consent.dataset.mapSrc; // map address, kept in the HTML (data-map-src)
    frame.title = consent.dataset.mapTitle; // screen readers announce what the frame is (data-map-title, translated)
    frame.loading = "lazy"; // the browser loads it only when it's near the screen
    frame.referrerPolicy = "no-referrer-when-downgrade"; // the setting Google's embed code uses

    // Swap the notice for the map
    consent.replaceWith(frame);

    // Tell screen-reader users that the map has appeared (the button they pressed is gone).
    // #map-status is a live region, so changing its text gets read out.
    const status = document.getElementById("map-status");
    status.textContent = status.dataset.loaded; // translated message, kept in the HTML (data-loaded)
  });
}


// --- Contact form – temporary ---------------------------------------------------------
// The form isn't sent anywhere yet: sending is added later with the backend.
// This stops the page from reloading and losing what was typed.

// The contact form
const form = document.getElementById("contact-form");

// Only run on pages that have the form
if (form) {
  // When the form is submitted (Send button or Enter)…
  form.addEventListener("submit", function (event) {
    // …cancel the normal submit, so the page doesn't reload
    event.preventDefault();
  });
}
