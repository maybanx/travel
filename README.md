# ALTITUDE — Itinerary Command Center

A calm, mobile-first travel itinerary planner that runs as a **static web app** — no backend, no accounts, no paid APIs, no database. Your itinerary data lives in a separate JSON file and is cached in your browser's `localStorage`, so the app keeps working offline.

Works on phones, tablets, desktop browsers, and anything that can serve static files (GitHub Pages, Netlify, an `index.html` you double-click).

---

## Folder structure

```
itinerary-app/
  index.html            # App shell (no itinerary data hardcoded)
  styles.css            # All styling (light + dark themes)
  app.js                # All logic: views, CRUD, import/export, killer features
  sample-itinerary.json # Your itinerary data, kept SEPARATE from the code
  README.md
```

The **app** (HTML/CSS/JS) and the **data** (`sample-itinerary.json`) are intentionally separate. Edit one without touching the other.

---

## Run it locally

**Option A — double-click.** Open `index.html` in any browser. Because browsers block `fetch()` from `file://`, the app can't read `sample-itinerary.json` directly this way, so it loads an **embedded copy** of the same sample data automatically. Everything still works; just use **Settings → Import JSON** to load your own file.

**Option B — local server (recommended, enables loading the JSON file directly):**

```bash
cd itinerary-app
python3 -m http.server 8080
# then open http://localhost:8080
```

---

## Host on GitHub Pages

1. Create a repository and add the `itinerary-app/` files (you can put them at the repo root or in a folder).
2. Push to GitHub.
3. Repo **Settings → Pages → Build and deployment**: set **Source = Deploy from a branch**, pick your branch (e.g. `main`) and folder (`/root` or `/docs`).
4. Save. Your app is live at `https://<username>.github.io/<repo>/`.

Served over HTTPS, the app will load `sample-itinerary.json` automatically on first visit.

---

## Importing your itinerary JSON

- **Settings → Data manager → Import**, or tap the file picker.
- The file is **validated** before loading; invalid JSON shows a friendly error and nothing is overwritten.
- Importing **replaces** the current working data — you'll be asked to confirm. Export first if you want a backup.
- Imports work great from a phone: the picker opens your Files / Photos / Downloads.

## Exporting / saving updated JSON

- **Settings → Data manager → Export** (or the **Export** quick action on the dashboard) downloads `itinerary.json` with all your edits.
- Commit that file back to your repo (rename to `sample-itinerary.json`) to make it the new default, or just keep it as a personal backup.

Other data actions: **Load sample data** (restore the example trip) and **Reset** (clear local data — always confirmed first).

---

## How the JSON schema works

One object with these top-level keys. Every list item should have a unique `id` (the app generates one if missing).

```jsonc
{
  "schemaVersion": 1,
  "trip": {
    "title": "Washington DC / Springfield Travel",
    "destination": "Springfield, VA & Washington, DC",
    "startDate": "2026-06-03",
    "endDate": "2026-06-07",
    "currency": "USD",
    "travelers": [{ "id": "t1", "name": "Poeu Kong", "role": "Primary" }],
    "emergency": { "contactName": "", "contactPhone": "", "notes": "" }
  },
  "days":     [{ "date": "2026-06-03", "title": "Travel day", "weather": "", "notes": "" }],
  "activities": [{
    "id": "a1", "date": "2026-06-03", "title": "Depart LGB", "type": "Flight",
    "start": "09:00", "end": "18:20",
    "location": { "name": "Long Beach Airport", "address": "Long Beach, CA", "lat": 33.8177, "lng": -118.1516 },
    "status": "Confirmed", "priority": "High",
    "cost": { "estimated": 0, "actual": 0 },
    "notes": "", "links": [], "travelers": ["t1"],
    "favorite": true, "pinned": true, "tags": ["travel-day"],
    "checklist": [{ "text": "Check in 24h before", "done": false }],
    "confirmation": "BX2OXV"
  }],
  "flights":        [{ "id": "f1", "airline": "...", "flightNumber": "...", "confirmation": "...", "fromCode": "...", "toCode": "...", "departDate": "...", "departTime": "...", "arriveDate": "...", "arriveTime": "...", "seat": "...", "status": "Confirmed" }],
  "lodging":        [{ "id": "l1", "name": "...", "confirmation": "...", "address": "...", "city": "...", "checkIn": "...", "checkOut": "...", "ratePerNight": 276, "rooms": 1, "lat": 0, "lng": 0, "sensitive": false }],
  "transportation": [{ "id": "tr1", "type": "...", "pickupDate": "...", "pickupTime": "...", "pickupLocation": "...", "dropoffLocation": "...", "cost": 0, "status": "Planned" }],
  "reservations":   [{ "id": "r1", "type": "Restaurant", "name": "...", "date": "...", "time": "...", "confirmation": "", "cost": 0, "status": "Planned" }],
  "budget":         [{ "id": "b1", "category": "Lodging", "label": "...", "estimated": 1104, "actual": 0, "paid": false }],
  "packing":        [{ "id": "p1", "category": "Documents", "text": "...", "done": false, "traveler": "t1" }],
  "documents":      [{ "id": "d1", "label": "...", "type": "Confirmation", "url": "", "filename": "", "notes": "" }],
  "notes":          [{ "id": "n1", "scope": "trip", "refId": "", "text": "...", "date": "" }]
}
```

Field notes:

- **status**: `Planned`, `Booked`, `Confirmed`, `Completed`, `Skipped`.
- **priority**: `Low`, `Medium`, `High`.
- **lat / lng**: optional — used for "open in Maps" links and accurate map cards.
- **sensitive** (lodging): set `true` to show a **CUI** marking on the card. Handle exported files per your agency policy.
- Times are stored as 24-hour `HH:MM` strings and are local to each location.

You can edit everything through the UI — you rarely need to touch the JSON by hand.

---

## Add a new trip manually

1. Copy `sample-itinerary.json` to a new file.
2. Change `trip` (title, destination, dates, travelers).
3. Replace the `days`, `flights`, `lodging`, and `activities` arrays with yours (keep each `id` unique).
4. In the app: **Settings → Import** and pick your new file.
5. Or build it entirely in-app: edit trip details, then use the **＋ Add** button and the per-section add buttons.

---

## Views

Dashboard · Daily Itinerary · Activity detail · Places (Maps) · Bookings (flights / hotels / transport / reservations) · Budget · Packing · Documents & Links · Notes · Settings / Data Manager.

## Features

Countdown to trip start · Now / Next card · current-day highlight · move activities up/down · status workflow · smart badges (early, walking, reservation, paid, confirmation needed) · **overlap conflict detection** · **travel-buffer reminders** · weather field per day · emergency info card · favorites & pin-to-dashboard · search & filter · light/dark mode · print / Save-as-PDF · data-validation panel (missing confirmations / addresses) · offline localStorage · import / export / validate JSON.

---

## Privacy &amp; multiple users

- **The shipped `sample-itinerary.json` is fictional** (a made-up "Coastal Getaway"). It contains no real personal data, so it's safe to commit and publish.
- **Storage is per-browser and local.** Anything you add or import is saved only in *your* browser's `localStorage`. It is never uploaded, and it's never visible to anyone else who opens the same hosted app — each visitor has their own independent copy.
- **Keep your real itinerary private.** Don't commit a file with your actual confirmations to a public repo. Instead, keep your personal JSON (e.g. `my-itinerary.json`) on your own device and load it with **Settings → Import**. If you want it in the repo for backup, use a **private** repository or add the filename to `.gitignore`.
- Three easy ways to start: **Import** your own file, **Start a blank trip**, or **Load sample data** to explore — all in Settings → Data.
- Treat any exported file containing sensitive/CUI bookings per your agency policy.

All data stays in your browser. Use **Export** to back up or move between devices.
