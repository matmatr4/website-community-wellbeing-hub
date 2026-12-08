// Emails: the booking confirmation (with the cancellation link) and the cancellation confirmation
//   - sent to Ethereal (https://ethereal.email), a fake inbox for testing: nothing reaches a real person, and no email account is needed
//   - the test account is made by itself when the server starts (this needs an internet connection)
//   - after each email, the terminal shows a preview link: open it to see the email as it would arrive
//   - the emails are written in the language the booking was made in (pl, en or uk)
//   - each email also has a styled version (made by makeHtml from the same lines); email apps that can't show it show the plain text
// Other files use it with: const email = require("./email");

// Nodemailer: the package that sends emails
const nodemailer = require("nodemailer");
// Each session's event name, date, time and place, in each language (e.g. events["yoga-0213"]["en"].event is "Park yoga")
const events = require("./events.json");


// -------------------------------------------------------------------------------------
// 1. Settings
// -------------------------------------------------------------------------------------

// The website's address, used in the links in the emails (change it when the site is hosted)
const siteAddress = "http://localhost:3000";

// The folder names of the pages the emails link to, in each language
const cancelPage = { pl: "odwolaj-rezerwacje", en: "cancel-booking", uk: "skasuvaty-broniuvannia" };
const bookingPage = { pl: "rezerwacja", en: "booking", uk: "broniuvannia" };

// Who the emails are from
const sender = "Community Wellbeing Hub Wrocław <contact@wellbeinghub.example>";

// The hub's phone and email, for the last line of every email
const contactPhone = "+48 71 000 00 00";
const contactEmail = "contact@wellbeinghub.example";


// -------------------------------------------------------------------------------------
// 2. The words of the emails, in each language
// ({…} are filled in with the booking's details)
// -------------------------------------------------------------------------------------

const texts = {
  en: {
    bookedSubject: "Booking confirmed: {date}",
    cancelledSubject: "Booking cancelled: {date}",
    hello: "Hello {name},",
    booked: "Your booking is confirmed.",
    bookedForYou: "{booker} has booked this place for you.",
    cancelled: "Your booking has been cancelled. The place now goes to someone else.",
    event: "Event", date: "Date", time: "Time", place: "Place", bookedFor: "Booked for", reference: "Booking reference",
    cancelHow: "To cancel this booking, open this link:",
    bookAgain: "If you would like to book again:",
    cancelButton: "Cancel my booking",
    bookButton: "Book an event",
    questions: "If you have any questions, call us on {phone} or email {email}.",
    signature: "Community Wellbeing Hub Wrocław"
  },
  pl: {
    bookedSubject: "Rezerwacja potwierdzona: {date}",
    cancelledSubject: "Rezerwacja odwołana: {date}",
    hello: "Dzień dobry, {name},",
    booked: "Twoja rezerwacja jest potwierdzona.",
    bookedForYou: "{booker} zarezerwował(a) dla Ciebie to miejsce.",
    cancelled: "Twoja rezerwacja została odwołana. Miejsce dostanie teraz ktoś inny.",
    event: "Wydarzenie", date: "Data", time: "Godzina", place: "Miejsce", bookedFor: "Rezerwacja dla", reference: "Numer rezerwacji",
    cancelHow: "Aby odwołać tę rezerwację, otwórz ten link:",
    bookAgain: "Jeśli chcesz zarezerwować ponownie:",
    cancelButton: "Odwołaj rezerwację",
    bookButton: "Zarezerwuj wydarzenie",
    questions: "Jeśli masz pytania, zadzwoń pod numer {phone} lub napisz na {email}.",
    signature: "Community Wellbeing Hub Wrocław"
  },
  uk: {
    bookedSubject: "Бронювання підтверджено: {date}",
    cancelledSubject: "Бронювання скасовано: {date}",
    hello: "Вітаємо, {name}!",
    booked: "Ваше бронювання підтверджено.",
    bookedForYou: "{booker} забронював(-ла) для вас це місце.",
    cancelled: "Ваше бронювання скасовано. Тепер це місце отримає хтось інший.",
    event: "Захід", date: "Дата", time: "Час", place: "Місце", bookedFor: "Бронювання для", reference: "Номер бронювання",
    cancelHow: "Щоб скасувати це бронювання, відкрийте це посилання:",
    bookAgain: "Якщо бажаєте забронювати знову:",
    cancelButton: "Скасувати бронювання",
    bookButton: "Забронювати захід",
    questions: "Якщо у вас є запитання, зателефонуйте нам за номером {phone} або напишіть на {email}.",
    signature: "Community Wellbeing Hub Wrocław"
  }
};


// -------------------------------------------------------------------------------------
// 3. Connecting to Ethereal – once, when the server starts
// -------------------------------------------------------------------------------------

// What sends the emails; stays null until the Ethereal account is ready (or if it couldn't be made)
let transporter = null;

// Makes a new Ethereal test account, then connects to it
nodemailer.createTestAccount()
  .then(function (account) {
    transporter = nodemailer.createTransport({
      host: account.smtp.host,
      port: account.smtp.port,
      secure: account.smtp.secure,
      auth: { user: account.user, pass: account.pass }
    });
    console.log("Email ready: Ethereal test inbox " + account.user);
  })
  .catch(function (error) {
    // No internet, or Ethereal is down: the server still runs, but emails fail until it is restarted
    console.error("Email not ready: " + error.message);
  });


// -------------------------------------------------------------------------------------
// 4. Helpers
// -------------------------------------------------------------------------------------

// Sends one email (the plain text and the styled version), and shows its preview link in the terminal.
// Gives back a promise: it fails (and the caller's catch runs) if the email couldn't be sent.
function sendEmail(to, subject, text, html) {
  if (transporter === null) {
    return Promise.reject(new Error("the Ethereal test inbox isn't ready"));
  }
  return transporter.sendMail({ from: sender, to: to, subject: subject, text: text, html: html })
    .then(function (info) {
      console.log("Email sent to " + to + ": " + nodemailer.getTestMessageUrl(info));
    });
}

// The lines with the booking's details, in the booking's language
function detailLines(booking, t, session) {
  return [
    t.event + ": " + session.event,
    t.date + ": " + session.date,
    t.time + ": " + session.time,
    t.place + ": " + session.place,
    t.bookedFor + ": " + booking.attendee_name,
    t.reference + ": " + booking.reference
  ];
}

// The last lines of every email
function endLines(t) {
  return [
    "",
    t.questions.replace("{phone}", contactPhone).replace("{email}", contactEmail),
    "",
    t.signature
  ];
}

// Who gets the email, and the name to greet them with:
//   - booking for yourself: the attendee
//   - booking for someone else: the booker, and the attendee too if they gave an email
function recipients(booking) {
  const people = [];
  if (booking.who === "other") {
    people.push({ email: booking.booker_email, name: booking.booker_name, isCopy: false });
    if (booking.attendee_email !== null) {
      people.push({ email: booking.attendee_email, name: booking.attendee_name, isCopy: true });
    }
  } else {
    people.push({ email: booking.attendee_email, name: booking.attendee_name, isCopy: false });
  }
  return people;
}

// Makes text safe to put into HTML: a name typed as <b>Anna</b> is shown as typed, never turned into HTML
function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// The styled version of an email, made from the same lines as the plain text, in the site's colours.
// Email apps ignore CSS files, so every style is written on its element (style="…").
// Each line becomes a paragraph, except:
//   - a detail line like "Event: Park yoga" shows the label in grey and the value in bold
//   - the link line becomes a button with buttonText on it (the link is also written out under it)
function makeHtml(lines, buttonText) {
  let content = "";
  for (const line of lines) {
    if (line === "") {
      // Empty lines are only spacing in the plain text; paragraphs already have space between them
      continue;
    }
    if (line.startsWith("http")) {
      content = content +
        '<p><a href="' + line + '" style="display:inline-block;padding:12px 24px;background-color:#F5B700;color:#0B3C5D;font-weight:bold;text-decoration:none;border:2px solid #0B3C5D;border-radius:8px;">' + escapeHtml(buttonText) + '</a></p>' +
        '<p style="font-size:14px;color:#4A6275;word-break:break-all;">' + line + '</p>';
    } else if (line.includes(": ")) {
      // Split "Event: Park yoga" at the first ": " into the label and the value
      const label = line.slice(0, line.indexOf(": "));
      const value = line.slice(line.indexOf(": ") + 2);
      content = content + '<p style="margin:4px 0;"><span style="color:#4A6275;">' + escapeHtml(label) + ':</span> <strong>' + escapeHtml(value) + '</strong></p>';
    } else {
      content = content + '<p>' + escapeHtml(line) + '</p>';
    }
  }

  // A white card on a pale blue background, with a dark blue bar on top
  return '<div style="background-color:#E3F0FA;padding:24px 12px;">' +
    '<div style="max-width:560px;margin:0 auto;background-color:#FFFFFF;border:1px solid #C9D6E2;border-radius:8px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;color:#0B3C5D;">' +
    '<div style="background-color:#0B3C5D;color:#FFFFFF;padding:16px 24px;font-size:20px;font-weight:bold;border-radius:8px 8px 0 0;">Community Wellbeing Hub Wrocław</div>' +
    '<div style="padding:8px 24px 24px;">' + content + '</div>' +
    '</div></div>';
}


// -------------------------------------------------------------------------------------
// 5. The two emails (booking is one row from the database)
// "async" makes each function give back a promise: if anything inside breaks (e.g. an unknown session),
// the promise fails and the caller's catch runs, instead of breaking the request
// -------------------------------------------------------------------------------------

// The booking confirmation, with the link to cancel
async function sendBookingEmail(booking) {
  const t = texts[booking.lang];
  const session = events[booking.session][booking.lang];
  const cancelLink = siteAddress + "/" + booking.lang + "/" + cancelPage[booking.lang] + "/?token=" + booking.token;
  // The subject only has the date: the event's name could show what kind of event it is on a lock screen or in a shared inbox
  const subject = t.bookedSubject.replace("{date}", session.date);

  // One email per person; Promise.all waits for all of them, and fails if any of them fails
  const sending = [];
  for (const person of recipients(booking)) {
    let lines = [t.hello.replace("{name}", person.name), ""];
    // The attendee's copy says who booked for them
    if (person.isCopy) {
      lines.push(t.bookedForYou.replace("{booker}", booking.booker_name));
    } else {
      lines.push(t.booked);
    }
    lines.push("");
    lines = lines.concat(detailLines(booking, t, session));
    lines.push("", t.cancelHow, cancelLink);
    lines = lines.concat(endLines(t));
    // The same lines, styled, with a "Cancel my booking" button
    const html = makeHtml(lines, t.cancelButton);
    sending.push(sendEmail(person.email, subject, lines.join("\n"), html));
  }
  return Promise.all(sending);
}

// The cancellation confirmation, with a link to book again
async function sendCancelledEmail(booking) {
  const t = texts[booking.lang];
  const session = events[booking.session][booking.lang];
  const bookingLink = siteAddress + "/" + booking.lang + "/" + bookingPage[booking.lang] + "/";
  // Only the date in the subject, the same as in the booking email
  const subject = t.cancelledSubject.replace("{date}", session.date);

  const sending = [];
  for (const person of recipients(booking)) {
    let lines = [t.hello.replace("{name}", person.name), "", t.cancelled, ""];
    lines = lines.concat(detailLines(booking, t, session));
    lines.push("", t.bookAgain, bookingLink);
    lines = lines.concat(endLines(t));
    // The same lines, styled, with a "Book an event" button
    const html = makeHtml(lines, t.bookButton);
    sending.push(sendEmail(person.email, subject, lines.join("\n"), html));
  }
  return Promise.all(sending);
}

// Lets other files use the two emails
module.exports = { sendBookingEmail: sendBookingEmail, sendCancelledEmail: sendCancelledEmail };
