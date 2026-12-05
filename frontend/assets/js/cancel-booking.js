// =====================================================================================
// Cancel your booking – cancel-booking.js
// The page opened by the cancellation link in the confirmation email.
//   - "Yes, cancel booking" opens a warning pop-up, because cancelling can't be undone
//   - "Yes, cancel my booking" in the pop-up sends the cancellation (to the backend, once it exists)
//   - when the answer comes, "Booking cancelled" replaces the question
//   - the link only carries a secret token; the booking's details and the cancellation go through the backend with it
//   - the page opens on "This link doesn't work"; the question only replaces it once the backend has sent the booking's details
// All the words are in the HTML (one page per language); this file only shows, hides and moves focus.
// =====================================================================================


// -------------------------------------------------------------------------------------
// 1. Parts of the page this file uses
// -------------------------------------------------------------------------------------

// The box with the question and the booking's details
const question = document.getElementById("cancel-question");
// "Yes, cancel booking" – opens the warning
const yesButton = document.getElementById("cancel-yes");
// The warning pop-up
const warning = document.getElementById("cancel-warning");
// "Yes, cancel my booking" in the warning – sends the cancellation
const confirmButton = document.getElementById("cancel-confirm");
// "Booking cancelled" box
const doneBox = document.getElementById("cancel-done");
// "This link doesn't work" box
const invalidBox = document.getElementById("cancel-invalid");

// The secret key (token) for the booking, taken from the link in the email: /en/cancel-booking/?token=f3a9c1…
// It is null if the link has no token in it.
const token = new URLSearchParams(location.search).get("token");


// -------------------------------------------------------------------------------------
// 2. Showing the answer
// -------------------------------------------------------------------------------------

// Replaces the question with one of the answer boxes and moves keyboard focus to it, so screen readers read it out
function showAnswer(box) {
  question.hidden = true;
  doneBox.hidden = true;
  invalidBox.hidden = true;
  box.hidden = false;
  box.focus();
}


// -------------------------------------------------------------------------------------
// 3. Getting the booking's details from the backend
// The link only carries the token, so the page asks the backend which booking it belongs to.
// The backend looks the token up in the database and answers with the booking's details,
// or with an error if there is no such booking (already cancelled, or the link was cut off).
// For now there is no backend: the PLACEHOLDER in requestBooking marks where the request goes, so "This link doesn't work" stays on the page.
// -------------------------------------------------------------------------------------

// Puts each detail of the booking into every element with the matching class (show-event, show-date, …).
// textContent is used, not innerHTML, so whatever is in the database is shown as plain text and never run as code.
function fillDetails(booking) {
  const details = {
    "show-event": booking.event,
    "show-date": booking.date,
    "show-time": booking.time,
    "show-place": booking.place,
    "show-name": booking.name,
    "show-email": booking.email,
    "show-reference": booking.reference
  };
  for (const className in details) {
    const elements = document.querySelectorAll("." + className);
    for (let i = 0; i < elements.length; i++) {
      elements[i].textContent = details[className];
    }
  }
}

// Runs when the page opens. A link without a token can't belong to any booking, so "This link doesn't work" (already shown) stays.
function loadBooking() {
  if (token !== null) {
    requestBooking();
  }
}

// Asks the backend for the booking that belongs to the token
function requestBooking() {
  // ========================= PLACEHOLDER: request to the backend =========================
  // fetch("/api/bookings/" + encodeURIComponent(token))
  //   .then(function (response) {
  //     // 200: a booking has this token, so read its details
  //     if (response.ok) {
  //       return response.json().then(function (booking) { bookingLoaded(booking); });
  //     }
  //     // 404: no booking has this token (wrong, already cancelled or cut-off link), so "This link doesn't work" stays
  //     if (response.status === 404) {
  //       return;
  //     }
  //     // Any other status (e.g. 500, the database is down): the link may be fine, so show the general error
  //     showRequestError();
  //   })
  //   // No answer at all (no internet, or the server can't be reached): also the general error
  //   .catch(function () { showRequestError(); });
  //
  // showRequestError() is not built yet. It would show a box like
  // "Something went wrong while getting your booking's details. Please try again in a few minutes, or call us on … / email …",
  // because in these cases the link itself may still be right.
  //
  // The backend answers with the details as text ready to show in the page's language, e.g.
  // { "event": "Park yoga", "date": "Saturday 13 February", "time": "10:00–11:00", "place": "Park Szczytnicki",
  //   "name": "Anna Kowalska", "email": "anna.kowalska@example.com", "reference": "WH-7K3M9P" }
  // ======================================================================================
}

// The details came back: put them in (the question and "Booking cancelled" use the same classes) and show the question instead of "This link doesn't work"
function bookingLoaded(booking) {
  fillDetails(booking);
  invalidBox.hidden = true;
  question.hidden = false;
}


// -------------------------------------------------------------------------------------
// 4. Sending the cancellation
// For now there is no backend: the PLACEHOLDER in sendCancellation marks where the request goes.
// -------------------------------------------------------------------------------------

// Sends the cancellation and waits for the answer
function sendCancellation() {
  // ========================= PLACEHOLDER: request to the backend =========================
  // fetch("/cancel/" + encodeURIComponent(token), { method: "POST" })
  //   .then(function (response) { cancellationAnswered(); });
  //
  // Checking the backend's answer, and what to show if the booking couldn't be cancelled, are added together with the backend.
  // Until then, the line below stands in for the answer (it moves into .then above).
  // ======================================================================================
  cancellationAnswered();
}

// The backend answered: close the pop-up and show "Booking cancelled"
function cancellationAnswered() {
  warning.close();
  showAnswer(doneBox);
}


// -------------------------------------------------------------------------------------
// 5. Buttons, and loading the booking when the page opens
// -------------------------------------------------------------------------------------

// "Yes, cancel booking" opens the warning (Escape or "No, go back" closes it again, and focus returns to this button)
yesButton.addEventListener("click", function () {
  warning.showModal();
});

// "Yes, cancel my booking" sends the cancellation (the pop-up closes when the answer comes)
confirmButton.addEventListener("click", sendCancellation);

// Get the booking's details as soon as the page opens
loadBooking();
