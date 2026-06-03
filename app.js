/* ============================================================
   ALTITUDE — Itinerary Command Center
   Plain JS, no build step. Data is kept separate (JSON) and
   cached in localStorage. Works offline; falls back to an
   embedded copy of sample-itinerary.json when opened via file://.
   ============================================================ */
(function () {
"use strict";

/* ---------- tiny DOM helpers ---------- */
const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const uid = (p = "id") => p + "_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const STORE = { data: "altitude.itinerary.v1", settings: "altitude.settings.v1" };

/* ---------- embedded fallback sample (mirror of sample-itinerary.json) ----------
   NOTE: This is FICTIONAL demo data only — no real personal information.
   It exists so the app has something to show on first load / when opened
   from file://. Replace it by importing your own private JSON file. */
const EMBEDDED_SAMPLE = {
  schemaVersion: 1,
  trip: { id: "trip_sample", title: "Coastal Getaway (Sample Trip)", destination: "Monterey, California",
    startDate: "2026-09-18", endDate: "2026-09-20", currency: "USD",
    travelers: [{ id: "t1", name: "Alex Rivera", role: "Primary" }, { id: "t2", name: "Jordan Lee", role: "Traveler" }],
    emergency: { contactName: "Sam Taylor", contactPhone: "555-0100", notes: "Sample emergency contact — replace with your own." },
    notes: "This is sample data. Import your own itinerary in Settings → Data, or start a blank trip." },
  days: [
    { date: "2026-09-18", title: "Arrival day", weather: "", notes: "Fly in, pick up rental car, check in." },
    { date: "2026-09-19", title: "Explore the coast", weather: "", notes: "Aquarium + scenic drive." },
    { date: "2026-09-20", title: "Departure", weather: "", notes: "Morning hike, then fly home." }
  ],
  activities: [
    { id: "a1", date: "2026-09-18", title: "Arrive Monterey (MRY)", type: "Flight", start: "10:15", end: "11:30",
      location: { name: "Monterey Regional Airport", address: "Monterey, CA", lat: 36.587, lng: -121.843 },
      status: "Confirmed", priority: "High", cost: { estimated: 0, actual: 0 },
      notes: "Sample flight — Skyline Air 482.", links: [], travelers: ["t1", "t2"], favorite: false, pinned: true,
      tags: ["travel-day"], checklist: [{ text: "Check in online", done: false }], confirmation: "SAMPLE7Q" },
    { id: "a2", date: "2026-09-18", title: "Hotel check-in — Bayfront Inn", type: "Lodging", start: "15:00", end: "15:30",
      location: { name: "Bayfront Inn", address: "100 Harbor View Dr, Monterey, CA 93940", lat: 36.605, lng: -121.892 },
      status: "Confirmed", priority: "Medium", cost: { estimated: 0, actual: 0 },
      notes: "Sample lodging.", links: [], travelers: ["t1", "t2"], favorite: false, pinned: false, tags: [], checklist: [], confirmation: "DEMO12345" },
    { id: "a3", date: "2026-09-19", title: "Monterey Bay Aquarium", type: "Tour", start: "10:00", end: "13:00",
      location: { name: "Monterey Bay Aquarium", address: "886 Cannery Row, Monterey, CA 93940", lat: 36.618, lng: -121.901 },
      status: "Booked", priority: "Medium", cost: { estimated: 60, actual: 0 },
      notes: "Sample activity with tickets.", links: [], travelers: ["t1", "t2"], favorite: true, pinned: false,
      tags: ["walking"], checklist: [], confirmation: "" },
    { id: "a4", date: "2026-09-19", title: "Dinner on the wharf", type: "Meal", start: "19:00", end: "20:30",
      location: { name: "Harbor Grill", address: "Old Fisherman's Wharf, Monterey, CA", lat: 36.605, lng: -121.892 },
      status: "Planned", priority: "Low", cost: { estimated: 80, actual: 0 },
      notes: "", links: [], travelers: ["t1", "t2"], favorite: false, pinned: false, tags: [], checklist: [], confirmation: "" },
    { id: "a5", date: "2026-09-20", title: "Depart for home", type: "Flight", start: "13:40", end: "15:05",
      location: { name: "Monterey Regional Airport", address: "Monterey, CA", lat: 36.587, lng: -121.843 },
      status: "Confirmed", priority: "High", cost: { estimated: 0, actual: 0 },
      notes: "Sample return flight.", links: [], travelers: ["t1", "t2"], favorite: false, pinned: true,
      tags: ["travel-day"], checklist: [], confirmation: "SAMPLE7Q" }
  ],
  flights: [
    { id: "f1", airline: "Skyline Air", flightNumber: "482", confirmation: "SAMPLE7Q", status: "Confirmed",
      fromCode: "LAX", fromCity: "Los Angeles, CA", toCode: "MRY", toCity: "Monterey, CA",
      departDate: "2026-09-18", departTime: "08:45", arriveDate: "2026-09-18", arriveTime: "11:30",
      cabin: "Economy", duration: "01:30", stops: "Non-stop", stopDetail: "",
      equipment: "Sample Jet", seat: "14C", frequentFlyer: "", meal: "None", cost: 180,
      lat: 33.9416, lng: -118.4085, toLat: 36.587, toLng: -121.843, notes: "Sample flight" },
    { id: "f2", airline: "Skyline Air", flightNumber: "517", confirmation: "SAMPLE7Q", status: "Confirmed",
      fromCode: "MRY", fromCity: "Monterey, CA", toCode: "LAX", toCity: "Los Angeles, CA",
      departDate: "2026-09-20", departTime: "13:40", arriveDate: "2026-09-20", arriveTime: "15:05",
      cabin: "Economy", duration: "01:25", stops: "Non-stop", stopDetail: "", equipment: "Sample Jet",
      seat: "12A", frequentFlyer: "", meal: "None", cost: 180,
      lat: 36.587, lng: -121.843, toLat: 33.9416, toLng: -118.4085, notes: "Sample flight" }
  ],
  lodging: [
    { id: "l1", name: "Bayfront Inn", confirmation: "DEMO12345", status: "Confirmed",
      address: "100 Harbor View Dr", city: "Monterey, CA 93940", phone: "555-0123", fax: "",
      reservedFor: "Alex Rivera", checkIn: "2026-09-18", checkOut: "2026-09-20", rooms: 1, ratePerNight: 210.0,
      cancellation: "Free cancellation up to 48h before", lat: 36.605, lng: -121.892, sensitive: false, notes: "Sample lodging" }
  ],
  transportation: [
    { id: "tr1", type: "Rental Car", provider: "Sample Rentals", confirmation: "CARDEMO", status: "Booked",
      pickupDate: "2026-09-18", pickupTime: "12:00", pickupLocation: "MRY Airport", dropoffLocation: "MRY Airport",
      cost: 140, notes: "Sample rental car." }
  ],
  reservations: [
    { id: "r1", type: "Tour", name: "Monterey Bay Aquarium", confirmation: "", status: "Booked",
      date: "2026-09-19", time: "10:00", address: "886 Cannery Row, Monterey, CA", partySize: 2, cost: 60, notes: "Sample tour booking." }
  ],
  budget: [
    { id: "b1", category: "Flights", label: "Round-trip airfare (2)", estimated: 360, actual: 0, paid: true },
    { id: "b2", category: "Lodging", label: "Bayfront Inn · 2 nights", estimated: 420, actual: 0, paid: false },
    { id: "b3", category: "Meals", label: "Dining", estimated: 200, actual: 0, paid: false },
    { id: "b4", category: "Transportation", label: "Rental car", estimated: 140, actual: 0, paid: false }
  ],
  packing: [
    { id: "p1", category: "Documents", text: "Photo ID", done: false, traveler: "t1" },
    { id: "p2", category: "Documents", text: "Booking confirmations", done: false, traveler: "t1" },
    { id: "p3", category: "Electronics", text: "Phone charger", done: false, traveler: "t1" },
    { id: "p4", category: "Clothes", text: "Layers for the coast", done: false, traveler: "t1" },
    { id: "p5", category: "Travel Day", text: "Snacks / water", done: false, traveler: "t1" }
  ],
  documents: [
    { id: "d1", label: "Sample flight confirmation", type: "Confirmation", url: "", filename: "", notes: "Skyline Air" },
    { id: "d2", label: "Sample hotel confirmation", type: "Confirmation", url: "", filename: "", notes: "Bayfront Inn" }
  ],
  notes: [{ id: "n1", scope: "trip", refId: "", text: "This trip is sample data — import your own itinerary or start a blank trip in Settings.", date: "2026-09-18" }]
};

/* a completely empty starting point for new users */
function blankItinerary() {
  return {
    schemaVersion: 1,
    trip: { id: uid("trip"), title: "My Trip", destination: "", startDate: todayISO(), endDate: todayISO(),
      currency: "USD", travelers: [], emergency: { contactName: "", contactPhone: "", notes: "" }, notes: "" },
    days: [], activities: [], flights: [], lodging: [], transportation: [],
    reservations: [], budget: [], packing: [], documents: [], notes: []
  };
}

/* ---------- state ---------- */
let DB = null;
let settings = { theme: "light" };
let currentView = "dashboard";
let activeDay = null;
let searchTerm = "";

/* ---------- date / number utils ---------- */
const STATUSES = ["Planned", "Booked", "Confirmed", "Completed", "Skipped"];
const PRIORITIES = ["Low", "Medium", "High"];
function todayISO() { return new Date().toISOString().slice(0, 10); }
function parseDT(date, time) { if (!date) return null; const d = new Date(date + "T" + (time || "00:00")); return isNaN(d) ? null : d; }
function fmtDate(d) { return d ? d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }) : "—"; }
function fmtLong(d) { return d ? d.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" }) : "—"; }
function fmtTime(t) { if (!t) return ""; const [h, m] = t.split(":").map(Number); const ap = h >= 12 ? "PM" : "AM"; return (((h + 11) % 12) + 1) + ":" + String(m).padStart(2, "0") + " " + ap; }
function toMin(t) { if (!t) return null; const [h, m] = t.split(":").map(Number); return h * 60 + m; }
function nights(a, b) { const d1 = new Date(a), d2 = new Date(b); return Math.max(0, Math.round((d2 - d1) / 864e5)); }
function money(n) { const c = (DB && DB.trip && DB.trip.currency) || "USD"; return new Intl.NumberFormat(undefined, { style: "currency", currency: c }).format(Number(n) || 0); }
function getPath(o, k) { return k.split(".").reduce((x, p) => (x == null ? x : x[p]), o); }
function setPath(o, k, v) { const ps = k.split("."); let x = o; for (let i = 0; i < ps.length - 1; i++) { if (x[ps[i]] == null || typeof x[ps[i]] !== "object") x[ps[i]] = {}; x = x[ps[i]]; } x[ps[ps.length - 1]] = v; }

/* ---------- storage ---------- */
function save() { try { localStorage.setItem(STORE.data, JSON.stringify(DB)); } catch (e) { toast("Could not save locally", "err"); } }
function saveSettings() { localStorage.setItem(STORE.settings, JSON.stringify(settings)); }
function loadSettings() { try { settings = Object.assign(settings, JSON.parse(localStorage.getItem(STORE.settings) || "{}")); } catch (e) {} }

/* ensure arrays exist + ordering field */
function normalize(d) {
  ["days", "activities", "flights", "lodging", "transportation", "reservations", "budget", "packing", "documents", "notes"].forEach((k) => { if (!Array.isArray(d[k])) d[k] = []; });
  if (!d.trip) d.trip = { title: "My Trip", startDate: todayISO(), endDate: todayISO(), travelers: [], currency: "USD" };
  if (!Array.isArray(d.trip.travelers)) d.trip.travelers = [];
  // assign per-day order to activities by time when missing
  const byDay = {};
  d.activities.forEach((a) => { (byDay[a.date] = byDay[a.date] || []).push(a); });
  Object.values(byDay).forEach((list) => {
    list.sort((x, y) => (toMin(x.start) ?? 9999) - (toMin(y.start) ?? 9999));
    list.forEach((a, i) => { if (typeof a.order !== "number") a.order = i; });
  });
  return d;
}

/* ---------- boot ---------- */
function boot() {
  loadSettings();
  applyTheme();
  const stored = localStorage.getItem(STORE.data);
  if (stored) {
    try { DB = normalize(JSON.parse(stored)); ready(); return; } catch (e) {}
  }
  // try to load the separate JSON file (works on http / GitHub Pages)
  fetch("sample-itinerary.json")
    .then((r) => { if (!r.ok) throw 0; return r.json(); })
    .then((j) => { DB = normalize(j); save(); ready(); })
    .catch(() => { DB = normalize(structuredCloneSafe(EMBEDDED_SAMPLE)); save(); ready(); });
}
function structuredCloneSafe(o) { return JSON.parse(JSON.stringify(o)); }
function ready() {
  buildNav();
  wireChrome();
  const start = parseDT(DB.trip.startDate), end = parseDT(DB.trip.endDate);
  const now = new Date();
  activeDay = DB.days.length ? (clampToday() || DB.days[0].date) : null;
  render("dashboard");
}
function clampToday() { const t = todayISO(); return (DB.days.find((d) => d.date === t) || {}).date || null; }

/* ============================================================
   NAVIGATION
   ============================================================ */
const NAV = [
  { id: "dashboard", label: "Dashboard", icon: "◎" },
  { id: "days", label: "Daily", icon: "≡" },
  { id: "reservations", label: "Bookings", icon: "✦" },
  { id: "budget", label: "Budget", icon: "▤" },
  { id: "map", label: "Places", icon: "◴" },
  { id: "packing", label: "Packing", icon: "☑" },
  { id: "documents", label: "Docs", icon: "▦" },
  { id: "notes", label: "Notes", icon: "✎" },
  { id: "settings", label: "Settings", icon: "⚙" }
];
const MOBILE_PRIMARY = ["dashboard", "days", "reservations", "budget", "more"];

function buildNav() {
  // desktop sidebar
  $("#sidebar").innerHTML =
    `<div class="logo"><div class="mark"></div><div><b>ALTITUDE</b><small>Itinerary</small></div></div>
     <nav>${NAV.map((n) => `<button data-view="${n.id}"><span class="ic">${n.icon}</span>${n.label}</button>`).join("")}</nav>
     <div class="sb-foot">🔒 Saved only in this browser.<br/>Export JSON to back up or move devices.</div>`;
  $$("#sidebar nav button").forEach((b) => (b.onclick = () => render(b.dataset.view)));

  // mobile bottom nav
  const items = MOBILE_PRIMARY.map((id) => {
    if (id === "more") return { id: "more", label: "More", icon: "⋯" };
    return NAV.find((n) => n.id === id);
  });
  $("#botnav").innerHTML = items.map((n) => `<button data-view="${n.id}"><span class="ic">${n.icon}</span>${n.label}</button>`).join("");
  $$("#botnav button").forEach((b) => (b.onclick = () => (b.dataset.view === "more" ? openMore() : render(b.dataset.view))));
}
function setActiveNav() {
  $$("#sidebar nav button").forEach((b) => b.classList.toggle("active", b.dataset.view === currentView));
  $$("#botnav button").forEach((b) => b.classList.toggle("active", b.dataset.view === currentView || (b.dataset.view === "more" && !MOBILE_PRIMARY.includes(currentView))));
}
function openMore() {
  const extra = NAV.filter((n) => !MOBILE_PRIMARY.includes(n.id));
  openSheet("More", `<div class="grid">${extra.map((n) => `<button class="btn block" data-go="${n.id}" style="justify-content:flex-start;font-size:15px"><span style="font-size:18px;width:26px">${n.icon}</span>${n.label}</button>`).join("")}</div>`, "");
  $$("#sheet [data-go]").forEach((b) => (b.onclick = () => { closeSheet(); render(b.dataset.go); }));
}

/* ============================================================
   ROUTER
   ============================================================ */
function render(view) {
  currentView = view;
  setActiveNav();
  const el = $("#view");
  el.style.animation = "none"; void el.offsetWidth; el.style.animation = "";
  ({ dashboard: vDashboard, days: vDays, reservations: vReservations, budget: vBudget, map: vMap, packing: vPacking, documents: vDocuments, notes: vNotes, settings: vSettings }[view] || vDashboard)();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

/* ============================================================
   FEED / COMPUTED
   ============================================================ */
function tripEventsForDay(date) {
  // flights + reservations + transportation that fall on a date, plus activities
  return DB.activities.filter((a) => a.date === date);
}
function sortedDayActivities(date) {
  return DB.activities.filter((a) => a.date === date).sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || (toMin(a.start) ?? 0) - (toMin(b.start) ?? 0));
}
function allChrono() {
  const items = [];
  DB.activities.forEach((a) => items.push({ when: parseDT(a.date, a.start), kind: "activity", ref: a }));
  return items.filter((i) => i.when).sort((a, b) => a.when - b.when);
}
function nowNext() {
  const now = new Date(), feed = allChrono();
  let nowItem = null, nextItem = null;
  for (const it of feed) {
    const end = it.ref.end ? parseDT(it.ref.date, it.ref.end) : it.when;
    if (it.when <= now && end >= now) nowItem = it;
    if (it.when > now && !nextItem) nextItem = it;
  }
  if (!nextItem) nextItem = feed.find((i) => i.when > now) || null;
  return { now: nowItem, next: nextItem };
}
function dayConflicts(date) {
  const list = DB.activities.filter((a) => a.date === date && a.start && a.end);
  const conflict = new Set();
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = list[i], b = list[j];
    if (toMin(a.start) < toMin(b.end) && toMin(b.start) < toMin(a.end)) { conflict.add(a.id); conflict.add(b.id); }
  }
  return conflict;
}
function activityBadges(a) {
  const out = [];
  if (a.start && toMin(a.start) < 8 * 60) out.push(`<span class="badge am">☀ Early</span>`);
  if ((a.tags || []).some((t) => /walk/i.test(t))) out.push(`<span class="badge walk">🚶 Walking</span>`);
  if (a.confirmation) out.push(`<span class="badge">✔ ${esc(a.confirmation)}</span>`);
  if (a.cost && Number(a.cost.actual) > 0) out.push(`<span class="badge paid">$ Paid</span>`);
  if (["Planned", "Booked"].includes(a.status) && !a.confirmation) out.push(`<span class="badge need">⚑ Confirm</span>`);
  if (a.priority === "High") out.push(`<span class="badge" style="color:var(--rose)">★ High</span>`);
  return out.join(" ");
}
function statusChip(s) { const cls = s === "Confirmed" || s === "Completed" ? "ok" : s === "Skipped" ? "" : "warn"; return `<span class="chip ${cls}">${esc(s || "—")}</span>`; }

/* ============================================================
   VIEW: DASHBOARD
   ============================================================ */
function vDashboard() {
  const t = DB.trip, start = parseDT(t.startDate), end = parseDT(t.endDate);
  const now = new Date();
  const daysToGo = start ? Math.ceil((start - now) / 864e5) : null;
  const tripLen = start && end ? nights(t.startDate, t.endDate) + 1 : DB.days.length;
  const { now: nowItem, next: nextItem } = nowNext();
  const lodge = DB.lodging[0];
  const pinned = DB.activities.filter((a) => a.pinned);
  const budgetEst = DB.budget.reduce((s, b) => s + (Number(b.estimated) || 0), 0);
  const budgetAct = DB.budget.reduce((s, b) => s + (Number(b.actual) || 0), 0);
  const packDone = DB.packing.filter((p) => p.done).length;

  let countLine = "";
  if (daysToGo > 0) countLine = `<div class="n">${daysToGo}</div><div class="l">days to go</div>`;
  else if (daysToGo === 0) countLine = `<div class="n">Today!</div><div class="l">trip begins</div>`;
  else if (start && end && now <= end) countLine = `<div class="n">Day ${Math.max(1, Math.ceil((now - start) / 864e5) + 1)}</div><div class="l">of your trip</div>`;
  else countLine = `<div class="n">Done</div><div class="l">safe travels</div>`;

  $("#view").innerHTML = `
  <div class="view">
    <div class="hero">
      <div class="ribbon">✈</div>
      <div class="dest">${esc(t.destination || "Your trip")}</div>
      <h1>${esc(t.title || "Untitled Trip")}</h1>
      <div class="dates">${fmtLong(start)} — ${fmtLong(end)}</div>
      <div class="count">
        <div>${countLine}</div>
        <div><div class="n">${tripLen || 0}</div><div class="l">days</div></div>
        <div><div class="n">${DB.flights.length}</div><div class="l">flights</div></div>
        <div><div class="n">${(t.travelers || []).length}</div><div class="l">traveler${(t.travelers || []).length === 1 ? "" : "s"}</div></div>
      </div>
    </div>

    <div class="dash-cols" style="margin-top:16px">
      <div class="grid">
        <div class="section-head" style="margin-top:6px"><h2>Now &amp; Next</h2></div>
        <div class="nownext">
          ${nowItem ? nnCard("now", nowItem.ref) : ""}
          ${nextItem ? nnCard("next", nextItem.ref) : `<div class="card pad" style="color:var(--muted)">No upcoming activities. Add some in the Daily view.</div>`}
        </div>

        ${pinned.length ? `<div class="section-head"><h2>Pinned</h2></div>
          <div class="card pad pinned-list">${pinned.map((a) => `
            <div class="pin-item"><span>📌</span><div style="flex:1"><b>${esc(a.title)}</b><div style="font-size:12px;color:var(--muted)">${fmtDate(parseDT(a.date))} · ${fmtTime(a.start)}</div></div>${statusChip(a.status)}</div>`).join("")}
          </div>` : ""}
      </div>

      <div class="grid">
        <div class="stat-grid">
          ${stat("Lodging", lodge ? nights(lodge.checkIn, lodge.checkOut) + " nts" : "—", lodge ? lodge.name : "none")}
          ${stat("Budget", money(budgetEst), money(budgetAct) + " spent")}
          ${stat("Packing", packDone + "/" + DB.packing.length, "items ready")}
          ${stat("Bookings", DB.flights.length + DB.lodging.length + DB.reservations.length + DB.transportation.length, "reservations")}
        </div>

        <div class="card emerg pad">
          <div class="eyebrow" style="color:var(--rose)">Emergency</div>
          <div style="font-weight:700;margin-top:6px">${esc((t.emergency && t.emergency.contactName) || "Add a contact")}</div>
          <div style="font-size:13px;color:var(--muted)">${esc((t.emergency && t.emergency.contactPhone) || "")}</div>
          <div style="font-size:13px;margin-top:6px">${esc((t.emergency && t.emergency.notes) || "")}</div>
          <button class="btn sm ghost" style="margin-top:10px" data-edit-trip>Edit trip &amp; emergency info</button>
        </div>

        <div class="section-head"><h2>Quick actions</h2></div>
        <div class="quick">
          <button class="btn" data-q="activity">＋ Activity</button>
          <button class="btn" data-q="flight">✈ Flight</button>
          <button class="btn" data-q="print">🖨 Print</button>
          <button class="btn" data-q="export">⬇ Export</button>
        </div>
      </div>
    </div>
  </div>`;

  $("[data-edit-trip]") && ($("[data-edit-trip]").onclick = editTrip);
  $$("#view [data-q]").forEach((b) => (b.onclick = () => {
    const q = b.dataset.q;
    if (q === "activity") openForm("activity");
    else if (q === "flight") openForm("flight");
    else if (q === "print") window.print();
    else if (q === "export") exportJSON();
  }));
  $$("#view .nn-card[data-act]").forEach((c) => (c.onclick = () => openActivity(c.dataset.act)));
  $$("#view .pin-item").forEach((p, i) => (p.onclick = () => openActivity(pinned[i].id)));
}
function stat(l, n, s) { return `<div class="card stat"><div class="l">${esc(l)}</div><div class="n">${n}</div><div class="s">${esc(s)}</div></div>`; }
function nnCard(kind, a) {
  return `<div class="card nn-card ${kind}" data-act="${a.id}" style="cursor:pointer">
    <span class="tag">${kind === "now" ? "Now" : "Next"}</span>
    <div style="flex:1"><h4>${esc(a.title)}</h4>
      <div class="meta">${fmtDate(parseDT(a.date))} · ${a.start ? fmtTime(a.start) : ""}${a.location && a.location.name ? " · " + esc(a.location.name) : ""}</div>
      <div style="margin-top:8px">${statusChip(a.status)} ${activityBadges(a)}</div>
    </div></div>`;
}

/* ============================================================
   VIEW: DAILY ITINERARY
   ============================================================ */
function vDays() {
  if (!DB.days.length) return emptyView("📅", "No days yet", "Add days to your trip to build a timeline.", () => openForm("day"), "Add a day");
  if (!activeDay || !DB.days.find((d) => d.date === activeDay)) activeDay = DB.days[0].date;
  const tabs = DB.days.map((d) => {
    const dt = parseDT(d.date);
    const active = d.date === activeDay, today = d.date === todayISO();
    return `<button class="day-tab ${active ? "active" : ""} ${today ? "today" : ""}" data-day="${d.date}">
      <div class="dow">${dt ? dt.toLocaleDateString(undefined, { weekday: "short" }) : ""}</div>
      <div class="dnum">${dt ? dt.getDate() : "?"}</div></button>`;
  }).join("");

  const day = DB.days.find((d) => d.date === activeDay);
  const acts = sortedDayActivities(activeDay).filter(matchSearch);
  const conflicts = dayConflicts(activeDay);

  // build timeline with buffer notes
  let timeline = "";
  acts.forEach((a, i) => {
    const prev = acts[i - 1];
    let buffer = "";
    if (prev && prev.end && a.start) { const gap = toMin(a.start) - toMin(prev.end); if (gap >= 0 && gap < 30) buffer = `<div class="buffer-note">⏱ Only ${gap} min after “${esc(prev.title)}”</div>`; }
    timeline += `
    <div class="tl-item">
      <div class="node" style="${a.favorite ? "border-color:var(--gold)" : ""}"></div>
      <div class="time">${a.start ? fmtTime(a.start) : "Anytime"}${a.end ? " – " + fmtTime(a.end) : ""}</div>
      <div class="card act-card" data-act="${a.id}">
        <div class="row1">
          <h4>${esc(a.title)}</h4>
          ${statusChip(a.status)}
          ${a.favorite ? `<span class="star">★</span>` : ""}
          <div class="order">
            <button class="icon-btn" style="width:30px;height:30px;font-size:13px" data-move="up" data-id="${a.id}" title="Move up">▲</button>
            <button class="icon-btn" style="width:30px;height:30px;font-size:13px" data-move="down" data-id="${a.id}" title="Move down">▼</button>
          </div>
        </div>
        ${a.location && a.location.name ? `<div class="loc">📍 ${esc(a.location.name)}</div>` : ""}
        <div class="badges">${activityBadges(a)}</div>
        ${conflicts.has(a.id) ? `<div class="conflict-note">⚠ Overlaps another activity</div>` : ""}
        ${buffer}
      </div>
    </div>`;
  });

  $("#view").innerHTML = `
  <div class="view">
    <div class="section-head" style="margin-top:0"><h2>Daily Itinerary</h2><div class="grow"></div>
      <button class="btn sm" data-add-day>＋ Day</button></div>
    <div class="day-tabs">${tabs}</div>
    <div class="card pad" style="margin-bottom:14px;display:flex;gap:12px;align-items:center;flex-wrap:wrap">
      <div style="flex:1;min-width:160px">
        <div class="serif" style="font-size:19px">${esc(day.title || fmtLong(parseDT(day.date)))}</div>
        <div style="font-size:13px;color:var(--muted)">${fmtLong(parseDT(day.date))}${day.weather ? " · ⛅ " + esc(day.weather) : ""}</div>
      </div>
      <button class="btn sm ghost" data-edit-day>Edit day</button>
      <button class="btn sm primary" data-add-act>＋ Activity</button>
    </div>
    ${day.notes ? `<div class="note-card card" style="margin-bottom:14px"><div class="scope">Day note</div><div class="txt">${esc(day.notes)}</div></div>` : ""}
    ${acts.length ? `<div class="timeline">${timeline}</div>` : `<div class="empty"><div class="big">🗺️</div><h3>Nothing planned</h3><p>Add an activity to this day.</p></div>`}
  </div>`;

  $$("#view .day-tab").forEach((b) => (b.onclick = () => { activeDay = b.dataset.day; vDays(); }));
  $$("#view .act-card").forEach((c) => (c.onclick = (e) => { if (e.target.closest("[data-move]")) return; openActivity(c.dataset.act); }));
  $$("#view [data-move]").forEach((b) => (b.onclick = (e) => { e.stopPropagation(); moveActivity(b.dataset.id, b.dataset.move); }));
  $("[data-add-day]").onclick = () => openForm("day");
  $("[data-edit-day]").onclick = () => openForm("day", activeDay, "date");
  $("[data-add-act]").onclick = () => openForm("activity", null, null, { date: activeDay });
}
function moveActivity(id, dir) {
  const a = DB.activities.find((x) => x.id === id);
  const list = sortedDayActivities(a.date);
  const i = list.findIndex((x) => x.id === id);
  const j = dir === "up" ? i - 1 : i + 1;
  if (j < 0 || j >= list.length) return;
  const o1 = list[i].order, o2 = list[j].order;
  list[i].order = o2; list[j].order = o1;
  save(); vDays();
}

/* ============================================================
   ACTIVITY DETAIL (modal)
   ============================================================ */
function openActivity(id) {
  const a = DB.activities.find((x) => x.id === id);
  if (!a) return;
  const loc = a.location || {};
  const mapsQ = loc.lat != null ? `${loc.lat},${loc.lng}` : encodeURIComponent(loc.address || loc.name || "");
  const checklist = (a.checklist || []);
  const done = checklist.filter((c) => c.done).length;
  const body = `
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px">
      ${statusChip(a.status)} <span class="chip">${esc(a.type || "Activity")}</span>
      <span class="chip ${a.priority === "High" ? "warn" : ""}">${esc(a.priority || "—")} priority</span>
      <button class="btn sm ghost" data-fav style="margin-left:auto">${a.favorite ? "★ Favorited" : "☆ Favorite"}</button>
      <button class="btn sm ghost" data-pin>${a.pinned ? "📌 Pinned" : "📌 Pin"}</button>
    </div>
    <div style="font-family:'DM Mono';color:var(--muted);font-size:13px">${fmtLong(parseDT(a.date))} · ${a.start ? fmtTime(a.start) : "anytime"}${a.end ? " – " + fmtTime(a.end) : ""}</div>
    ${loc.name || loc.address ? `<div class="card pad" style="margin-top:12px">
      <div style="font-weight:700">📍 ${esc(loc.name || "Location")}</div>
      <div style="font-size:13px;color:var(--muted);margin:4px 0 10px">${esc(loc.address || "")}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <a class="btn sm" target="_blank" href="https://maps.google.com/?q=${mapsQ}">Google Maps</a>
        <a class="btn sm" target="_blank" href="https://maps.apple.com/?q=${mapsQ}">Apple Maps</a>
      </div></div>` : ""}
    ${a.confirmation ? `<div class="field" style="margin-top:14px"><label>Confirmation</label><div class="mono" style="font-size:16px">${esc(a.confirmation)}</div></div>` : ""}
    ${a.cost && (a.cost.estimated || a.cost.actual) ? `<div class="field"><label>Cost</label><div>Est ${money(a.cost.estimated)} · Actual ${money(a.cost.actual)}</div></div>` : ""}
    ${a.notes ? `<div class="field"><label>Notes</label><div class="txt" style="white-space:pre-wrap">${esc(a.notes)}</div></div>` : ""}
    ${(a.links || []).length ? `<div class="field"><label>Links</label>${a.links.map((l) => `<div><a target="_blank" href="${esc(l.url)}">${esc(l.label || l.url)}</a></div>`).join("")}</div>` : ""}
    <div class="field"><label>Checklist ${checklist.length ? `(${done}/${checklist.length})` : ""}</label>
      <div class="card" id="actChecklist">${checklist.length ? checklist.map((c, i) => `
        <div class="check-item ${c.done ? "done" : ""}" data-ci="${i}"><div class="check-box">✓</div><div class="ctext">${esc(c.text)}</div></div>`).join("") : `<div style="padding:12px;color:var(--muted);font-size:13px">No checklist items.</div>`}
      </div>
      <div style="display:flex;gap:8px;margin-top:8px"><input id="ciNew" placeholder="Add checklist item…" style="flex:1;padding:9px 11px;border-radius:10px;border:1px solid var(--line-2);background:var(--canvas)"><button class="btn sm" id="ciAdd">Add</button></div>
    </div>`;
  openSheet(a.title, body,
    `<button class="btn danger" data-del>Delete</button><div class="grow"></div><button class="btn" data-edit>Edit</button>`);

  $("#sheet [data-fav]").onclick = () => { a.favorite = !a.favorite; save(); openActivity(id); };
  $("#sheet [data-pin]").onclick = () => { a.pinned = !a.pinned; save(); openActivity(id); toast(a.pinned ? "Pinned to dashboard" : "Unpinned"); };
  $("#sheet [data-edit]").onclick = () => openForm("activity", id);
  $("#sheet [data-del]").onclick = () => confirmDialog("Delete this activity?", () => { DB.activities = DB.activities.filter((x) => x.id !== id); save(); closeSheet(); render(currentView); toast("Activity deleted"); });
  $$("#sheet .check-item").forEach((it) => (it.onclick = () => { const i = +it.dataset.ci; a.checklist[i].done = !a.checklist[i].done; save(); openActivity(id); }));
  $("#sheet #ciAdd").onclick = () => { const v = $("#sheet #ciNew").value.trim(); if (!v) return; (a.checklist = a.checklist || []).push({ text: v, done: false }); save(); openActivity(id); };
}

/* ============================================================
   VIEW: RESERVATIONS (flights / lodging / transport / other)
   ============================================================ */
function vReservations() {
  const f = DB.flights.filter(matchSearch), l = DB.lodging.filter(matchSearch), tr = DB.transportation.filter(matchSearch), r = DB.reservations.filter(matchSearch);
  $("#view").innerHTML = `
  <div class="view">
    <div class="section-head" style="margin-top:0"><h2>Bookings</h2></div>

    <div class="section-head"><span class="eyebrow">Flights</span><div class="grow"></div><button class="btn sm" data-add="flight">＋ Flight</button></div>
    ${f.length ? `<div class="auto-grid grid">${f.map(flightCard).join("")}</div>` : emptyInline("No flights added.")}

    <div class="section-head"><span class="eyebrow">Lodging</span><div class="grow"></div><button class="btn sm" data-add="lodging">＋ Hotel</button></div>
    ${l.length ? `<div class="auto-grid grid">${l.map(lodgingCard).join("")}</div>` : emptyInline("No lodging added.")}

    <div class="section-head"><span class="eyebrow">Transportation</span><div class="grow"></div><button class="btn sm" data-add="transportation">＋ Transport</button></div>
    ${tr.length ? `<div class="auto-grid grid">${tr.map(transportCard).join("")}</div>` : emptyInline("No transportation added.")}

    <div class="section-head"><span class="eyebrow">Restaurants · Tours · Tickets</span><div class="grow"></div><button class="btn sm" data-add="reservation">＋ Reservation</button></div>
    ${r.length ? `<div class="auto-grid grid">${r.map(reservationCard).join("")}</div>` : emptyInline("No reservations added.")}
  </div>`;
  $$("#view [data-add]").forEach((b) => (b.onclick = () => openForm(b.dataset.add)));
  $$("#view [data-edit-entity]").forEach((b) => (b.onclick = () => openForm(b.dataset.kind, b.dataset.id)));
}
function cardActions(kind, id) {
  return `<div style="display:flex;gap:7px;margin-top:12px;flex-wrap:wrap">
    <button class="btn sm" data-edit-entity data-kind="${kind}" data-id="${id}">✎ Edit</button>
    <button class="btn sm" onclick="ALT.cal('${kind}','${id}')">🗓 Calendar</button>
    <button class="btn sm danger" onclick="ALT.del('${kind}','${id}')">🗑</button></div>`;
}
function flightCard(f) {
  return `<div class="card pad flight-card">
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:12px"><b>✈ ${esc(f.airline)} ${esc(f.flightNumber)}</b>${statusChip(f.status)}<span style="margin-left:auto" class="chip">${esc(f.confirmation)}</span></div>
    <div class="route">
      <div><div class="code">${esc(f.fromCode)}</div><div class="city">${esc(f.fromCity)}</div><div class="tm">${fmtTime(f.departTime)}</div></div>
      <div class="mid"><div>${esc(f.duration || "")}</div><div class="bar"></div><div>${esc(f.stops || "")}</div></div>
      <div class="arr"><div class="code">${esc(f.toCode)}</div><div class="city">${esc(f.toCity)}</div><div class="tm">${fmtTime(f.arriveTime)}</div></div>
    </div>
    ${f.stopDetail ? `<div style="font-size:12px;color:var(--clay);margin-top:8px">⏱ ${esc(f.stopDetail)}</div>` : ""}
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px;font-size:12px;color:var(--muted)">
      <span class="chip">Seat ${esc(f.seat || "—")}</span><span class="chip">${esc(f.cabin || "")}</span><span class="chip">${esc(f.equipment || "")}</span></div>
    ${cardActions("flight", f.id)}</div>`;
}
function lodgingCard(l) {
  const n = nights(l.checkIn, l.checkOut), total = (Number(l.ratePerNight) || 0) * n * (Number(l.rooms) || 1);
  return `<div class="card pad">
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px"><b>🏨 ${esc(l.name)}</b>${statusChip(l.status)}${l.sensitive ? `<span class="chip sensitive">CUI</span>` : ""}</div>
    <div style="font-size:13px;color:var(--muted)">📍 ${esc(l.address)}, ${esc(l.city)}</div>
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px"><span class="chip">In ${fmtDate(parseDT(l.checkIn))}</span><span class="chip">Out ${fmtDate(parseDT(l.checkOut))}</span><span class="chip">${n} nts</span><span class="chip">${money(l.ratePerNight)}/nt</span><span class="chip gold">${money(total)} total</span></div>
    <div style="margin-top:8px;font-size:12px;color:var(--muted)">Conf ${esc(l.confirmation)}${l.reservedFor ? " · " + esc(l.reservedFor) : ""}${l.phone ? " · ☎ " + esc(l.phone) : ""}</div>
    ${l.cancellation ? `<div style="font-size:12px;color:var(--clay);margin-top:6px">⚑ ${esc(l.cancellation)}</div>` : ""}
    ${cardActions("lodging", l.id)}</div>`;
}
function transportCard(t) {
  return `<div class="card pad">
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px"><b>🚗 ${esc(t.type)}</b>${statusChip(t.status)}</div>
    <div style="font-size:13px;color:var(--muted)">${esc(t.pickupLocation || "")} → ${esc(t.dropoffLocation || "")}</div>
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px"><span class="chip">${fmtDate(parseDT(t.pickupDate))} ${fmtTime(t.pickupTime)}</span>${t.provider ? `<span class="chip">${esc(t.provider)}</span>` : ""}${t.cost ? `<span class="chip gold">${money(t.cost)}</span>` : ""}</div>
    ${cardActions("transportation", t.id)}</div>`;
}
function reservationCard(r) {
  return `<div class="card pad">
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px"><b>${esc(r.type)} · ${esc(r.name)}</b>${statusChip(r.status)}</div>
    <div style="display:flex;gap:6px;flex-wrap:wrap"><span class="chip">${fmtDate(parseDT(r.date))} ${fmtTime(r.time)}</span>${r.partySize ? `<span class="chip">Party ${esc(r.partySize)}</span>` : ""}${r.confirmation ? `<span class="chip">${esc(r.confirmation)}</span>` : ""}${r.cost ? `<span class="chip gold">${money(r.cost)}</span>` : ""}</div>
    ${r.address ? `<div style="font-size:13px;color:var(--muted);margin-top:8px">📍 ${esc(r.address)}</div>` : ""}
    ${cardActions("reservation", r.id)}</div>`;
}

/* ============================================================
   VIEW: MAP / PLACES
   ============================================================ */
function vMap() {
  const places = [];
  DB.lodging.forEach((l) => places.push({ icon: "🏨", name: l.name, addr: `${l.address}, ${l.city}`, lat: l.lat, lng: l.lng }));
  DB.activities.forEach((a) => { if (a.location && (a.location.name || a.location.address)) places.push({ icon: "📍", name: a.location.name || a.title, addr: a.location.address || "", lat: a.location.lat, lng: a.location.lng }); });
  DB.flights.forEach((f) => { places.push({ icon: "✈", name: f.fromCity + " (" + f.fromCode + ")", addr: "Departure airport", lat: f.lat, lng: f.lng }); });
  const filtered = places.filter((p) => !searchTerm || (p.name + p.addr).toLowerCase().includes(searchTerm));
  $("#view").innerHTML = `
  <div class="view">
    <div class="section-head" style="margin-top:0"><h2>Places</h2></div>
    <div class="card pad" style="margin-bottom:14px;font-size:13px;color:var(--muted)">Tap a location to open it in Apple Maps or Google Maps. No map API required.</div>
    ${filtered.length ? `<div class="auto-grid grid">${filtered.map(locCard).join("")}</div>` : emptyInline("No locations with addresses yet.")}
  </div>`;
}
function locCard(p) {
  const q = p.lat != null ? `${p.lat},${p.lng}` : encodeURIComponent(p.addr || p.name);
  return `<div class="card loc-card">
    <div class="pin">${p.icon}</div>
    <div style="flex:1;min-width:0">
      <div style="font-weight:700">${esc(p.name)}</div>
      <div class="addr">${esc(p.addr || "—")}</div>
      <div class="map-links">
        <a class="btn sm" target="_blank" href="https://maps.google.com/?q=${q}">Google Maps</a>
        <a class="btn sm" target="_blank" href="https://maps.apple.com/?q=${q}">Apple Maps</a>
      </div></div></div>`;
}

/* ============================================================
   VIEW: BUDGET
   ============================================================ */
function vBudget() {
  const items = DB.budget.filter(matchSearch);
  const est = DB.budget.reduce((s, b) => s + (Number(b.estimated) || 0), 0);
  const act = DB.budget.reduce((s, b) => s + (Number(b.actual) || 0), 0);
  const byCat = {};
  DB.budget.forEach((b) => { byCat[b.category] = byCat[b.category] || { est: 0, act: 0 }; byCat[b.category].est += Number(b.estimated) || 0; byCat[b.category].act += Number(b.actual) || 0; });
  const maxCat = Math.max(1, ...Object.values(byCat).map((c) => c.est));
  $("#view").innerHTML = `
  <div class="view">
    <div class="section-head" style="margin-top:0"><h2>Budget</h2><div class="grow"></div><button class="btn sm primary" data-add="budget">＋ Item</button></div>
    <div class="stat-grid" style="margin-bottom:14px">
      ${stat("Estimated", money(est), "planned")}
      ${stat("Actual", money(act), "spent so far")}
      ${stat("Remaining", money(est - act), est - act >= 0 ? "under budget" : "over budget")}
      ${stat("Items", DB.budget.length, "line items")}
    </div>
    <div class="card" style="margin-bottom:14px"><div class="pad"><div class="eyebrow" style="margin-bottom:12px">By category</div>
      ${Object.entries(byCat).map(([c, v]) => `<div style="margin-bottom:12px"><div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:5px"><span>${esc(c)}</span><b>${money(v.act)} / ${money(v.est)}</b></div><div class="bud-bar"><i style="width:${Math.min(100, (v.act / maxCat) * 100)}%"></i></div></div>`).join("") || `<div style="color:var(--muted)">No categories.</div>`}
    </div></div>
    <div class="card">
      ${items.map((b) => `<div class="bud-row"><div><div class="lbl">${esc(b.label)} ${b.paid ? `<span class="badge paid">Paid</span>` : ""}</div><div class="cat">${esc(b.category)}</div></div><div class="amt">${money(b.actual || b.estimated)}</div><div style="display:flex;gap:6px"><button class="icon-btn" style="width:34px;height:34px;font-size:14px" data-edit-entity data-kind="budget" data-id="${b.id}">✎</button><button class="icon-btn" style="width:34px;height:34px;font-size:14px" onclick="ALT.del('budget','${b.id}')">🗑</button></div></div>`).join("") || `<div class="empty"><p>No budget items.</p></div>`}
      <div class="bud-total"><span>Total estimated</span><span>${money(est)}</span></div>
    </div>
  </div>`;
  $("[data-add]").onclick = () => openForm("budget");
  $$("#view [data-edit-entity]").forEach((b) => (b.onclick = () => openForm(b.dataset.kind, b.dataset.id)));
}

/* ============================================================
   VIEW: PACKING / CHECKLIST
   ============================================================ */
function vPacking() {
  const items = DB.packing.filter(matchSearch);
  const cats = [...new Set(DB.packing.map((p) => p.category))];
  const done = DB.packing.filter((p) => p.done).length;
  $("#view").innerHTML = `
  <div class="view">
    <div class="section-head" style="margin-top:0"><h2>Packing</h2><div class="grow"></div><button class="btn sm primary" data-add="packing">＋ Item</button></div>
    <div class="card pad" style="margin-bottom:14px"><div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:8px"><span>${done} of ${DB.packing.length} packed</span><b>${DB.packing.length ? Math.round((done / DB.packing.length) * 100) : 0}%</b></div><div class="progress"><i style="width:${DB.packing.length ? (done / DB.packing.length) * 100 : 0}%"></i></div></div>
    ${cats.map((cat) => {
      const list = items.filter((p) => p.category === cat);
      if (!list.length) return "";
      return `<div class="check-cat"><h4>${esc(cat)}</h4><div class="card">${list.map((p) => `
        <div class="check-item ${p.done ? "done" : ""}" data-pack="${p.id}"><div class="check-box">✓</div><div class="ctext">${esc(p.text)}</div>
        <button class="icon-btn" style="width:32px;height:32px;font-size:13px" data-edit-entity data-kind="packing" data-id="${p.id}" onclick="event.stopPropagation()">✎</button></div>`).join("")}</div></div>`;
    }).join("")}
  </div>`;
  $("[data-add]").onclick = () => openForm("packing");
  $$("#view .check-item").forEach((it) => (it.onclick = (e) => { if (e.target.closest("[data-edit-entity]")) return; const p = DB.packing.find((x) => x.id === it.dataset.pack); p.done = !p.done; save(); vPacking(); }));
  $$("#view [data-edit-entity]").forEach((b) => (b.onclick = (e) => { e.stopPropagation(); openForm(b.dataset.kind, b.dataset.id); }));
}

/* ============================================================
   VIEW: DOCUMENTS & LINKS
   ============================================================ */
function vDocuments() {
  const docs = DB.documents.filter(matchSearch);
  const t = DB.trip;
  $("#view").innerHTML = `
  <div class="view">
    <div class="section-head" style="margin-top:0"><h2>Documents &amp; Links</h2><div class="grow"></div><button class="btn sm primary" data-add="document">＋ Document</button></div>
    <div class="card emerg pad" style="margin-bottom:14px">
      <div class="eyebrow" style="color:var(--rose)">Emergency contact</div>
      <div style="font-weight:700;margin-top:6px">${esc((t.emergency && t.emergency.contactName) || "—")} ${(t.emergency && t.emergency.contactPhone) ? `· <a href="tel:${esc(t.emergency.contactPhone)}">${esc(t.emergency.contactPhone)}</a>` : ""}</div>
      <div style="font-size:13px;color:var(--muted);margin-top:4px">${esc((t.emergency && t.emergency.notes) || "")}</div>
    </div>
    ${docs.length ? `<div class="grid">${docs.map((d) => `
      <div class="card doc-card">
        <div class="ic">${d.type === "Confirmation" ? "✔" : d.type === "Passport" ? "🛂" : d.url ? "🔗" : "📄"}</div>
        <div style="flex:1;min-width:0"><div style="font-weight:700">${esc(d.label)}</div>
          <div style="font-size:12px;color:var(--muted)">${esc(d.type || "Document")}${d.filename ? " · " + esc(d.filename) : ""}${d.notes ? " · " + esc(d.notes) : ""}</div>
          ${d.url ? `<a target="_blank" href="${esc(d.url)}" style="font-size:13px">Open link ↗</a>` : ""}</div>
        <button class="icon-btn" data-edit-entity data-kind="document" data-id="${d.id}">✎</button>
        <button class="icon-btn" onclick="ALT.del('document','${d.id}')">🗑</button>
      </div>`).join("")}</div>` : emptyInline("No documents yet. Add booking links, passport reminders, or screenshots' filenames.")}
  </div>`;
  $("[data-add]").onclick = () => openForm("document");
  $$("#view [data-edit-entity]").forEach((b) => (b.onclick = () => openForm(b.dataset.kind, b.dataset.id)));
}

/* ============================================================
   VIEW: NOTES
   ============================================================ */
function vNotes() {
  const notes = DB.notes.filter(matchSearch);
  $("#view").innerHTML = `
  <div class="view">
    <div class="section-head" style="margin-top:0"><h2>Notes</h2><div class="grow"></div><button class="btn sm primary" data-add="note">＋ Note</button></div>
    ${notes.length ? `<div class="grid two-col">${notes.map((n) => `
      <div class="card note-card"><div style="display:flex;align-items:center"><div class="scope">${esc(n.scope || "trip")}</div><div style="flex:1"></div>
        <button class="icon-btn" style="width:32px;height:32px;font-size:13px" data-edit-entity data-kind="note" data-id="${n.id}">✎</button>
        <button class="icon-btn" style="width:32px;height:32px;font-size:13px" onclick="ALT.del('note','${n.id}')">🗑</button></div>
        <div class="txt">${esc(n.text)}</div>
        ${n.date ? `<div style="font-size:11px;color:var(--faint);margin-top:8px">${fmtDate(parseDT(n.date))}</div>` : ""}</div>`).join("")}</div>` : emptyInline("No notes yet.")}
  </div>`;
  $("[data-add]").onclick = () => openForm("note");
  $$("#view [data-edit-entity]").forEach((b) => (b.onclick = () => openForm(b.dataset.kind, b.dataset.id)));
}

/* ============================================================
   VIEW: SETTINGS / DATA MANAGER
   ============================================================ */
function vSettings() {
  const v = validateData();
  $("#view").innerHTML = `
  <div class="view">
    <div class="section-head" style="margin-top:0"><h2>Settings &amp; Data</h2></div>

    <div class="card" style="margin-bottom:14px">
      <div class="set-row"><div class="grow"><b>Dark mode</b><div class="desc">Calm dark theme for low light</div></div><div class="toggle ${settings.theme === "dark" ? "on" : ""}" id="themeToggle"></div></div>
      <div class="set-row"><div class="grow"><b>Trip details</b><div class="desc">Title, destination, dates, travelers, emergency info</div></div><button class="btn sm" id="editTripBtn">Edit</button></div>
      <div class="set-row"><div class="grow"><b>Print / PDF itinerary</b><div class="desc">Print-friendly full itinerary</div></div><button class="btn sm" onclick="window.print()">Print</button></div>
    </div>

    <div class="section-head"><span class="eyebrow">Data manager</span></div>
    <div class="card" style="margin-bottom:14px">
      <div class="set-row"><div class="grow"><b>Import JSON</b><div class="desc">Upload an itinerary file from your phone or computer (validated first)</div></div><button class="btn sm primary" id="importBtn">Import</button></div>
      <div class="set-row"><div class="grow"><b>Export JSON</b><div class="desc">Download your current itinerary as a separate JSON file</div></div><button class="btn sm" id="exportBtn">Export</button></div>
      <div class="set-row"><div class="grow"><b>Start a blank trip</b><div class="desc">Begin with an empty itinerary and enter your own details</div></div><button class="btn sm" id="blankBtn">New</button></div>
      <div class="set-row"><div class="grow"><b>Load sample data</b><div class="desc">Reload the built-in fictional example (no personal data)</div></div><button class="btn sm" id="sampleBtn">Load</button></div>
      <div class="set-row"><div class="grow"><b>Clear local data</b><div class="desc">Erase the data stored in this browser (asks for confirmation)</div></div><button class="btn sm danger" id="resetBtn">Clear</button></div>
    </div>

    <div class="section-head"><span class="eyebrow">Data validation</span></div>
    <div class="card pad validation" style="margin-bottom:14px">
      ${v.length ? v.map((x) => `<div class="vrow"><span class="dot ${x.level}"></span><span>${esc(x.msg)}</span></div>`).join("") : `<div class="vrow"><span class="dot g"></span><span>Everything looks complete. 🎉</span></div>`}
    </div>

    <div class="section-head"><span class="eyebrow">JSON schema</span></div>
    <div class="card pad">
      <p style="font-size:13px;color:var(--muted);margin-top:0">The app and your data are separate. Top-level keys:</p>
      <div class="schema-box">{
  "trip": { title, destination, startDate, endDate, currency,
            travelers[], emergency{contactName,contactPhone,notes} },
  "days": [ { date, title, weather, notes } ],
  "activities": [ { date, title, type, start, end,
       location{name,address,lat,lng}, status, priority,
       cost{estimated,actual}, notes, links[], travelers[],
       favorite, pinned, tags[], checklist[], confirmation } ],
  "flights": [ … ],  "lodging": [ … ],
  "transportation": [ … ],  "reservations": [ … ],
  "budget": [ { category, label, estimated, actual, paid } ],
  "packing": [ { category, text, done, traveler } ],
  "documents": [ { label, type, url, filename, notes } ],
  "notes": [ { scope, refId, text, date } ]
}</div>
    </div>
  </div>`;
  $("#themeToggle").onclick = toggleTheme;
  $("#editTripBtn").onclick = editTrip;
  $("#importBtn").onclick = () => $("#fileInput").click();
  $("#exportBtn").onclick = exportJSON;
  $("#sampleBtn").onclick = () => confirmDialog("Replace current data with the sample trip?", () => { DB = normalize(structuredCloneSafe(EMBEDDED_SAMPLE)); save(); activeDay = DB.days[0].date; render("dashboard"); toast("Sample loaded", "ok"); });
  $("#blankBtn").onclick = () => confirmDialog("Start a new blank trip? This replaces the current data (export first if needed).", () => { DB = normalize(blankItinerary()); save(); activeDay = null; render("settings"); editTrip(); toast("Blank trip started", "ok"); });
  $("#resetBtn").onclick = () => confirmDialog("Erase all itinerary data stored in this browser? This cannot be undone.", () => { localStorage.removeItem(STORE.data); DB = normalize(blankItinerary()); save(); activeDay = null; render("dashboard"); toast("Data cleared"); });
}
function validateData() {
  const out = [];
  DB.flights.forEach((f) => { if (!f.confirmation) out.push({ level: "r", msg: `Flight ${f.flightNumber || ""} is missing a confirmation number` }); });
  DB.lodging.forEach((l) => { if (!l.confirmation) out.push({ level: "r", msg: `Lodging “${l.name}” is missing a confirmation number` }); if (!l.address) out.push({ level: "y", msg: `Lodging “${l.name}” is missing an address` }); });
  DB.activities.forEach((a) => { if (!a.location || !a.location.address) out.push({ level: "y", msg: `Activity “${a.title}” has no address` }); if (["Planned", "Booked"].includes(a.status) && !a.confirmation) out.push({ level: "y", msg: `Activity “${a.title}” may need confirmation` }); });
  DB.reservations.forEach((r) => { if (r.status !== "Confirmed" && !r.confirmation) out.push({ level: "y", msg: `Reservation “${r.name}” isn't confirmed yet` }); });
  return out.slice(0, 40);
}

/* ============================================================
   CRUD — schema-driven forms
   ============================================================ */
const ENTITIES = {
  day: { store: "days", title: "Day", idKey: "date", fields: [
    { k: "date", l: "Date", t: "date" }, { k: "title", l: "Title", t: "text" },
    { k: "weather", l: "Weather (optional)", t: "text" }, { k: "notes", l: "Day notes", t: "textarea", full: true } ] },
  activity: { store: "activities", title: "Activity", fields: [
    { k: "title", l: "Title", t: "text", full: true }, { k: "type", l: "Type", t: "select", opt: ["Activity", "Flight", "Lodging", "Meal", "Meeting", "Tour", "Transport", "Free time"] },
    { k: "date", l: "Date", t: "date" }, { k: "status", l: "Status", t: "select", opt: STATUSES },
    { k: "start", l: "Start", t: "time" }, { k: "end", l: "End", t: "time" },
    { k: "priority", l: "Priority", t: "select", opt: PRIORITIES }, { k: "confirmation", l: "Confirmation #", t: "text" },
    { sec: "Location" }, { k: "location.name", l: "Place name", t: "text" }, { k: "location.address", l: "Address", t: "text", full: true },
    { k: "location.lat", l: "Latitude", t: "number" }, { k: "location.lng", l: "Longitude", t: "number" },
    { sec: "Details" }, { k: "cost.estimated", l: "Est. cost", t: "number" }, { k: "cost.actual", l: "Actual cost", t: "number" },
    { k: "tags", l: "Tags (comma separated)", t: "tags", full: true }, { k: "notes", l: "Notes", t: "textarea", full: true },
    { k: "favorite", l: "Favorite (star)", t: "checkbox" }, { k: "pinned", l: "Pin to dashboard", t: "checkbox" } ] },
  flight: { store: "flights", title: "Flight", fields: [
    { k: "airline", l: "Airline", t: "text" }, { k: "flightNumber", l: "Flight #", t: "text" },
    { k: "confirmation", l: "Confirmation", t: "text" }, { k: "status", l: "Status", t: "select", opt: STATUSES },
    { sec: "Departure" }, { k: "fromCode", l: "Airport code", t: "text" }, { k: "fromCity", l: "City", t: "text" },
    { k: "departDate", l: "Date", t: "date" }, { k: "departTime", l: "Time", t: "time" },
    { sec: "Arrival" }, { k: "toCode", l: "Airport code", t: "text" }, { k: "toCity", l: "City", t: "text" },
    { k: "arriveDate", l: "Date", t: "date" }, { k: "arriveTime", l: "Time", t: "time" },
    { sec: "Details" }, { k: "duration", l: "Duration", t: "text" }, { k: "stops", l: "Stops", t: "text" },
    { k: "stopDetail", l: "Stop detail", t: "text", full: true }, { k: "cabin", l: "Class", t: "text" },
    { k: "seat", l: "Seat", t: "text" }, { k: "equipment", l: "Equipment", t: "text" },
    { k: "frequentFlyer", l: "Frequent flyer", t: "text" }, { k: "cost", l: "Cost", t: "number" },
    { k: "notes", l: "Notes", t: "textarea", full: true } ] },
  lodging: { store: "lodging", title: "Hotel / Lodging", fields: [
    { k: "name", l: "Name", t: "text", full: true }, { k: "confirmation", l: "Confirmation", t: "text" },
    { k: "status", l: "Status", t: "select", opt: STATUSES }, { k: "reservedFor", l: "Reserved for", t: "text" },
    { k: "address", l: "Address", t: "text", full: true }, { k: "city", l: "City / State / Zip", t: "text" },
    { k: "phone", l: "Phone", t: "text" }, { k: "checkIn", l: "Check-in", t: "date" }, { k: "checkOut", l: "Check-out", t: "date" },
    { k: "ratePerNight", l: "Rate / night", t: "number" }, { k: "rooms", l: "Rooms", t: "number" },
    { k: "lat", l: "Latitude", t: "number" }, { k: "lng", l: "Longitude", t: "number" },
    { k: "cancellation", l: "Cancellation policy", t: "text", full: true }, { k: "sensitive", l: "Mark sensitive / CUI", t: "checkbox" },
    { k: "notes", l: "Notes", t: "textarea", full: true } ] },
  transportation: { store: "transportation", title: "Transportation", fields: [
    { k: "type", l: "Type", t: "text" }, { k: "provider", l: "Provider", t: "text" },
    { k: "confirmation", l: "Confirmation", t: "text" }, { k: "status", l: "Status", t: "select", opt: STATUSES },
    { k: "pickupDate", l: "Pickup date", t: "date" }, { k: "pickupTime", l: "Pickup time", t: "time" },
    { k: "pickupLocation", l: "From", t: "text" }, { k: "dropoffLocation", l: "To", t: "text" },
    { k: "cost", l: "Cost", t: "number" }, { k: "notes", l: "Notes", t: "textarea", full: true } ] },
  reservation: { store: "reservations", title: "Reservation", fields: [
    { k: "type", l: "Type", t: "select", opt: ["Restaurant", "Tour", "Ticket", "Activity", "Other"] }, { k: "name", l: "Name", t: "text" },
    { k: "confirmation", l: "Confirmation", t: "text" }, { k: "status", l: "Status", t: "select", opt: STATUSES },
    { k: "date", l: "Date", t: "date" }, { k: "time", l: "Time", t: "time" },
    { k: "partySize", l: "Party size", t: "number" }, { k: "cost", l: "Cost", t: "number" },
    { k: "address", l: "Address", t: "text", full: true }, { k: "notes", l: "Notes", t: "textarea", full: true } ] },
  budget: { store: "budget", title: "Budget item", fields: [
    { k: "category", l: "Category", t: "select", opt: ["Flights", "Lodging", "Meals", "Transportation", "Activities", "Shopping", "Misc"] },
    { k: "label", l: "Description", t: "text", full: true }, { k: "estimated", l: "Estimated", t: "number" },
    { k: "actual", l: "Actual", t: "number" }, { k: "paid", l: "Paid", t: "checkbox" } ] },
  packing: { store: "packing", title: "Packing item", fields: [
    { k: "category", l: "Category", t: "select", opt: ["Documents", "Clothes", "Electronics", "Medication", "Toiletries", "Kids", "Weather", "Travel Day", "Other"] },
    { k: "text", l: "Item", t: "text", full: true }, { k: "done", l: "Packed", t: "checkbox" } ] },
  document: { store: "documents", title: "Document / Link", fields: [
    { k: "label", l: "Label", t: "text", full: true }, { k: "type", l: "Type", t: "select", opt: ["Confirmation", "Passport", "Ticket", "Insurance", "Map", "Screenshot", "Other"] },
    { k: "url", l: "Link URL", t: "text", full: true }, { k: "filename", l: "Attachment filename", t: "text" },
    { k: "notes", l: "Notes", t: "textarea", full: true } ] },
  note: { store: "notes", title: "Note", fields: [
    { k: "scope", l: "Scope", t: "select", opt: ["trip", "day", "activity"] }, { k: "date", l: "Date", t: "date" },
    { k: "text", l: "Note", t: "textarea", full: true } ] }
};

function openForm(kind, id, focus, presets) {
  const cfg = ENTITIES[kind]; if (!cfg) return;
  const idKey = cfg.idKey || "id";
  let rec = id != null ? cfg && DB[cfg.store].find((x) => x[idKey] === id) : null;
  const editing = !!rec;
  if (!rec) rec = Object.assign({}, presets || {});
  const fieldHTML = cfg.fields.map((f) => {
    if (f.sec) return `<div class="form-section">${esc(f.sec)}</div>`;
    const val = getPath(rec, f.k);
    const id2 = "fld_" + f.k.replace(/\W/g, "_");
    let input;
    if (f.t === "textarea") input = `<textarea id="${id2}" rows="3">${esc(val || "")}</textarea>`;
    else if (f.t === "select") input = `<select id="${id2}">${f.opt.map((o) => `<option ${o === val ? "selected" : ""}>${esc(o)}</option>`).join("")}</select>`;
    else if (f.t === "checkbox") return `<div class="field"><label class="checkrow"><input type="checkbox" id="${id2}" ${val ? "checked" : ""}> ${esc(f.l)}</label></div>`;
    else if (f.t === "tags") input = `<input id="${id2}" value="${esc((val || []).join(", "))}">`;
    else input = `<input id="${id2}" type="${f.t}" ${f.t === "number" ? 'step="any"' : ""} value="${esc(val == null ? "" : val)}">`;
    return `<div class="field ${f.full ? "" : ""}" data-full="${f.full ? 1 : 0}"><label>${esc(f.l)}</label>${input}</div>`;
  });
  // group non-full fields into rows of two
  let bodyParts = [], buffer = [];
  cfg.fields.forEach((f, i) => {
    if (f.sec) { flushBuffer(); bodyParts.push(fieldHTML[i]); return; }
    if (f.full || f.t === "textarea" || f.t === "checkbox" || f.t === "tags") { flushBuffer(); bodyParts.push(fieldHTML[i]); }
    else { buffer.push(fieldHTML[i]); if (buffer.length === 2) flushBuffer(); }
  });
  flushBuffer();
  function flushBuffer() { if (!buffer.length) return; bodyParts.push(buffer.length === 2 ? `<div class="field-row">${buffer.join("")}</div>` : buffer[0]); buffer = []; }

  openSheet((editing ? "Edit " : "Add ") + cfg.title, bodyParts.join(""),
    `${editing ? `<button class="btn danger" data-del>Delete</button>` : ""}<div class="grow"></div><button class="btn ghost" data-cancel>Cancel</button><button class="btn primary" data-save>Save</button>`);

  $("#sheet [data-cancel]").onclick = closeSheet;
  $("#sheet [data-del]") && ($("#sheet [data-del]").onclick = () => confirmDialog("Delete this " + cfg.title.toLowerCase() + "?", () => { DB[cfg.store] = DB[cfg.store].filter((x) => x[idKey] !== rec[idKey]); save(); closeSheet(); render(currentView); toast("Deleted"); }));
  $("#sheet [data-save]").onclick = () => {
    const out = editing ? rec : {};
    cfg.fields.forEach((f) => {
      if (f.sec) return;
      const node = $("#fld_" + f.k.replace(/\W/g, "_"));
      if (!node) return;
      let v;
      if (f.t === "checkbox") v = node.checked;
      else if (f.t === "number") v = node.value === "" ? null : Number(node.value);
      else if (f.t === "tags") v = node.value.split(",").map((s) => s.trim()).filter(Boolean);
      else v = node.value;
      setPath(out, f.k, v);
    });
    if (!editing) {
      out[idKey] = out[idKey] || uid(kind);
      if (kind === "activity") { out.order = (sortedDayActivities(out.date).slice(-1)[0]?.order ?? -1) + 1; out.checklist = out.checklist || []; out.links = out.links || []; }
      DB[cfg.store].push(out);
    }
    save(); closeSheet(); render(currentView); toast(cfg.title + " saved", "ok");
  };
  if (focus) { const fn = $("#fld_" + focus); fn && fn.focus(); }
}

function editTrip() {
  const t = DB.trip;
  const body = `
    <div class="field"><label>Trip title</label><input id="t_title" value="${esc(t.title || "")}"></div>
    <div class="field"><label>Destination</label><input id="t_dest" value="${esc(t.destination || "")}"></div>
    <div class="field-row"><div class="field"><label>Start date</label><input id="t_start" type="date" value="${esc(t.startDate || "")}"></div>
      <div class="field"><label>End date</label><input id="t_end" type="date" value="${esc(t.endDate || "")}"></div></div>
    <div class="field"><label>Currency</label><input id="t_cur" value="${esc(t.currency || "USD")}"></div>
    <div class="field"><label>Travelers (comma separated)</label><input id="t_trav" value="${esc((t.travelers || []).map((x) => x.name).join(", "))}"></div>
    <div class="form-section">Emergency</div>
    <div class="field-row"><div class="field"><label>Contact name</label><input id="t_ename" value="${esc((t.emergency && t.emergency.contactName) || "")}"></div>
      <div class="field"><label>Contact phone</label><input id="t_ephone" value="${esc((t.emergency && t.emergency.contactPhone) || "")}"></div></div>
    <div class="field"><label>Emergency notes</label><textarea id="t_enotes" rows="2">${esc((t.emergency && t.emergency.notes) || "")}</textarea></div>`;
  openSheet("Trip details", body, `<div class="grow"></div><button class="btn ghost" data-cancel>Cancel</button><button class="btn primary" data-save>Save</button>`);
  $("#sheet [data-cancel]").onclick = closeSheet;
  $("#sheet [data-save]").onclick = () => {
    t.title = $("#t_title").value; t.destination = $("#t_dest").value;
    t.startDate = $("#t_start").value; t.endDate = $("#t_end").value; t.currency = $("#t_cur").value || "USD";
    t.travelers = $("#t_trav").value.split(",").map((s) => s.trim()).filter(Boolean).map((name, i) => ({ id: (t.travelers[i] && t.travelers[i].id) || uid("t"), name, role: i === 0 ? "Primary" : "Traveler" }));
    t.emergency = { contactName: $("#t_ename").value, contactPhone: $("#t_ephone").value, notes: $("#t_enotes").value };
    save(); closeSheet(); render(currentView); toast("Trip updated", "ok");
  };
}

/* global handlers for inline onclick */
window.ALT = {
  del(kind, id) { const cfg = ENTITIES[kind]; const idKey = cfg.idKey || "id"; confirmDialog("Delete this " + cfg.title.toLowerCase() + "?", () => { DB[cfg.store] = DB[cfg.store].filter((x) => x[idKey] !== id); save(); render(currentView); toast("Deleted"); }); },
  cal(kind, id) { const cfg = ENTITIES[kind]; const rec = DB[cfg.store].find((x) => x.id === id); calendarFor(kind, rec); }
};

/* ============================================================
   CALENDAR (.ics)
   ============================================================ */
function icsStamp(date, time) { const d = parseDT(date, time) || new Date(); const p = (n) => String(n).padStart(2, "0"); return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}T${p(d.getHours())}${p(d.getMinutes())}00`; }
function icsEscape(s) { return String(s || "").replace(/\\/g, "\\\\").replace(/[;,]/g, (m) => "\\" + m).replace(/\n/g, "\\n"); }
function vevent(uidS, s, e, title, loc, desc) { return ["BEGIN:VEVENT", "UID:" + uidS + "@altitude", "DTSTAMP:" + icsStamp(todayISO(), "00:00"), "DTSTART:" + s, "DTEND:" + e, "SUMMARY:" + icsEscape(title), "LOCATION:" + icsEscape(loc), "DESCRIPTION:" + icsEscape(desc), "END:VEVENT"].join("\r\n"); }
function wrapICS(ev) { return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ALTITUDE//EN", "CALSCALE:GREGORIAN", ...ev, "END:VCALENDAR"].join("\r\n"); }
function calendarFor(kind, r) {
  if (!r) return; let ev = [];
  if (kind === "flight") ev = [vevent(r.id, icsStamp(r.departDate, r.departTime), icsStamp(r.arriveDate, r.arriveTime), `✈ ${r.airline} ${r.flightNumber}: ${r.fromCode}→${r.toCode}`, `${r.fromCity} → ${r.toCity}`, `Conf ${r.confirmation} · Seat ${r.seat || ""}`)];
  else if (kind === "lodging") ev = [vevent(r.id + "in", icsStamp(r.checkIn, "15:00"), icsStamp(r.checkIn, "15:30"), `🏨 Check-in: ${r.name}`, `${r.address}, ${r.city}`, `Conf ${r.confirmation}`), vevent(r.id + "out", icsStamp(r.checkOut, "11:00"), icsStamp(r.checkOut, "11:30"), `🏨 Check-out: ${r.name}`, `${r.address}, ${r.city}`, "")];
  else if (kind === "reservation") ev = [vevent(r.id, icsStamp(r.date, r.time), icsStamp(r.date, r.time), `${r.type}: ${r.name}`, r.address || "", `Conf ${r.confirmation || ""}`)];
  else if (kind === "transportation") ev = [vevent(r.id, icsStamp(r.pickupDate, r.pickupTime), icsStamp(r.pickupDate, r.pickupTime), `🚗 ${r.type}`, `${r.pickupLocation} → ${r.dropoffLocation}`, r.notes || "")];
  if (ev.length) { downloadFile((kind + "_" + (r.confirmation || r.id) + ".ics"), wrapICS(ev), "text/calendar"); toast("Calendar file downloaded", "ok"); }
}

/* ============================================================
   IMPORT / EXPORT
   ============================================================ */
function exportJSON() {
  const blob = JSON.stringify(DB, null, 2);
  downloadFile("itinerary.json", blob, "application/json");
  toast("itinerary.json exported", "ok");
}
function downloadFile(name, content, mime) { const b = new Blob([content], { type: mime }); const u = URL.createObjectURL(b); const a = document.createElement("a"); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1500); }
function handleImport(e) {
  const file = e.target.files[0]; if (!file) return;
  const r = new FileReader();
  r.onload = () => {
    let parsed;
    try { parsed = JSON.parse(r.result); } catch (err) { toast("Invalid JSON — could not parse the file", "err"); return; }
    const problems = validateImport(parsed);
    if (problems) { toast(problems, "err"); return; }
    confirmDialog("Import this itinerary? It replaces your current data (export first if unsure).", () => {
      DB = normalize(parsed); save(); activeDay = DB.days[0] ? DB.days[0].date : null; render("dashboard"); toast("Itinerary imported", "ok");
    });
  };
  r.readAsText(file);
  e.target.value = "";
}
function validateImport(obj) {
  if (typeof obj !== "object" || obj == null || Array.isArray(obj)) return "JSON must be an object with a trip and arrays.";
  if (!obj.trip && !obj.activities && !obj.flights) return "This doesn't look like an itinerary (no trip/activities/flights).";
  return null;
}

/* ============================================================
   SHEET / MODAL / TOAST / CONFIRM
   ============================================================ */
function openSheet(title, body, foot) {
  $("#sheet").innerHTML = `<div class="grip"></div><div class="shead"><h3>${esc(title)}</h3><button class="icon-btn" data-x>✕</button></div><div class="sbody">${body}</div>${foot != null ? `<div class="sfoot">${foot}</div>` : ""}`;
  $("#scrim").classList.add("show"); requestAnimationFrame(() => $("#sheet").classList.add("show"));
  document.body.style.overflow = "hidden";
  $("#sheet [data-x]").onclick = closeSheet;
}
function closeSheet() { $("#sheet").classList.remove("show"); $("#scrim").classList.remove("show"); document.body.style.overflow = ""; }
function confirmDialog(msg, onYes) {
  openSheet("Please confirm", `<p style="font-size:15px;line-height:1.5">${esc(msg)}</p>`, `<div class="grow"></div><button class="btn ghost" data-no>Cancel</button><button class="btn primary" data-yes>Confirm</button>`);
  $("#sheet [data-no]").onclick = closeSheet;
  $("#sheet [data-yes]").onclick = () => { closeSheet(); onYes && onYes(); };
}
let toastT;
function toast(msg, type = "") {
  const w = $("#toastWrap"); const el = document.createElement("div"); el.className = "toast " + type; el.textContent = msg; w.appendChild(el);
  setTimeout(() => { el.style.opacity = "0"; el.style.transform = "translateY(8px)"; setTimeout(() => el.remove(), 250); }, 2400);
}

/* ============================================================
   THEME / SEARCH / CHROME
   ============================================================ */
function applyTheme() { document.documentElement.dataset.theme = settings.theme; $("#themeBtn") && ($("#themeBtn").textContent = settings.theme === "dark" ? "☀" : "☾"); $('meta[name=theme-color]') && ($('meta[name=theme-color]').content = settings.theme === "dark" ? "#181613" : "#f6f2ea"); }
function toggleTheme() { settings.theme = settings.theme === "dark" ? "light" : "dark"; saveSettings(); applyTheme(); if (currentView === "settings") vSettings(); }
function matchSearch(o) {
  if (!searchTerm) return true;
  return JSON.stringify(o).toLowerCase().includes(searchTerm);
}
function wireChrome() {
  $("#themeBtn").onclick = toggleTheme;
  $("#fileInput").onchange = handleImport;
  $("#scrim").onclick = closeSheet;
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeSheet(); });
  $("#searchInput").oninput = debounce((e) => { searchTerm = e.target.value.trim().toLowerCase(); render(currentView); }, 200);
  $("#addBtn").onclick = () => {
    const map = { dashboard: "activity", days: "activity", reservations: null, budget: "budget", map: "activity", packing: "packing", documents: "document", notes: "note", settings: null };
    const k = map[currentView];
    if (currentView === "reservations" || k === null) {
      openSheet("Add a booking", `<div class="grid">${["flight", "lodging", "transportation", "reservation", "activity"].map((x) => `<button class="btn block" data-newk="${x}" style="justify-content:flex-start">＋ ${ENTITIES[x].title}</button>`).join("")}</div>`, "");
      $$("#sheet [data-newk]").forEach((b) => (b.onclick = () => { closeSheet(); openForm(b.dataset.newk, null, null, currentView === "days" ? { date: activeDay } : null); }));
    } else openForm(k, null, null, currentView === "days" ? { date: activeDay } : null);
  };
}
function debounce(fn, ms) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }

/* shared inline empties */
function emptyView(icon, title, sub, onAdd, addLabel) {
  $("#view").innerHTML = `<div class="view"><div class="card"><div class="empty"><div class="big">${icon}</div><h3>${esc(title)}</h3><p>${esc(sub)}</p><button class="btn primary" id="evAdd" style="margin-top:14px">${esc(addLabel)}</button></div></div></div>`;
  $("#evAdd").onclick = onAdd;
}
function emptyInline(msg) { return `<div class="card pad" style="color:var(--muted);text-align:center;font-size:13.5px">${esc(msg)}</div>`; }

/* ---------- go ---------- */
document.addEventListener("DOMContentLoaded", boot);
})();
