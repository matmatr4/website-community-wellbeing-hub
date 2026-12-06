// Everything about bookings (all connected in server.js):
//   saveBooking    POST   /api/bookings          save a booking, then send the confirmation email
//   checkBooking   GET    /api/bookings/check    how many times an email has booked a session (step 3 warning)
//   getBooking     GET    /api/bookings/:token   a booking's details, for the Cancel your booking page
//   cancelBooking  DELETE /api/bookings/:token   cancel a booking, then send the cancellation email
// :token is the booking's secret from the cancellation link. Cancelled bookings are kept in the database (cancelled_at is set),
// but they no longer count anywhere and their link stops working.

// Node's tool for making random values that can't be guessed
const crypto = require("crypto");
// The database from database.js (".." because this file is one folder down, in routes)
const db = require("../database");
// The two emails, from email.js
const email = require("../email");
// Each session's event name, date, time and place, in each language
const events = require("../events.json");


// -------------------------------------------------------------------------------------
// 1. Settings
// -------------------------------------------------------------------------------------

// The letters and numbers a reference can use: no I, L, O, 0 or 1, because they are easy to mix up
const referenceCharacters = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

// How many bookings of the same session one email can have; the next one is refused
const maxBookingsPerEmail = 3;


// -------------------------------------------------------------------------------------
// 2. Helpers
// -------------------------------------------------------------------------------------

// Gives a field's value without spaces at the start and end, or "" if the field wasn't sent
function readField(body, name) {
  if (body[name] === undefined) {
    return "";
  }
  return String(body[name]).trim();
}

// Makes a reference like WH-7K3M9P that no other booking has
function makeReference() {
  let reference = "";
  let alreadyUsed = true;

  // Tries again in the (very rare) case that the reference is already in the database
  while (alreadyUsed) {
    reference = "WH-";
    for (let i = 0; i < 6; i++) {
      // A random position in referenceCharacters (crypto, so it can't be predicted)
      reference = reference + referenceCharacters[crypto.randomInt(referenceCharacters.length)];
    }
    const found = db.prepare("SELECT id FROM bookings WHERE reference = ?").get(reference);
    alreadyUsed = found !== undefined;
  }

  return reference;
}

// Makes the secret for the cancellation link: 32 random bytes written as 64 letters and numbers
function makeToken() {
  return crypto.randomBytes(32).toString("hex");
}

// Counts the bookings of a session (not cancelled) where this email is the attendee's or the booker's (lower() ignores capital letters)
function countBookings(session, emailAddress) {
  const result = db.prepare(`
    SELECT COUNT(*) AS total FROM bookings
    WHERE session = ? AND cancelled_at IS NULL AND (lower(attendee_email) = lower(?) OR lower(booker_email) = lower(?))
  `).get(session, emailAddress, emailAddress);
  return result.total;
}

// Finds a booking that isn't cancelled by its token; gives undefined if there is none
function findBooking(token) {
  return db.prepare("SELECT * FROM bookings WHERE token = ? AND cancelled_at IS NULL").get(token);
}


// -------------------------------------------------------------------------------------
// 3. Saving a booking: POST /api/bookings
//   1. reads the booking form's fields
//   2. checks how many times the attendee's or the booker's email has already booked this session:
//      it is still saved after 1 or 2 earlier bookings (the booking page warns about it), but refused after 3
//   3. makes the booking's reference (in the email and on the cancel page) and token (the secret for the cancellation link)
//   4. saves the booking and answers 201; 409 if the limit is reached; 500 if any step broke (nothing is saved then)
//   5. then sends the confirmation email. The answer doesn't wait for it: if the email fails, only the terminal shows it
//      (the page tells people to contact the hub if no email arrives)
// The fields are not checked again here: the checks happen in the browser (booking.js).
// A real site would check them here too, because anyone can send a request without the website.
// -------------------------------------------------------------------------------------

function saveBooking(request, response) {
  // If any line inside try breaks, the rest of try is skipped and catch (at the bottom) runs instead
  try {
    // Uncomment this to test the 500 error page (the booking is not saved, and the terminal shows the error)
    //throw new Error("test 500");
    // The form's fields (request.body is empty if nothing was sent)
    let body = request.body;
    if (body === undefined) {
      body = {};
    }

    const lang = readField(body, "lang");
    const session = readField(body, "session");
    const who = readField(body, "who");
    const attendeeName = readField(body, "attendee_name");
    const attendeeEmail = readField(body, "attendee_email");
    const attendeePhone = readField(body, "attendee_phone");
    const bookerName = readField(body, "booker_name");
    const bookerEmail = readField(body, "booker_email");
    const consentNews = readField(body, "consent_news");

    // When booking for yourself, the booker fields stay empty (null) in the database
    let savedBookerName = null;
    let savedBookerEmail = null;
    if (who === "other") {
      savedBookerName = bookerName;
      savedBookerEmail = bookerEmail;
    }
    // An empty attendee email is saved as empty (null), not as ""
    let savedAttendeeEmail = null;
    if (attendeeEmail !== "") {
      savedAttendeeEmail = attendeeEmail;
    }
    // 1 if they ticked "send me news about future events", otherwise 0
    let savedConsentNews = 0;
    if (consentNews === "yes") {
      savedConsentNews = 1;
    }

    // ---- Double booking check: how many times have the attendee's and the booker's email already booked this session? ----
    //   - 1 or 2 earlier bookings: the booking is still saved (the user was warned on step 3), and it is shown in the terminal
    //   - 3 earlier bookings (maxBookingsPerEmail): the booking is refused with error 409 (conflict) and nothing is saved

    // 1. The attendee's email (if they gave one)
    if (savedAttendeeEmail !== null) {
      const attendeeCount = countBookings(session, savedAttendeeEmail);

      if (attendeeCount >= maxBookingsPerEmail) {
        console.log("Booking refused: " + savedAttendeeEmail + " already has " + attendeeCount + " bookings for " + session);
        response.sendStatus(409);
        return;
      }
      if (attendeeCount > 0) {
        console.log("Double booking: " + savedAttendeeEmail + " already has " + attendeeCount + " booking(s) for " + session);
      }
    }

    // 2. The booker's email (only when booking for someone else)
    if (savedBookerEmail !== null && savedBookerEmail !== "") {
      const bookerCount = countBookings(session, savedBookerEmail);

      if (bookerCount >= maxBookingsPerEmail) {
        console.log("Booking refused: " + savedBookerEmail + " already has " + bookerCount + " bookings for " + session);
        response.sendStatus(409);
        return;
      }
      if (bookerCount > 0) {
        console.log("Double booking: " + savedBookerEmail + " already has " + bookerCount + " booking(s) for " + session);
      }
    }

    // ---- Save the booking ----
    const reference = makeReference();
    const token = makeToken();

    // Each ? is filled with the value in the same position below.
    // The values are never written into the SQL text itself, so nothing typed in the form can be run as SQL.
    db.prepare(`
      INSERT INTO bookings (reference, token, lang, session, who, attendee_name, attendee_email, attendee_phone, booker_name, booker_email, consent_news)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(reference, token, lang, session, who, attendeeName, savedAttendeeEmail, attendeePhone, savedBookerName, savedBookerEmail, savedConsentNews);

    // Shows the new booking in the terminal
    console.log("Booking saved: " + reference + " for " + session);

    // The booking just saved, as one row (the email needs all its details)
    const booking = db.prepare("SELECT * FROM bookings WHERE token = ?").get(token);

    // Saved: answer 201 (created)
    response.sendStatus(201);

    // ---- Then send the confirmation email ----
    // The answer above doesn't wait for the email. If sending fails, only the terminal shows it
    email.sendBookingEmail(booking).catch(function (error) {
      console.error("Booking email not sent: " + error.message);
    });
  } catch (error) {
    // Something broke before or while saving: show why in the terminal
    console.error("Booking not saved: " + error.message);
    // and answer with error 500 (server error)
    response.sendStatus(500);
  }
}


// -------------------------------------------------------------------------------------
// 4. Checking for a double booking before sending: GET /api/bookings/check?session=…&attendee_email=…&booker_email=…
// Asked by booking.js on step 3, so the page can warn before the booking is sent.
// Answers how many bookings of the session the attendee's or the booker's email already has (the higher of the two),
// and whether the limit is reached, e.g. { "bookings": 1, "limitReached": false }
// -------------------------------------------------------------------------------------

function checkBooking(request, response) {
  try {
    // The values from the address after "?" (request.query)
    const session = readField(request.query, "session");
    const attendeeEmail = readField(request.query, "attendee_email");
    const bookerEmail = readField(request.query, "booker_email");

    // 1. The attendee's email (if given)
    let attendeeCount = 0;
    if (attendeeEmail !== "") {
      attendeeCount = countBookings(session, attendeeEmail);
    }

    // 2. The booker's email (if given)
    let bookerCount = 0;
    if (bookerEmail !== "") {
      bookerCount = countBookings(session, bookerEmail);
    }

    // The higher of the two, so a match on either email counts
    let bookings = attendeeCount;
    if (bookerCount > bookings) {
      bookings = bookerCount;
    }

    response.json({ bookings: bookings, limitReached: bookings >= maxBookingsPerEmail });
  } catch (error) {
    console.error("Booking check failed: " + error.message);
    response.sendStatus(500);
  }
}


// -------------------------------------------------------------------------------------
// 5. A booking's details for the Cancel your booking page: GET /api/bookings/:token?lang=en
// Answers e.g. { "event": "Park yoga", "date": "Saturday 13 February", "time": "10:00–11:00", "place": "Park Szczytnicki",
//                "name": "Anna Kowalska", "email": "anna@example.com", "reference": "WH-7K3M9P" }
// in the page's language (lang), 404 if there is no booking with this token (or it is cancelled), 500 if something broke
// -------------------------------------------------------------------------------------

function getBooking(request, response) {
  try {
    // The token from the address (request.params.token is the part in place of :token)
    const booking = findBooking(request.params.token);
    if (booking === undefined) {
      response.sendStatus(404);
      return;
    }

    // The page's language; if it is missing or wrong, the language the booking was made in
    let lang = readField(request.query, "lang");
    if (lang !== "pl" && lang !== "en" && lang !== "uk") {
      lang = booking.lang;
    }
    const session = events[booking.session][lang];

    // The email the booking belongs to: the booker's when booking for someone else, otherwise the attendee's
    let contactEmail = booking.attendee_email;
    if (booking.who === "other") {
      contactEmail = booking.booker_email;
    }

    response.json({
      event: session.event,
      date: session.date,
      time: session.time,
      place: session.place,
      name: booking.attendee_name,
      email: contactEmail,
      reference: booking.reference
    });
  } catch (error) {
    console.error("Booking not loaded: " + error.message);
    response.sendStatus(500);
  }
}


// -------------------------------------------------------------------------------------
// 6. Cancelling: DELETE /api/bookings/:token
// Marks the booking as cancelled (it stays in the database), answers 200, then sends the cancellation email.
// 404 if there is no booking with this token (or it is already cancelled), 500 if something broke (nothing is changed then)
// -------------------------------------------------------------------------------------

function cancelBooking(request, response) {
  try {
    const booking = findBooking(request.params.token);
    if (booking === undefined) {
      response.sendStatus(404);
      return;
    }

    // Writes the date and time it was cancelled
    db.prepare("UPDATE bookings SET cancelled_at = datetime('now') WHERE id = ?").run(booking.id);
    console.log("Booking cancelled: " + booking.reference);

    // Cancelled: answer 200 (OK)
    response.sendStatus(200);

    // After answering, the cancellation email. If it fails the booking is still cancelled; the terminal shows why.
    email.sendCancelledEmail(booking).catch(function (error) {
      console.error("Cancellation email not sent: " + error.message);
    });
  } catch (error) {
    console.error("Booking not cancelled: " + error.message);
    response.sendStatus(500);
  }
}


// Lets server.js use these functions
module.exports = {
  saveBooking: saveBooking,
  checkBooking: checkBooking,
  getBooking: getBooking,
  cancelBooking: cancelBooking
};
