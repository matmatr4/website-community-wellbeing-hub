// =====================================================================================
// Booking page
// Everything is already written in the HTML, in the page's language. This file:
//   - shows one step at a time and updates the progress indicator and booking guide
//   - picks the event (and the date, if the link has one) from the link: booking/?event=yoga-0206 or ?event=yoga
//   - shows the dates for the chosen event, and the extra fields for "someone else"
//   - checks the fields when you leave them after typing, or press Next / Send (shows the error messages)
//   - fills in the running summary (from step 2, updated when Next is pressed) and the "Check your booking" step
//   - keeps what was typed while the browser tab is open (sessionStorage), so nothing is lost
//   - on step 3, asks the backend whether this email has already booked this date (double booking warning, or "limit reached")
//   - sends the booking to the backend (showing "Sending…" on the button meanwhile), then shows the confirmation, "limit reached" or "couldn't be sent"
//   - "Go back" on step 1 returns to the page before on this site, or else to the homepage
// =====================================================================================


// -------------------------------------------------------------------------------------
// 1. Parts of the page this file uses
// -------------------------------------------------------------------------------------

// ---- The form ----
// The whole booking form – listened to for Next, Send and every change
const form = document.getElementById("booking-form");
// This file checks the form itself, so the browser's own error pop-ups are switched off.
// (If this file doesn't load, the browser's checks still work.)
form.noValidate = true;

// ---- Steps and the parts around them ----
// The three steps of the form (step 1 is steps[0])
const steps = [document.getElementById("step-1"), document.getElementById("step-2"), document.getElementById("step-3")];
// The three steps in the progress indicator at the top
const progress = [document.getElementById("progress-1"), document.getElementById("progress-2"), document.getElementById("progress-3")];
// The booking guide's texts, one per step (data-step = its step)
const guideTexts = document.querySelectorAll(".booking-guide__text");
// The list of errors at the top – shown after Next or Send when something is wrong
const errorSummary = document.getElementById("error-summary");
// One line per error message (data-error = the message's id)
const errorSummaryLines = document.querySelectorAll("#error-summary li");
// The confirmation shown after Send booking
const doneSection = document.getElementById("booking-done");
// "Your booking" beside the form
const summaryBox = document.querySelector(".booking-summary");

// ---- Step 1 ----
// The "Event" list
const eventSelect = document.getElementById("event");
// The empty "Date and time" list shown until an event is chosen
const placeholderSelect = document.getElementById("session-placeholder");
// The "Date and time" label – points to the list that's showing
const sessionLabel = document.getElementById("session-label");
// One list of dates per event (data-event = the event)
const sessionSelects = document.querySelectorAll("select[data-event]");
// The "Myself" radio button
const whoMe = document.getElementById("who-me");
// The "Someone else" radio button
const whoOther = document.getElementById("who-other");

// ---- Booking for yourself or someone else ----
// Things only shown when booking for someone else (booker details, extra consent, summary lines)
const forOther = document.querySelectorAll(".for-other");
// Things only shown when booking for yourself
const forMe = document.querySelectorAll(".for-me");

// ---- Step 3 ----
// "You've already booked this date" warning
const doubleBooking = document.getElementById("double-booking");
// "This email has booked this date 3 times already" – the most allowed
const bookingLimit = document.getElementById("booking-limit");
// "Your booking couldn't be sent" – when the backend answers with an error or can't be reached
const sendFailed = document.getElementById("send-failed");
// "Send booking" – switched off and showing "Sending…" while the booking is being sent
const sendButton = document.getElementById("send-booking");
// "Not chosen yet" in this language – shown in the summary until something is chosen
const notYet = document.getElementById("not-yet").textContent;
// "Not given" in this language – shown for the attendee's email when it was left empty (allowed when booking for someone else)
const notGiven = document.getElementById("not-given").textContent;


// -------------------------------------------------------------------------------------
// 2. Small helpers
// -------------------------------------------------------------------------------------

// The list of dates for the chosen event (or null if no event is chosen)
function currentSessionSelect() {
  for (const select of sessionSelects) {
    if (select.dataset.event === eventSelect.value) {
      return select;
    }
  }
  return null;
}

// The chosen date as an <option> (or null)
function chosenSession() {
  const select = currentSessionSelect();
  if (select === null || select.value === "") {
    return null;
  }
  return select.options[select.selectedIndex];
}

// Puts the same text into every element with this class (the summary and step 3 both use them)
function show(className, text) {
  for (const element of document.querySelectorAll("." + className)) {
    element.textContent = text;
  }
}


// -------------------------------------------------------------------------------------
// 3. Showing the right parts of step 1 and 2
// -------------------------------------------------------------------------------------

// Shows the list of dates for the chosen event and hides the others
function showSessionSelect() {
  const select = currentSessionSelect();

  for (const other of sessionSelects) {
    other.hidden = true;
    // Hidden lists aren't sent with the form
    other.disabled = true;
  }
  placeholderSelect.hidden = select !== null;

  if (select !== null) {
    select.hidden = false;
    select.disabled = false;
    // The "Date and time" label points to the list that's shown
    sessionLabel.htmlFor = select.id;
  } else {
    // No event chosen yet: the empty list shows, and the label points to it
    sessionLabel.htmlFor = placeholderSelect.id;
  }
}

// Booking for someone else shows the booker's details and the extra consent.
// When booking for yourself those fields are also switched off (disabled), so they aren't sent with the form even if something was typed in them earlier – the backend only gets booker details for "someone else".
function showWhoFor() {
  document.getElementById("booker").disabled = !whoOther.checked;
  document.getElementById("consent-attendee").disabled = !whoOther.checked;

  // The attendee's email is only required when booking for yourself (someone else may not have one).
  // If it already shows an error, it's checked again, so "Enter an email address" goes away when it's no longer needed.
  const attendeeEmail = document.getElementById("attendee-email");
  attendeeEmail.required = !whoOther.checked;
  if (attendeeEmail.getAttribute("aria-invalid") === "true") {
    checkField(attendeeEmail);
  }

  for (const element of forOther) {
    element.hidden = !whoOther.checked;
  }
  for (const element of forMe) {
    element.hidden = whoOther.checked;
  }
}


// -------------------------------------------------------------------------------------
// 4. Running summary and the "Check your booking" step
// -------------------------------------------------------------------------------------

// Fills in the running summary and step 3 with what's chosen and typed so far ("Not chosen yet" for anything empty)
function updateSummary() {
  const eventOption = eventSelect.options[eventSelect.selectedIndex];
  const session = chosenSession();

  // Event, place and cost (place and cost are kept on the event's <option>)
  if (eventSelect.value === "") {
    show("show-event", notYet);
    show("show-place", notYet);
    show("show-cost", notYet);
  } else {
    show("show-event", eventOption.textContent);
    show("show-place", eventOption.dataset.place);
    show("show-cost", eventOption.dataset.cost);
  }

  // How paying works: "free – nothing to pay" or "pay on the day at reception" (data-free is on the event's <option>)
  const isFree = eventSelect.value !== "" && eventOption.dataset.free === "yes";
  const isPaid = eventSelect.value !== "" && eventOption.dataset.free === "no";
  for (const note of document.querySelectorAll(".pay-free")) {
    note.hidden = !isFree;
  }
  for (const note of document.querySelectorAll(".pay-paid")) {
    note.hidden = !isPaid;
  }

  // Date and time (kept on the date's <option>)
  if (session === null) {
    show("show-date", notYet);
    show("show-time", notYet);
  } else {
    show("show-date", session.dataset.date);
    show("show-time", session.dataset.time);
  }

  // "Booking for" uses the text of the chosen radio button ("Myself" / "Someone else")
  if (whoMe.checked) {
    show("show-who", document.querySelector('label[for="who-me"]').textContent.trim());
  } else if (whoOther.checked) {
    show("show-who", document.querySelector('label[for="who-other"]').textContent.trim());
  } else {
    show("show-who", notYet);
  }

  // Names, emails and phone – "Not chosen yet" until something is typed
  const fields = ["attendee-name", "attendee-email", "attendee-phone", "booker-name", "booker-email"];
  for (const id of fields) {
    const value = document.getElementById(id).value.trim();
    if (value !== "") {
      show("show-" + id, value);
    } else if (id === "attendee-email" && whoOther.checked) {
      // Someone else's email may be left empty on purpose
      show("show-" + id, notGiven);
    } else {
      show("show-" + id, notYet);
    }
  }

  // Emails about new events: Yes or No
  const news = document.getElementById("consent-news").checked;
  document.getElementById("show-news-yes").hidden = !news;
  document.getElementById("show-news-no").hidden = news;
}


// -------------------------------------------------------------------------------------
// 5. Checking the fields
// Each field has its error messages already in the HTML, hidden:
//   <p class="form__error" id="attendee-email-required">  – the field is empty
//   <p class="form__error" id="attendee-email-format">    – the field is filled in wrongly
//
// What is checked on this page:
//   Step 1
//     Event                          – must be chosen
//     Date and time                  – must be chosen
//     Myself / Someone else          – one must be chosen
//   Step 2
//     Full name (person coming)      – required, name rule
//     Email address (person coming)  – required, email rule
//     Phone number (person coming)   – required, phone rule
//     Full name (person booking)     – required, name rule   (only for "Someone else")
//     Email address (person booking) – required, email rule  (only for "Someone else")
//     Privacy policy box             – must be ticked
//     "The person agrees" box        – must be ticked        (only for "Someone else")
//     Emails about new events box    – optional, not checked
// The rules (below):
//   name rule  – letters in any language, spaces, hyphens, apostrophes and dots, starting with a letter
//   email rule – something@something.something
//   phone rule – + and the country code, then 9 to 15 digits in total (spaces, dashes and brackets are ignored)
//
// The same rules are in contact.js – if you change a rule here, change it there too.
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

// Shows or hides the error messages under one field.
// errorId is the start of the error messages' ids (e.g. "attendee-email"), problem is "required", "format" or "".
// It's passed separately from the field because some fields share one set of messages: the date lists all use "session-…" and both radio buttons use "who-…".
// (contact.js doesn't need this, so its showProblem has no errorId.)
function showProblem(field, errorId, problem) {
  const required = document.getElementById(errorId + "-required");
  const format = document.getElementById(errorId + "-format");
  // The hint under the field (format example), e.g. "attendee-email-hint" or "session-hint"
  const hint = document.getElementById(errorId + "-hint");

  // Not every field has both messages (some have no "format" one)
  if (required !== null) {
    required.hidden = problem !== "required";
  }
  if (format !== null) {
    format.hidden = problem !== "format";
  }

  // Red border (style.css), and tell screen readers which message belongs to the field
  document.getElementById("field-" + errorId).classList.toggle("form__field--error", problem !== "");
  if (problem === "") {
    field.removeAttribute("aria-invalid");
  } else {
    field.setAttribute("aria-invalid", "true");
  }

  // The ids of the hint and the error message, joined with a space: "attendee-email-hint attendee-email-format"
  const ids = [];
  if (hint !== null) {
    ids.push(hint.id);
  }
  if (problem !== "") {
    ids.push(errorId + "-" + problem);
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
  showProblem(field, field.id, problem);
  return problem === "";
}

// The "Event" list: an event must be chosen
function checkEvent() {
  let problem = "";
  if (eventSelect.value === "") {
    problem = "required";
  }
  showProblem(eventSelect, "event", problem);
  return problem === "";
}

// The "Date and time" list for the chosen event (or the empty list if no event is chosen yet): a date must be chosen
function checkSession() {
  let field = currentSessionSelect();
  if (field === null) {
    field = placeholderSelect;
  }
  let problem = "";
  if (field.value === "") {
    problem = "required";
  }
  showProblem(field, "session", problem);
  return problem === "";
}

// Who the booking is for (radio buttons)
function checkWho() {
  let problem = "";
  if (!whoMe.checked && !whoOther.checked) {
    problem = "required";
  }
  // Both radio buttons get the error, so a screen reader announces it on either one
  showProblem(whoMe, "who", problem);
  showProblem(whoOther, "who", problem);
  return problem === "";
}

// Checks every field in a step. Returns true if the whole step is fine.
function checkStep(number) {
  let allFine = true;

  // Step 1: the event, the date and who it's for
  if (number === 1) {
    if (!checkEvent()) { allFine = false; }
    if (!checkSession()) { allFine = false; }
    if (!checkWho()) { allFine = false; }
  }

  // Step 2: the details and the privacy box, plus the booker's details and the extra consent for "someone else"
  if (number === 2) {
    const fields = ["attendee-name", "attendee-email", "attendee-phone", "consent-privacy"];
    if (whoOther.checked) {
      fields.push("booker-name", "booker-email", "consent-attendee");
    }
    for (const id of fields) {
      if (!checkField(document.getElementById(id))) {
        allFine = false;
      }
    }
  }

  return allFine;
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
// 6. Moving between steps
// -------------------------------------------------------------------------------------

// The step that is showing (1, 2 or 3)
let currentStep = 1;

// One step in the progress indicator: done steps get a tick and say "completed" to screen readers, the current step has aria-current="step"
function markProgress(i, isDone, isCurrent) {
  progress[i].classList.toggle("booking-steps__step--done", isDone);
  progress[i].querySelector(".booking-steps__done").hidden = !isDone;
  if (isCurrent) {
    progress[i].setAttribute("aria-current", "step");
  } else {
    progress[i].removeAttribute("aria-current");
  }
}

// Double-booking warning on step 3: asks the backend how many times the attendee's or the booker's email has already booked this date.
//   - 1 or 2 times: shows "You have already booked this event for this date" (the booking can still be sent)
//   - 3 times (the most allowed): shows "limit reached" (the backend would refuse the booking)
// If the backend can't be reached, nothing is shown – the backend checks again when the booking is sent.
function checkDoubleBooking() {
  // Hidden until the answer comes
  doubleBooking.hidden = true;
  bookingLimit.hidden = true;

  // No date chosen (can't happen after Next, but checked so nothing breaks): nothing to ask
  if (currentSessionSelect() === null) {
    return;
  }

  // The values to check: the chosen date, the attendee's email, and the booker's email when booking for someone else
  const check = new URLSearchParams();
  check.append("session", currentSessionSelect().value);
  check.append("attendee_email", document.getElementById("attendee-email").value.trim());
  if (whoOther.checked) {
    check.append("booker_email", document.getElementById("booker-email").value.trim());
  }

  // e.g. /api/bookings/check?session=yoga-0213&attendee_email=anna%40example.com
  fetch("/api/bookings/check?" + check.toString())
    .then(function (response) {
      // Error 500, or any other answer that isn't OK: show nothing
      if (!response.ok) {
        return;
      }
      // The answer is e.g. { "bookings": 1, "limitReached": false }
      return response.json().then(function (answer) {
        if (answer.limitReached) {
          bookingLimit.hidden = false;
        } else if (answer.bookings > 0) {
          doubleBooking.hidden = false;
        }
      });
    })
    .catch(function () {
      // The backend can't be reached (e.g. the page is opened with Live Server): show nothing
    });
}

// Shows one step and updates everything around it; moveFocus moves keyboard focus to the step's heading
function goToStep(number, moveFocus) {
  currentStep = number;

  // Steps are numbered 1, 2, 3 but the lists start at 0, so step "number" is steps[number - 1]
  for (let i = 0; i < steps.length; i++) {
    steps[i].hidden = i !== number - 1;
    // The steps before this one are done
    markProgress(i, i < number - 1, i === number - 1);
  }

  // The running summary is shown from step 2 (step 1 only has the booking guide)
  summaryBox.hidden = number === 1;

  // Booking guide text for this step
  for (const text of guideTexts) {
    text.hidden = text.dataset.step !== String(number);
  }

  // Step 3: show the double-booking warning if this email has already booked this date
  if (number === 3) {
    checkDoubleBooking();
  }

  // Hide old errors (also "couldn't be sent" from an earlier try), and remember the step for a reload
  errorSummary.hidden = true;
  sendFailed.hidden = true;
  sessionStorage.setItem("booking-step", number);

  // Scroll to the step's heading and move keyboard focus there (focus without jumping again)
  if (moveFocus) {
    const heading = document.getElementById("step-" + number + "-title");
    heading.scrollIntoView();
    heading.focus({ preventScroll: true });
  }
}

// Next: only moves on if the step has no errors. The running summary is updated here, not while typing.
function next(number) {
  if (checkStep(number)) {
    updateSummary();
    goToStep(number + 1, true);
  } else {
    showErrorSummary();
  }
}

// Next and Back buttons, and the Edit buttons on step 3
document.getElementById("next-1").addEventListener("click", function () { next(1); });
document.getElementById("next-2").addEventListener("click", function () { next(2); });
document.getElementById("back-2").addEventListener("click", function () { goToStep(1, true); });
document.getElementById("back-3").addEventListener("click", function () { goToStep(2, true); });
document.getElementById("edit-event").addEventListener("click", function () { goToStep(1, true); });
document.getElementById("edit-details").addEventListener("click", function () { goToStep(2, true); });

// Go back on step 1: back to the page before, if it was a page of this site.
// Otherwise (the booking page was opened from another website or a bookmark) the link's own address, the homepage, opens.
document.getElementById("leave-booking").addEventListener("click", function (event) {
  // The page the visitor came from, without anything after "?" ("" if none)
  const previousPage = document.referrer.split("?")[0];
  // Only if it was another page of this site (not this booking page itself, e.g. after a reload)
  if (previousPage.startsWith(location.origin + "/") && previousPage !== location.origin + location.pathname) {
    event.preventDefault();
    history.back();
  }
});


// -------------------------------------------------------------------------------------
// 7. Keeping what was typed (sessionStorage – kept until the browser tab is closed)
// -------------------------------------------------------------------------------------

// Each field is saved as "booking-" + a key.
// Radio buttons share one name ("who"), so they and the checkboxes are saved by name; the other fields by id (the date lists all have the name "session", one per event, so they need their own id).
// That's why clearSavedFields removes both.
function saveField(field) {
  if (field.type === "checkbox") {
    sessionStorage.setItem("booking-" + field.name, field.checked ? "yes" : "");
  } else if (field.type === "radio") {
    if (field.checked) {
      sessionStorage.setItem("booking-" + field.name, field.value);
    }
  } else {
    sessionStorage.setItem("booking-" + field.id, field.value);
  }
}

// Puts back everything saved earlier in this tab
function restoreFields() {
  for (const field of form.elements) {
    // Buttons have no name – skip them
    if (field.name === "") {
      continue;
    }
    if (field.type === "checkbox") {
      field.checked = sessionStorage.getItem("booking-" + field.name) === "yes";
    } else if (field.type === "radio") {
      field.checked = sessionStorage.getItem("booking-" + field.name) === field.value;
    } else {
      const saved = sessionStorage.getItem("booking-" + field.id);
      if (saved !== null) {
        field.value = saved;
      }
    }
  }
}

// Removes everything saved (after sending, or when a new booking starts)
function clearSavedFields() {
  for (const field of form.elements) {
    sessionStorage.removeItem("booking-" + field.name);
    sessionStorage.removeItem("booking-" + field.id);
  }
  sessionStorage.removeItem("booking-step");
}


// -------------------------------------------------------------------------------------
// 8. When something changes in the form
// -------------------------------------------------------------------------------------

// Choosing an event shows its dates and clears the event error
eventSelect.addEventListener("change", function () {
  showSessionSelect();
  checkEvent();
});

// Choosing a date clears the date error
for (const select of sessionSelects) {
  select.addEventListener("change", checkSession);
}

// "Myself" / "Someone else": show the right fields and clear the error
function whoChanged() {
  showWhoFor();
  checkWho();
}
whoMe.addEventListener("change", whoChanged);
whoOther.addEventListener("change", whoChanged);

// Details and consent boxes: each one is checked when it changes.
// "change" fires when you leave a text field after typing in it, or when you tick or untick a box.
// A field that already shows an error is also checked while typing, so the error goes away as soon as it's fixed (otherwise it would vanish on the next click and move the page under the mouse).
const fieldIds = ["attendee-name", "attendee-email", "attendee-phone", "booker-name", "booker-email", "consent-privacy", "consent-attendee"];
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

// Any change: save it (the summary is only updated when Next is pressed)
form.addEventListener("input", function (event) {
  saveField(event.target);
});
form.addEventListener("change", function (event) {
  saveField(event.target);
});

// Links in the error summary: move to the field
for (const line of errorSummaryLines) {
  const link = line.querySelector("a");
  link.addEventListener("click", function (event) {
    event.preventDefault();
    // The link is "#attendee-email" – remove the # to get the field's id
    const field = document.getElementById(link.getAttribute("href").slice(1));
    // "Choose a date and time" links to the empty placeholder list, but once an event is chosen that event's own date list is the one showing, so focus goes there instead
    if (field.id === "session-placeholder" && currentSessionSelect() !== null) {
      currentSessionSelect().focus();
    } else {
      field.focus();
    }
  });
}


// -------------------------------------------------------------------------------------
// 9. Send booking – sends the form to the backend (POST /api/bookings) and shows its answer
//
// The form sends everything the backend needs (field names in the HTML):
//   lang, event, session (e.g. "yoga-0213" – the id the database saves), who ("me" / "other"), attendee_name, attendee_email (can be empty for "other"), attendee_phone, booker_name, booker_email (only for "other"), consent_privacy, consent_attendee (only for "other"), consent_news ("yes" or not sent)
// The backend answers:
//   201 – saved: show the confirmation
//   409 – this email has booked this date 3 times already: show "limit reached"
//   anything else (500), or no answer at all: show "Your booking couldn't be sent"
// -------------------------------------------------------------------------------------

// The booking was saved: hide the form and show the confirmation
function showConfirmation() {
  // "Thank you, [name]. We've sent a confirmation email to [email]." – to the booker if booking for someone else
  if (whoOther.checked) {
    document.getElementById("done-name").textContent = document.getElementById("booker-name").value.trim();
    document.getElementById("done-email").textContent = document.getElementById("booker-email").value.trim();
  } else {
    document.getElementById("done-name").textContent = document.getElementById("attendee-name").value.trim();
    document.getElementById("done-email").textContent = document.getElementById("attendee-email").value.trim();
  }
  // "We've also sent a copy to the person coming" – only if they gave an email address
  document.getElementById("done-copy").hidden = !whoOther.checked || document.getElementById("attendee-email").value.trim() === "";

  // Hide the form, mark every step as done, show the confirmation (the summary stays beside it)
  form.hidden = true;
  for (let i = 0; i < steps.length; i++) {
    markProgress(i, true, false);
  }
  // No more steps to explain
  document.querySelector(".booking-guide").hidden = true;
  summaryBox.hidden = false;
  doneSection.hidden = false;
  clearSavedFields();

  // Scroll to the confirmation's heading and move keyboard focus there
  const title = document.getElementById("done-title");
  title.scrollIntoView();
  title.focus({ preventScroll: true });
}

// Switches "Send booking" to "Sending…" (isSending true) and back (false).
// While sending it is switched off, so the booking can't be sent twice, and aria-busy tells screen readers it's working.
function setSending(isSending) {
  sendButton.disabled = isSending;
  sendButton.setAttribute("aria-busy", String(isSending));
  sendButton.querySelector(".btn__label").hidden = isSending;
  sendButton.querySelector(".btn__busy").hidden = !isSending;
}

// Shows one of the messages on step 3 ("limit reached" or "couldn't be sent") and moves keyboard focus to it
function showSendProblem(message) {
  doubleBooking.hidden = true;
  bookingLimit.hidden = true;
  sendFailed.hidden = true;
  message.hidden = false;
  message.scrollIntoView({ block: "center" });
  message.focus({ preventScroll: true });
}

form.addEventListener("submit", function (event) {
  // Stop the browser sending the form and reloading the page – this file decides what happens instead
  event.preventDefault();

  // Pressing Enter in a field also sends the form. Before step 3 it works like Next instead.
  if (currentStep !== 3) {
    next(currentStep);
    return;
  }

  // Safety check: step 1 and 2 were checked by Next, but check them again before sending.
  // If something is missing, go back to that step and show what's wrong.
  for (const number of [1, 2]) {
    if (!checkStep(number)) {
      goToStep(number, true);
      showErrorSummary();
      return;
    }
  }

  // Hide "couldn't be sent" from an earlier try, and show "Sending…" until the answer comes
  sendFailed.hidden = true;
  setSending(true);

  // Sends the form's fields as name=value pairs (what the backend reads), e.g. lang=en&session=yoga-0213&…
  // Switched-off fields (the booker's, when booking for yourself) aren't included
  fetch("/api/bookings", { method: "POST", body: new URLSearchParams(new FormData(form)) })
    .then(function (response) {
      // The answer came: the button goes back to "Send booking"
      setSending(false);
      if (response.status === 201) {
        showConfirmation();
      } else if (response.status === 409) {
        showSendProblem(bookingLimit);
      } else {
        showSendProblem(sendFailed);
      }
    })
    .catch(function () {
      // No answer at all (the backend isn't running, or no internet)
      setSending(false);
      showSendProblem(sendFailed);
    });
});

// Print or save as PDF (the browser's print window has "Save as PDF")
document.getElementById("print").addEventListener("click", function () {
  window.print();
});


// -------------------------------------------------------------------------------------
// 10. Start
// -------------------------------------------------------------------------------------

// An event from the link (Book on the events page or an event's page) replaces the one saved earlier.
// Returns true if it chose the event from the link, so the booking starts again at step 1.
function useEventFromLink(fromLink) {
  if (fromLink === null) {
    return false;
  }

  // The link doesn't matter if it's the same event or date as the one already chosen (otherwise reloading the page would always jump back to step 1)
  const saved = chosenSession();
  if (saved !== null && (fromLink === saved.value || fromLink === eventSelect.value)) {
    return false;
  }

  // The event part of the link: "yoga-0206" → "yoga"
  const kind = fromLink.split("-")[0];
  // Not an event on this page – ignore the link
  if (eventSelect.querySelector('option[value="' + kind + '"]') === null) {
    return false;
  }

  // Choose that event and show its dates
  eventSelect.value = kind;
  showSessionSelect();
  // From the events list the link has the exact date ("yoga-0206") – choose it (unless it's fully booked).
  // From an event's page it only has the event ("yoga") – the person chooses the date themselves.
  const select = currentSessionSelect();
  const exact = select.querySelector('option[value="' + fromLink + '"]:not([disabled])');
  if (exact !== null) {
    select.value = fromLink;
  } else {
    select.value = "";
  }
  // Save the choice, as if it was picked by hand
  saveField(eventSelect);
  saveField(select);
  return true;
}

// The event from the link, e.g. "yoga-0206" or "yoga" (null if there isn't one)
const fromLink = new URLSearchParams(window.location.search).get("event");

// How the page was opened: "navigate" (a link or the address bar), "reload" or "back_forward" (if the browser doesn't say, treat it as a fresh visit)
const navigation = performance.getEntriesByType("navigation")[0];
let howOpened = "navigate";
if (navigation !== undefined) {
  howOpened = navigation.type;
}

// Opening the page fresh with no event in the link ("Book now" in the header) starts an empty booking.
// Reloading the page or using the browser's back button keeps what was typed.
if (fromLink === null && howOpened === "navigate") {
  clearSavedFields();
}

// "Myself" / "Someone else" is always asked again when the page is opened from a link (it may be a different person this time).
// Reloading or going back keeps it.
if (howOpened === "navigate") {
  sessionStorage.removeItem("booking-who");
}

// Bring back anything typed earlier in this tab
restoreFields();
showSessionSelect();

// Start at the saved step when the page is reloaded or reached with the back button.
// Opened from a link it always starts at step 1, because "Myself" / "Someone else" was cleared above.
let startStep = 1;
// The saved step (null if nothing was saved yet)
const savedStep = sessionStorage.getItem("booking-step");
if (savedStep !== null) {
  startStep = Number(savedStep);
}
const linkChangedEvent = useEventFromLink(fromLink);
if (linkChangedEvent || howOpened === "navigate") {
  startStep = 1;
}

// Show the right fields, fill in the summary and show the starting step
showWhoFor();
updateSummary();
goToStep(startStep, false);
