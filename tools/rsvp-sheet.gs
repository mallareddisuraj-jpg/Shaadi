/**
 * RSVP replies from the wedding site, one row each, into this Google Sheet.
 *
 * Works in an existing Google Sheet: replies go to their own tab, named by TAB below (made on the first reply if missing),
 * and no other tab is touched.
 *
 * Set up once:
 * 1. Open the Google Sheet. Extensions > Apps Script. If the editor already has code, add this as a new file (+ > Script)
 *    rather than replacing it; if it is empty, paste this in. Save.
 * 2. Deploy > New deployment > type "Web app". Execute as: Me. Who has access: Anyone. Deploy, and allow access.
 * 3. Copy the web app URL (it ends in /exec) and put it in js/main.js as SHEET_URL.
 * The first reply adds the header row by itself.
 */
const TAB = "RSVP";
const COLUMNS = ["submitted", "name", "phone", "adults", "children", "total",
                 "travel_booked", "mode", "arrival_time", "departure_date", "departure_time"];

function doPost(e) {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = book.getSheetByName(TAB) || book.insertSheet(TAB);
  if (sheet.getLastRow() === 0) sheet.appendRow(COLUMNS);
  const data = JSON.parse(e.postData.contents);
  sheet.appendRow(COLUMNS.map((c) => (data[c] === undefined ? "" : String(data[c]))));
  return ContentService.createTextOutput("ok");
}
