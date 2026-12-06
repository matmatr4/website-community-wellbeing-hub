// =====================================================================================
// Cancel your booking – cancel-booking.js
// The page opened by the cancellation link in the confirmation email.
//   - "Yes, cancel booking" opens a warning pop-up, because cancelling can't be undone
//   - "Yes, cancel my booking" in the pop-up sends the cancellation to the backend (showing "Cancelling…" on the button meanwhile)
//   - when the answer comes, "Booking cancelled" (or "We couldn't cancel your booking", with Try again) replaces the question
//   - the link only carries a secret token; the booking's details and the cancellation go through the backend with it
//   - the page opens on "This link doesn't work"; the question only replaces it once the backend has sent the booking's details
//     (or "We couldn't load your booking" does, if the backend answered with an error or couldn't be reached)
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
// "We couldn't load your booking" box
const loadFailedBox = document.getElementById("cancel-load-failed");
// "We couldn't cancel your booking" box, and its "Try again" button
const cancelFailedBox = document.getElementById("cancel-failed");
const retryButton = document.getElementById("cancel-retry");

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
  loadFailedBox.hidden = true;
  cancelFailedBox.hidden = true;
  box.hidden = false;
  box.focus();
}


// -------------------------------------------------------------------------------------
// 3. Getting the booking's details from the backend
// The link only carries the token, so the page asks the backend which booking it belongs to.
// The backend looks the token up in the database and answers with the booking's details (200),
// 404 if there is no such booking (already cancelled, or the link was cut off), or 500 if something broke.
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

// Asks the backend for the booking that belongs to the token, in the page's language (the lang of <html>: pl, en or uk).
// The backend answers with the details as text ready to show, e.g.
// { "event": "Park yoga", "date": "Saturday 13 February", "time": "10:00–11:00", "place": "Park Szczytnicki",
//   "name": "Anna Kowalska", "email": "anna.kowalska@example.com", "reference": "WH-7K3M9P" }
function requestBooking() {
  fetch("/api/bookings/" + encodeURIComponent(token) + "?lang=" + document.documentElement.lang)
    .then(function (response) {
      // 200: a booking has this token, so read its details
      if (response.ok) {
        return response.json().then(function (booking) {
          bookingLoaded(booking);
        });
      }
      // 404: no booking has this token (wrong, already cancelled or cut-off link), so "This link doesn't work" stays
      if (response.status === 404) {
        return;
      }
      // Any other status (e.g. 500, the database is down): the link may be fine, so show "We couldn't load your booking"
      showAnswer(loadFailedBox);
    })
    .catch(function () {
      // No answer at all (no internet, or the server isn't running): also "We couldn't load your booking"
      showAnswer(loadFailedBox);
    });
}

// The details came back: put them in (the question and "Booking cancelled" use the same classes) and show the question instead of "This link doesn't work"
function bookingLoaded(booking) {
  fillDetails(booking);
  invalidBox.hidden = true;
  question.hidden = false;
}


// -------------------------------------------------------------------------------------
// 4. Sending the cancellation: DELETE /api/bookings/<token>
// The backend marks the booking as cancelled and answers 200, 404 if there is no such booking (e.g. already cancelled), or 500 if something broke
// -------------------------------------------------------------------------------------

// Switches "Yes, cancel my booking" to "Cancelling…" (isSending true) and back (false).
// While sending it is switched off, so the cancellation can't be sent twice, and aria-busy tells screen readers it's working.
function setSending(isSending) {
  confirmButton.disabled = isSending;
  confirmButton.setAttribute("aria-busy", String(isSending));
  confirmButton.querySelector(".btn__label").hidden = isSending;
  confirmButton.querySelector(".btn__busy").hidden = !isSending;
}

// Sends the cancellation, then closes the pop-up and shows the answer
function sendCancellation() {
  // "Cancelling…" until the answer comes
  setSending(true);
  fetch("/api/bookings/" + encodeURIComponent(token), { method: "DELETE" })
    .then(function (response) {
      // The answer came: the button goes back to its label (it is needed again for Try again), and the pop-up closes
      setSending(false);
      warning.close();
      if (response.ok) {
        // 200: cancelled
        showAnswer(doneBox);
      } else if (response.status === 404) {
        // 404: no booking with this token any more (e.g. it was cancelled in another tab)
        showAnswer(invalidBox);
      } else {
        // Any other status (e.g. 500): nothing changed, so "We couldn't cancel your booking", with Try again
        showAnswer(cancelFailedBox);
      }
    })
    .catch(function () {
      // No answer at all (no internet, or the server isn't running): also "We couldn't cancel your booking"
      setSending(false);
      warning.close();
      showAnswer(cancelFailedBox);
    });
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

// "Try again" (after cancelling failed) opens the warning again
retryButton.addEventListener("click", function () {
  warning.showModal();
});

// Get the booking's details as soon as the page opens
loadBooking();
