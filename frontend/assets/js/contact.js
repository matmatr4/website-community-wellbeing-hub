// =====================================================================================
// Contact page
// Everything is already written in the HTML, in the page's language. This file:
//   - loads the Google map only after the visitor agrees
//   - checks the contact form when you leave a field after typing, or press Send (shows the error messages)
//   - shows "Thank you for your message" when everything is filled in correctly (nothing is sent anywhere)
// The checks work the same way as on the booking page (booking.js, section 5).
// =====================================================================================


// -------------------------------------------------------------------------------------
// 1. Google map – loaded only after the visitor agrees (GDPR)
// Until then nothing is requested from Google. The button replaces the notice with the map.
// -------------------------------------------------------------------------------------

// The consent notice box that sits where the map will go
const consent = document.getElementById("map-consent");

// When the "show map" button inside the notice is clicked
consent.querySelector(".map-consent__button").addEventListener("click", function () {
  // Build the map frame
  const frame = document.createElement("iframe");
  // Styled in contact.css
  frame.className = "map-frame";
  // The map's address, kept in the HTML (data-map-src)
  frame.src = consent.dataset.mapSrc;
  // Screen readers announce what the frame is (data-map-title, translated)
  frame.title = consent.dataset.mapTitle;
  // The browser loads it only when it's near the screen
  frame.loading = "lazy";
  // The setting Google's embed code uses
  frame.referrerPolicy = "no-referrer-when-downgrade";

  // Swap the notice for the map
  consent.replaceWith(frame);

  // Tell screen-reader users that the map has appeared (the button they pressed is gone).
  // #map-status is a live region, so changing its text gets read out.
  const status = document.getElementById("map-status");
  // The translated message is kept in the HTML (data-loaded)
  status.textContent = status.dataset.loaded;
});


// -------------------------------------------------------------------------------------
// 2. Contact form – parts of the page this part uses
// Each field has its error messages already in the HTML, hidden:
//   <p class="form__error" id="contact-email-required">  – the field is empty
//   <p class="form__error" id="contact-email-format">    – the field is filled in wrongly
// -------------------------------------------------------------------------------------

// The whole contact form – listened to for Send and every change
const form = document.getElementById("contact-form");
// This file checks the form itself, so the browser's own error pop-ups are switched off.
// (If this file doesn't load, the browser's checks still work.)
form.noValidate = true;

// The list of errors at the top – shown after Send when something is wrong
const errorSummary = document.getElementById("error-summary");
// One line per error message (data-error = the message's id)
const errorSummaryLines = document.querySelectorAll("#error-summary li");
// "Thank you for your message" – shown after a correct Send
const sentMessage = document.getElementById("contact-sent");

// Every field in the form that is checked, in the order they appear
const fieldIds = ["contact-name", "contact-email", "contact-phone", "contact-message", "contact-consent-policy", "contact-consent-store"];


// -------------------------------------------------------------------------------------
// 3. Checking the fields
//
// What is checked on this page:
//   Your name            – required, name rule
//   Email address        – required, email rule
//   Phone number         – optional; if filled in, phone rule
//   Your message         – required
//   Privacy policy box   – must be ticked
//   Store my details box – must be ticked
// The rules (below):
//   name rule  – letters in any language, spaces, hyphens, apostrophes and dots, starting with a letter
//   email rule – something@something.something
//   phone rule – + and the country code, then 9 to 15 digits in total (spaces, dashes and brackets are ignored)
//
// The same rules are in booking.js – if you change a rule here, change it there too.
// -------------------------------------------------------------------------------------

// Letters in any language (also Polish and Ukrainian), spaces, hyphens, apostrophes and dots
const namePattern = /^[\p{L}][\p{L}\s'’.-]*$/u;
// something@something.something
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// A + and the country code, then the number: 9 to 15 digits in total (spaces, dashes and brackets are removed first)
const phonePattern = /^\+[0-9]{9,15}$/;

// What's wrong with a field: "required", "format" or "" (nothing wrong)
function problemWith(field) {
  if (field.type === "checkbox") {
    if (field.checked) {
      return "";
    }
    return "required";
  }

  const value = field.value.trim();
  if (value === "") {
    if (field.required) {
      return "required";
    }
    // An optional field (like the phone number on the contact page) can be empty
    return "";
  }
  if (field.dataset.check === "name" && !namePattern.test(value)) {
    return "format";
  }
  if (field.type === "email" && !emailPattern.test(value)) {
    return "format";
  }
  if (field.type === "tel" && !phonePattern.test(value.replace(/[\s()-]/g, ""))) {
    return "format";
  }
  return "";
}

// Shows or hides the error messages under one field (problem is "required", "format" or "")
function showProblem(field, problem) {
  const required = document.getElementById(field.id + "-required");
  const format = document.getElementById(field.id + "-format");
  const hint = document.getElementById(field.id + "-hint");

  // Not every field has both messages (the phone number has no "required" one, the message box no "format" one)
  if (required !== null) {
    required.hidden = problem !== "required";
  }
  if (format !== null) {
    format.hidden = problem !== "format";
  }

  // Red border (style.css), and tell screen readers which message belongs to the field
  document.getElementById("field-" + field.id).classList.toggle("form__field--error", problem !== "");
  if (problem === "") {
    field.removeAttribute("aria-invalid");
  } else {
    field.setAttribute("aria-invalid", "true");
  }

  // The ids of the hint and the error message, joined with a space: "contact-email-hint contact-email-format"
  const ids = [];
  if (hint !== null) {
    ids.push(hint.id);
  }
  if (problem !== "") {
    ids.push(field.id + "-" + problem);
  }
  if (ids.length === 0) {
    field.removeAttribute("aria-describedby");
  } else {
    field.setAttribute("aria-describedby", ids.join(" "));
  }
}

// Checks one field and shows its errors. Returns true if it's fine.
function checkField(field) {
  const problem = problemWith(field);
  showProblem(field, problem);
  return problem === "";
}

// Error summary at the top: one line for each error message that is showing.
// closest("[hidden]") looks at the message and every box around it, so a message counts as hidden if it is hidden itself or sits in something hidden (another step, or the fields for "someone else").
function showErrorSummary() {
  let anyErrors = false;
  for (const line of errorSummaryLines) {
    const message = document.getElementById(line.dataset.error);
    line.hidden = message.closest("[hidden]") !== null;
    if (!line.hidden) {
      anyErrors = true;
    }
  }
  errorSummary.hidden = !anyErrors;
  if (anyErrors) {
    // Screen readers read the list out, keyboard users start from it
    errorSummary.focus();
  }
}


// -------------------------------------------------------------------------------------
// 4. When something changes in the form
// -------------------------------------------------------------------------------------

// Each field is checked when it changes.
// "change" fires when you leave a text field after typing in it, or when you tick or untick a box.
// A field that already shows an error is also checked while typing, so the error goes away as soon as it's fixed (otherwise it would vanish on the next click and move the page under the mouse).
for (const id of fieldIds) {
  const field = document.getElementById(id);
  field.addEventListener("change", function () {
    checkField(field);
  });
  field.addEventListener("input", function () {
    if (field.getAttribute("aria-invalid") === "true") {
      checkField(field);
    }
  });
}

// Links in the error summary: move to the field
for (const line of errorSummaryLines) {
  const link = line.querySelector("a");
  link.addEventListener("click", function (event) {
    event.preventDefault();
    // The link is "#contact-email" – remove the # to get the field's id
    document.getElementById(link.getAttribute("href").slice(1)).focus();
  });
}


// -------------------------------------------------------------------------------------
// 5. Send – every field is checked. If all is fine, "Thank you for your message" is shown.
// The form only checks the fields; it isn't sent anywhere.
// -------------------------------------------------------------------------------------

form.addEventListener("submit", function (event) {
  // Stop the browser sending the form and reloading the page
  event.preventDefault();
  // Hide an earlier "Thank you" while checking again
  sentMessage.hidden = true;

  // Check every field (all of them, so every error shows at once)
  let allFine = true;
  for (const id of fieldIds) {
    if (!checkField(document.getElementById(id))) {
      allFine = false;
    }
  }

  // Something is wrong – show the list of errors at the top and stop here
  if (!allFine) {
    showErrorSummary();
    return;
  }

  // Everything is fine – hide the error summary, empty the form and show "Thank you for your message"
  errorSummary.hidden = true;
  form.reset();
  sentMessage.hidden = false;
  // Moves the page to the message, and screen readers read it out
  sentMessage.focus();
});
