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
    ├── routes/
    │   └── bookings.js    saves bookings and checks for double bookings
    └── data/              holds bookings.db (made by the server, not uploaded to GitHub)
```

## What the backend does

1. **Shows the website.** The server sends the pages, styles and scripts from the `frontend` folder, so the whole site opens at http://localhost:3000. The `backend` folder itself can't be opened from the browser.
2. **Shows the 404 page in the right language.** A missing page under `/pl/`, `/en/` or `/uk/` gets that language's 404 page; any other missing address gets the English one.
3. **Creates the database.** When the server starts, it makes `backend/data/bookings.db` (an SQLite file) and its empty `bookings` table, if they don't exist yet. Deleting the file or the whole `data` folder is safe: both are made again on the next start.
4. **Saves bookings** sent from the booking page (`POST /api/bookings`). Each booking gets a reference (e.g. `WH-7K3M9P`) and a secret token for its future cancellation link.
5. **Checks for double bookings.** One email (as the attendee's or the booker's) can book the same date of an event up to 3 times:
   - on step 3 the booking page asks the server (`GET /api/bookings/check`) and shows a warning after 1 or 2 earlier bookings, or a "limit reached" message after 3
   - a 4th booking is refused (error 409) and not saved

Not done yet: the confirmation email with the cancellation link.

## How to run it

### What you need
- [Node.js](https://nodejs.org) version **22.13 or newer** (the LTS version is best). Check with `node -v`.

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
```
Then open **http://localhost:3000** in the browser.

To stop the server, press `Ctrl + C` in the terminal. After changing a file in `backend`, stop and start the server again; after changing a file in `frontend`, refreshing the browser is enough.

### Try a booking
1. Open http://localhost:3000/en/booking/ and book any event.
2. The confirmation appears, and the terminal shows `Booking saved: WH-… for …`.
3. Book the same date again with the same email: step 3 shows the double booking warning. After 3 bookings it shows that the limit is reached, and sending is refused.

### Look at the database
Open `backend/data/bookings.db` with an SQLite viewer, e.g. [DB Browser for SQLite](https://sqlitebrowser.org) or the SQLite Viewer extension in VS Code, to see the `bookings` table.

## Without the backend

The website also opens without the server, e.g. with the Live Server extension in VS Code: open the `frontend` folder (not the whole project) and click **Go Live**. Everything works except booking: without the server, sending a booking shows "Your booking couldn't be sent".

## Not uploaded to GitHub

Listed in `.gitignore`:
- `backend/node_modules/`: made again by `npm install`
- `backend/data/`: the database, which holds personal details and is made again by the server
- `.env`: for settings and secrets, if added later
