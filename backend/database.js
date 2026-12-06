// The database: one SQLite file, backend/data/bookings.db
//   - the data folder, the file and the bookings table are made the first time this runs, and again whenever they have been deleted
//   - uses Node's own SQLite, so nothing extra needs installing (Node 22.13 or newer)
// Other files use it with: const db = require("./database");

// Node's tool for working with files and folders
const fs = require("fs");
// Node's own SQLite (this one has to be written with "node:" in front)
const sqlite = require("node:sqlite");

// The folder and the file, written from this file's folder (__dirname is backend), so it works wherever the server is started from
const dataFolder = __dirname + "/data";
const databaseFile = dataFolder + "/bookings.db";

// Makes the data folder if it isn't there (SQLite can make a missing file, but not a missing folder)
if (!fs.existsSync(dataFolder)) {
  fs.mkdirSync(dataFolder);
}

// Opens the file, or makes a new empty one if it isn't there
const db = new sqlite.DatabaseSync(databaseFile);

// Makes the bookings table, unless it is already there (so saved bookings are kept)
db.exec(`
  CREATE TABLE IF NOT EXISTS bookings (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    reference      TEXT NOT NULL UNIQUE,
    token          TEXT NOT NULL UNIQUE,
    lang           TEXT NOT NULL,
    session        TEXT NOT NULL,
    who            TEXT NOT NULL,
    attendee_name  TEXT NOT NULL,
    attendee_email TEXT,
    attendee_phone TEXT,
    booker_name    TEXT,
    booker_email   TEXT,
    consent_news   INTEGER NOT NULL DEFAULT 0,
    created_at     TEXT NOT NULL DEFAULT (datetime('now')),
    cancelled_at   TEXT
  )
`);

// What each column holds:
//   id             number given to each booking by the database (1, 2, 3…)
//   reference      short code shown to the user and in the email, e.g. WH-7K3M9P
//   token          long random secret in the cancellation link (never shown anywhere else)
//   lang           language the booking was made in (pl, en, uk), so the email and links use it too
//   session        which session was booked, e.g. yoga-0213
//   who            "me" or "other" (booking for someone else)
//   attendee_...   the person coming; email and phone can be empty
//   booker_...     the person who booked for someone else; empty when who is "me"
//   consent_news   1 if they agreed to emails about future events, otherwise 0
//   created_at     when the booking was saved (UTC)
//   cancelled_at   when the booking was cancelled (UTC); empty (null) while the booking is still on

// Shows in the terminal where the database is
console.log("Database ready: " + databaseFile);

// Lets other files use the database
module.exports = db;
