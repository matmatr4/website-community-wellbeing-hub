// The server for the Community Wellbeing Hub website
//   - shows the website itself (the frontend folder), so the pages and the requests come from the same address
//   - opens the database (database.js), which makes data/bookings.db if it doesn't exist yet
//   - connects the booking requests (/api/bookings…) to their functions in routes/bookings.js
// Start it with "npm start" (in the backend folder), then open http://localhost:3000

// Node's tool for joining folder names into one path
const path = require("path");
// Express: the package that turns this file into a web server
const express = require("express");
// The database from database.js (loading it also makes the data folder, the file and the table if they are missing)
const db = require("./database");
// The booking functions from routes/bookings.js (save, check, load, cancel), its a connection for this file to understand which method is meant
const bookings = require("./routes/bookings");

// Makes the server; every setting and request below is added to "app"
const app = express();
// The port the server listens on, so the site is at http://localhost:3000
const port = 3000;
// Where the website's files are on the computer: one folder up from backend (__dirname is backend), then into frontend.
// path.join turns ".../backend/../frontend" into ".../frontend" (Express refuses to send files from paths with ".." in them)
const frontendFolder = path.join(__dirname, "..", "frontend");


// -------------------------------------------------------------------------------------
// 1. Settings – run for every request, in this order
// -------------------------------------------------------------------------------------

// Sends files from the frontend folder by their address, e.g. /en/booking/ sends frontend/en/booking/index.html
// If there is no such file, the request moves on to the next part below
app.use(express.static(frontendFolder));

// Reads forms sent as name=value pairs (what booking.js will send) and puts their fields in request.body
app.use(express.urlencoded({ extended: false }));

// Demonstration delay: sending a booking (POST) or a cancellation (DELETE) waits 2 seconds before it is handled.
// On a local computer the answer is almost instant, so without it the "Sending…" and "Cancelling…" buttons can't be seen.
// Only these two are slowed down: the step 3 check and loading the cancel page (GET) stay fast. Remove this on a real site.
const demoDelay = 2000;
app.use("/api", function (request, response, next) {
  if (request.method === "POST" || request.method === "DELETE") {
    // next() passes the request on to its route; setTimeout runs it after demoDelay milliseconds
    setTimeout(next, demoDelay);
  } else {
    next();
  }
});


// -------------------------------------------------------------------------------------
// 2. Requests from the website (the API)
// -------------------------------------------------------------------------------------

// A booking form sent to /api/bookings (method POST) is handled by saveBooking in routes/bookings.js
app.post("/api/bookings", bookings.saveBooking);

// The double booking check (method GET) is handled by checkBooking in routes/bookings.js
app.get("/api/bookings/check", bookings.checkBooking);

// The next two have :token in the address – Express puts that part of the address in request.params.token.
// They come after /api/bookings/check, so "check" isn't taken for a token.

// A booking's details for the Cancel your booking page (method GET)
app.get("/api/bookings/:token", bookings.getBooking);

// Cancelling a booking (method DELETE)
app.delete("/api/bookings/:token", bookings.cancelBooking);


// -------------------------------------------------------------------------------------
// 3. Page not found – reached only when no file and no request above matched
// -------------------------------------------------------------------------------------

// Runs for any request that is still unanswered (request = what the browser asked for, response = what is sent back)
app.use(function (request, response) {
  // The English 404 page at the root, used unless the address is in one of the language folders
  let page = "/404.html";

  // Addresses in a language folder (e.g. /pl/…) get that language's 404 page
  if (request.path.startsWith("/pl/")) {
    page = "/pl/404.html";
  } else if (request.path.startsWith("/en/")) {
    page = "/en/404.html";
  } else if (request.path.startsWith("/uk/")) {
    page = "/uk/404.html";
  }

  // Sends the chosen 404 page with status 404 (not found), so browsers and search engines know the page doesn't exist
  response.status(404).sendFile(frontendFolder + page);
});


// -------------------------------------------------------------------------------------
// 4. Start
// -------------------------------------------------------------------------------------

// Starts the server on the port; the function runs once it is ready
app.listen(port, function () {
  // Shows the address in the terminal, so it can be clicked
  console.log("Server running: http://localhost:" + port);
});
