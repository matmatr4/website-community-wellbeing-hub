# website-community-wellbeing-hub
Fully functional website for a launching local Community Wellbeing Hub with event booking, all service directory, designed using Human-Centred Design as part of the Coventry University 505IT module

## Project structure

```
website-community-wellbeing-hub/
├── frontend/              the website: HTML pages in pl/, en/ and uk/, styles and scripts in assets/
│   ├── 404.html           page-not-found pages (also en/404.html, pl/404.html, uk/404.html)
│   ├── sitemap.xml        SEO files: sitemap.xml, robots.txt, llms.txt, .htaccess, site.webmanifest, favicon.ico
│   └── ...
└── backend/               the server
    ├── package.json       the packages the server needs and the "npm start" command
    ├── server.js          starts the server, shows the website and the 404 pages, connects the requests to the routes
    ├── database.js        creates the SQLite database and the bookings table
    ├── email.js           sends the booking and cancellation emails (Ethereal test inbox)
    ├── events.json        each session's event name, date, time and place in pl/en/uk, for the emails and the cancel page
    ├── routes/
    │   └── bookings.js    saves, checks, loads and cancels bookings
    └── data/              holds bookings.db (made by the server, not uploaded to GitHub)
```

## What the backend does

1. **Shows the website.** The server sends the pages, styles and scripts from the `frontend` folder, so the whole site opens at http://localhost:3000. The `backend` folder itself can't be opened from the browser.
2. **Shows the 404 page in the right language.** A missing page under `/pl/`, `/en/` or `/uk/` gets that language's 404 page; any other missing address gets the English one.
3. **Creates the database.** When the server starts, it makes `backend/data/bookings.db` (an SQLite file) and its empty `bookings` table, if they don't exist yet. Deleting the file or the whole `data` folder is safe: both are made again on the next start.
4. **Saves bookings** sent from the booking page (`POST /api/bookings`). Each booking gets a reference (e.g. `WH-7K3M9P`) and a secret token for its cancellation link.
5. **Checks for double bookings.** One email (as the attendee's or the booker's) can book the same date of an event up to 3 times:
   - on step 3 the booking page asks the server (`GET /api/bookings/check`) and shows a warning after 1 or 2 earlier bookings, or a "limit reached" message after 3
   - a 4th booking is refused (error 409) and not saved

6. **Sends the confirmation email** after saving, in the language the booking was made in, with a link to cancel. It goes to the person booking, and a copy to the person coming if they gave an email. The server answers as soon as the booking is saved and sends the email after that, so a failed email only shows in the terminal; the confirmation on the page says to contact the hub if the email doesn't arrive within a few minutes.
7. **Cancels bookings** from the link in the email (`/en/cancel-booking/?token=…`):
   - the page loads the booking's details (`GET /api/bookings/:token`); a wrong or used link shows "This link doesn't work", a server error shows "We couldn't load your booking"
   - cancelling (`DELETE /api/bookings/:token`) marks the booking as cancelled in the database (`cancelled_at`); it no longer counts and its link stops working
   - a cancellation email is sent after that, in the same way; if cancelling itself fails, the page says so and offers "Try again"

## What the terminal shows

| Message | When |
|---|---|
| `Database ready: …/bookings.db` | the server starts |
| `Server running: http://localhost:3000` | the server starts |
| `Email ready: Ethereal test inbox …` / `Email not ready: …` | the test inbox was (or wasn't) created |
| `Booking saved: WH-… for <session>` | a booking was saved |
| `Double booking: <email> already has 1 booking(s) for <session>` | saved, but the email had booked this date before |
| `Booking refused: <email> already has 3 bookings for <session>` | the 4th booking was refused (409) |
| `Email sent to <email>: https://ethereal.email/message/…` | an email was sent; open the link to read it |
| `Booking cancelled: WH-…` | a booking was cancelled |
| `Booking email not sent: …` / `Cancellation email not sent: …` | the email failed (the booking or cancellation itself still worked) |
| `Booking not saved` / `Booking check failed` / `Booking not loaded` / `Booking not cancelled: …` | a server error (500) |

## Emails: Ethereal (test inbox)

The emails are sent to [Ethereal](https://ethereal.email), a fake inbox made for testing: nothing reaches a real person, and no email account is needed. The server creates a test account by itself when it starts, so it needs an internet connection.

After each email, the terminal shows a **preview link**. Open it in the browser to read the email, and use the cancellation link inside it.

## How to run it

### What you need
- [Node.js](https://nodejs.org) version **22.13 or newer** (the LTS version is best). Check with `node -v`.
- An internet connection (for the Ethereal test inbox).

### First time only
```bash
cd backend
npm install
```
This downloads the packages listed in `package.json` into `backend/node_modules/`.

### Start the server
```bash
cd backend
npm start
```
The terminal shows:
```
Database ready: …/backend/data/bookings.db
Server running: http://localhost:3000
Email ready: Ethereal test inbox …@ethereal.email
```
Then open **http://localhost:3000** in the browser.

To stop the server, press `Ctrl + C` in the terminal. After changing a file in `backend`, stop and start the server again; after changing a file in `frontend`, refreshing the browser is enough.

### Try a booking
1. Open http://localhost:3000/en/booking/ and book any event.
2. The confirmation appears, and the terminal shows `Booking saved: WH-… for …` and `Email sent to …: https://ethereal.email/message/…`.
3. Open that preview link to read the email, then open the cancellation link in it to cancel the booking.
4. Book the same date again with the same email: step 3 shows the double booking warning. After 3 bookings it shows that the limit is reached, and sending is refused.

### Look at the database
Open `backend/data/bookings.db` with an SQLite viewer, e.g. [DB Browser for SQLite](https://sqlitebrowser.org) or the SQLite Viewer extension in VS Code, to see the `bookings` table.

## Without the backend

The website also opens without the server, e.g. with the Live Server extension in VS Code: open the `frontend` folder (not the whole project) and click **Go Live**. Everything works except booking: without the server, sending a booking shows "Your booking couldn't be sent".

## Not uploaded to GitHub

Listed in `.gitignore`:
- `backend/node_modules/`: made again by `npm install`
- `backend/data/`: the database, which holds personal details and is made again by the server
- `.env`: for settings and secrets, if added later
