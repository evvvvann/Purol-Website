const YEAR = 2026;
const STORAGE_KEY = "hulamcamBookings";
const RENT_SERVICE = "Camera Rent";

// ---------- rental catalog (edit prices here) ----------
// type "camera": short = 1-2 days, long = 3+ days
// type "accessory": solo = rented alone, addon = rented together with a camera
const RENTAL_CATALOG = [
    { category: "Cameras", type: "camera", items: [
        { name: "Sony ZV-E10",  short: 600, long: 550 },
        { name: "Sony A6000",   short: 550, long: 500 },
        { name: "Canon 700D",   short: 500, long: 450 },
        { name: "Nikon D5200",  short: 500, long: 450 },
    ]},
    { category: "Action & Pocket Cameras", type: "camera", items: [
        { name: "DJI Osmo Pocket 2", short: 400, long: 350 },
        { name: "Insta360 X3",       short: 400, long: 350 },
        { name: "DJI Action 3",      short: 400, long: 350 },
    ]},
    { category: "Lenses", type: "accessory", items: [
        { name: "Sony 18-105mm f4 G OSS",        solo: 300, addon: 250 },
        { name: "Sigma 30mm f1.4 + VND Filter",  solo: 200, addon: 150 },
        { name: "Nikon 70-300mm f4.5-5.6 ED VR", solo: 200, addon: 150 },
    ]},
    { category: "Tripods", type: "accessory", items: [
        { name: "Octopus Tripod",       solo: 150, addon: 100 },
        { name: "Generic Tripod",       solo: 150, addon: 100 },
        { name: "SmallRig Tripod",      solo: 250, addon: 200 },
        { name: "Ulanzi Studio Tripod", solo: 300, addon: 250 },
    ]},
    { category: "Lighting, Audio & Accessories", type: "accessory", items: [
        { name: "Ziditech Studio Light", solo: 300, addon: 250 },
        { name: "Portable LED Panel",    solo: 100, addon: 50  },
        { name: "Wireless Microphone",   solo: 200, addon: 150 },
        { name: "Shotgun Microphone",    solo: 300, addon: 250 },
        { name: "Viltrox Monitor",       solo: 250, addon: 200 },
    ]},
];

// quick lookup: item name -> { item, cat }
const rentalLookup = new Map();
RENTAL_CATALOG.forEach(cat => cat.items.forEach(item => rentalLookup.set(item.name, { item, cat })));

const defaultBookings = [
    { name: "Angela", service: "Photoshoot",     date: "2026-11-07", time: "09:00" },
    { name: "Jason",  service: "Camera Rent",    date: "2026-11-10", time: "14:00" },
    { name: "Jester", service: "Cinematography", date: "2026-11-26", time: "10:30" },
];

const makeId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

// ---------- load / save ----------
let bookings;
try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    bookings = Array.isArray(stored) ? stored : defaultBookings;
} catch {
    bookings = defaultBookings;
}
// every booking needs an id so it can be cancelled
bookings = bookings.map(b => ({ ...b, id: b.id || makeId() }));

function saveBookings() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings)); } catch {}
}

// ---------- elements ----------
const allEl         = document.getElementById("allSchedules");
const daysEl        = document.getElementById("calendarDays");
const monthLabel    = document.getElementById("monthLabel");
const prevBtn       = document.getElementById("prevMonth");
const nextBtn       = document.getElementById("nextMonth");
const detailsEl     = document.getElementById("details");
const modal         = document.getElementById("bookingModal");
const form          = document.getElementById("bookingForm");
const modalDate     = document.getElementById("modalDate");
const nameInput     = document.getElementById("clientName");
const timeInput     = document.getElementById("bookingTime");
const rentalFields  = document.getElementById("rentalFields");
const rentalSummary = document.getElementById("rentalSummary");
const rentalError   = document.getElementById("rentalError");
const gearModal     = document.getElementById("gearModal");
const rentDays      = document.getElementById("rentDays");
const rentalList    = document.getElementById("rentalList");
const rentalTotal   = document.getElementById("rentalTotal");
const confirmModal  = document.getElementById("confirmModal");
const confirmText   = document.getElementById("confirmText");

// ---------- date / time / money helpers ----------
const pad = n => String(n).padStart(2, "0");
const toISO = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
const money = n => "₱" + n.toLocaleString("en-PH");
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

const now = new Date();
const todayISO = toISO(now.getFullYear(), now.getMonth(), now.getDate());

// start on the current month if we're in 2026, otherwise January
let viewMonth = now.getFullYear() === YEAR ? now.getMonth() : 0;
let selectedDate = null;

function prettyDate(iso) {
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString("en-US", {
        month: "long", day: "numeric", year: "numeric",
    });
}

// "14:30" -> "2:30 PM"
function prettyTime(t) {
    if (!t) return "";
    const [h, m] = t.split(":").map(Number);
    return `${h % 12 || 12}:${pad(m)} ${h >= 12 ? "PM" : "AM"}`;
}

function el(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;      // textContent keeps typed names safe
    if (className) node.className = className;
    return node;
}

// ---------- calendar ----------
function renderCalendar() {
    monthLabel.textContent = new Date(YEAR, viewMonth).toLocaleDateString("en-US", {
        month: "long", year: "numeric",
    });

    prevBtn.classList.toggle("disabled", viewMonth === 0);
    nextBtn.classList.toggle("disabled", viewMonth === 11);

    daysEl.querySelectorAll(".day").forEach(d => d.remove());

    const firstDay = new Date(YEAR, viewMonth, 1).getDay();
    const total = new Date(YEAR, viewMonth + 1, 0).getDate();

    for (let i = 0; i < firstDay; i++) {
        daysEl.appendChild(el("h5", "", "day empty"));
    }

    for (let d = 1; d <= total; d++) {
        const iso = toISO(YEAR, viewMonth, d);
        const booked = bookings.some(b => b.date === iso);

        const day = el("h5", String(d), "day");
        day.dataset.date = iso;
        day.tabIndex = 0;
        day.setAttribute("role", "button");
        day.setAttribute("aria-label", prettyDate(iso) + (booked ? ", booked" : ""));

        if (booked) day.classList.add("booked");
        if (iso === todayISO) day.classList.add("today");
        if (iso === selectedDate) day.classList.add("selected");

        daysEl.appendChild(day);
    }
}

// ---------- details panel ----------
function renderDetails() {
    detailsEl.replaceChildren();

    if (!selectedDate) {
        detailsEl.append(
            el("h3", "Schedule Details"),
            el("p", "Click a date to see its schedule or to book it.")
        );
        return;
    }

    detailsEl.append(el("h3", prettyDate(selectedDate)));

    // earliest time first
    const list = bookings
        .filter(b => b.date === selectedDate)
        .sort((a, b) => (a.time || "").localeCompare(b.time || ""));

    if (list.length === 0) {
        detailsEl.append(el("p", "No bookings on this date yet."));
    }

    list.forEach(b => {
        const entry = el("div", "", "entry");
        entry.append(el("h4", `${b.name}'s Schedule`));
        entry.append(el("p", `Date: ${prettyDate(b.date)}`));
        if (b.time) entry.append(el("p", `Time: ${prettyTime(b.time)}`));
        entry.append(el("p", `Service: ${b.service}`));

        if (b.rental) {
            entry.append(el("p", `Rental period: ${plural(b.rental.days, "day")}`));
            entry.append(el("p", `Equipment: ${b.rental.items.map(i => i.name).join(", ")}`));
            entry.append(el("p", `Total: ${money(b.rental.total)}`));
        }

        const cancel = el("button", "Cancel Schedule", "cancel_btn");
        cancel.type = "button";
        cancel.addEventListener("click", () => cancelBooking(b.id));
        entry.append(cancel);

        detailsEl.append(entry);
    });

    const book = el("button", "Book this date", "book_btn");
    book.type = "button";
    book.addEventListener("click", () => openModal(selectedDate));
    detailsEl.append(book);
}

// ---------- list of every schedule ----------
function renderAllSchedules() {
    const scrollTop = allEl.scrollTop;   // keep scroll position after updates
    allEl.replaceChildren();

    if (bookings.length === 0) {
        allEl.append(el("p", "No schedules yet."));
        return;
    }

    const sorted = [...bookings].sort((a, b) =>
        (a.date + (a.time || "")).localeCompare(b.date + (b.time || ""))
    );

    sorted.forEach(b => {
        const item = el("button", "", "all_item");
        item.type = "button";
        item.append(
            el("strong", prettyDate(b.date) + (b.time ? ` · ${prettyTime(b.time)}` : "")),
            el("span", `${b.name} — ${b.service}`)
        );

        if (b.rental) {
            item.append(el("span",
                `${plural(b.rental.items.length, "item")} · ${plural(b.rental.days, "day")} · ${money(b.rental.total)}`
            ));
        }

        // clicking an entry jumps to that date
        item.addEventListener("click", () => {
            const [y, m] = b.date.split("-").map(Number);
            if (y !== YEAR) return;
            viewMonth = m - 1;
            selectDate(b.date);
        });

        allEl.append(item);
    });

    allEl.scrollTop = scrollTop;
}

function selectDate(iso) {
    selectedDate = iso;
    renderCalendar();
    renderDetails();
    const day = daysEl.querySelector(`[data-date="${iso}"]`);
    if (day) day.focus();
}

// ---------- click a date (mouse or keyboard) ----------
daysEl.addEventListener("click", e => {
    const day = e.target.closest(".day");
    if (day && !day.classList.contains("empty")) selectDate(day.dataset.date);
});

daysEl.addEventListener("keydown", e => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const day = e.target.closest(".day");
    if (day && !day.classList.contains("empty")) {
        e.preventDefault();
        selectDate(day.dataset.date);
    }
});

// ---------- month navigation (Jan - Dec 2026) ----------
prevBtn.addEventListener("click", () => {
    if (viewMonth > 0) { viewMonth--; renderCalendar(); }
});

nextBtn.addEventListener("click", () => {
    if (viewMonth < 11) { viewMonth++; renderCalendar(); }
});

// ---------- service buttons ----------
const getService = () => form.querySelector('input[name="service"]:checked').value;

// ---------- rental equipment (checkbox list in its own popup) ----------
function buildRentalList() {
    RENTAL_CATALOG.forEach(cat => {
        rentalList.append(el("h4", cat.category));

        cat.items.forEach(item => {
            const label = el("label", "", "rental_item");
            const box = document.createElement("input");
            box.type = "checkbox";
            box.value = item.name;
            box.addEventListener("change", updateRental);

            label.append(box, el("span", item.name), el("span", "", "rental_price"));
            rentalList.append(label);
        });
    });
}

function rateFor({ item, cat }, days, hasCamera) {
    if (cat.type === "camera") return days >= 3 ? item.long : item.short;
    return hasCamera ? item.addon : item.solo;
}

// reads the current selection and works out the rates + total
function getRentalState() {
    const days = Math.max(1, parseInt(rentDays.value, 10) || 1);
    const chosen = [...rentalList.querySelectorAll("input:checked")]
        .map(box => rentalLookup.get(box.value));
    const hasCamera = chosen.some(c => c.cat.type === "camera");

    const items = chosen.map(c => ({ name: c.item.name, rate: rateFor(c, days, hasCamera) }));
    const total = items.reduce((sum, i) => sum + i.rate, 0) * days;

    return { days, items, total, hasCamera };
}

function updateRental() {
    const isRent = getService() === RENT_SERVICE;
    rentalFields.hidden = !isRent;
    if (!isRent) return;

    const state = getRentalState();
    if (state.items.length) rentalError.hidden = true;

    // show the rate that currently applies next to every item
    rentalList.querySelectorAll(".rental_item").forEach(label => {
        const box = label.querySelector("input");
        const rate = rateFor(rentalLookup.get(box.value), state.days, state.hasCamera);
        label.querySelector(".rental_price").textContent = `${money(rate)}/day`;
    });

    rentalTotal.textContent = state.items.length
        ? `Total: ${money(state.total)} for ${plural(state.days, "day")}`
        : "Select the equipment you want to rent.";

    // short summary shown inside the booking form
    rentalSummary.textContent = state.items.length
        ? `${plural(state.items.length, "item")} · ${plural(state.days, "day")} · ${money(state.total)} (click Camera Rent to edit)`
        : "No equipment selected yet. Click Camera Rent to choose.";
}

function openGear() {
    updateRental();
    gearModal.hidden = false;
}

function closeGear() {
    gearModal.hidden = true;
    updateRental();
}

function resetRental() {
    rentalList.querySelectorAll("input").forEach(box => { box.checked = false; });
    rentDays.value = 1;
}

form.querySelectorAll('input[name="service"]').forEach(radio => {
    radio.addEventListener("change", updateRental);
});
rentDays.addEventListener("input", updateRental);

// clicking "Camera Rent" opens the equipment popup right away
document.getElementById("svcRent").addEventListener("click", openGear);

document.getElementById("gearDone").addEventListener("click", closeGear);
document.getElementById("gearClear").addEventListener("click", () => {
    resetRental();
    updateRental();
});
gearModal.addEventListener("click", e => { if (e.target === gearModal) closeGear(); });
buildRentalList();

// ---------- custom confirm popup ----------
let confirmResolve = null;

function askConfirm(message) {
    confirmText.textContent = message;
    confirmModal.hidden = false;
    document.getElementById("confirmNo").focus();
    return new Promise(resolve => { confirmResolve = resolve; });
}

function closeConfirm(result) {
    confirmModal.hidden = true;
    if (confirmResolve) {
        confirmResolve(result);
        confirmResolve = null;
    }
}

document.getElementById("confirmYes").addEventListener("click", () => closeConfirm(true));
document.getElementById("confirmNo").addEventListener("click", () => closeConfirm(false));
confirmModal.addEventListener("click", e => { if (e.target === confirmModal) closeConfirm(false); });

// ---------- cancel a booking ----------
async function cancelBooking(id) {
    const b = bookings.find(item => item.id === id);
    if (!b) return;

    const when = b.time ? ` at ${prettyTime(b.time)}` : "";
    const ok = await askConfirm(`Cancel ${b.name}'s ${b.service} on ${prettyDate(b.date)}${when}?`);
    if (!ok) return;

    bookings = bookings.filter(item => item.id !== id);
    saveBookings();
    renderCalendar();
    renderDetails();
    renderAllSchedules();
}

// ---------- booking form ----------
function openModal(iso) {
    modalDate.textContent = `Date: ${prettyDate(iso)}`;
    form.reset();                  // resets name, time and picks Photoshoot again
    resetRental();                 // the equipment popup is outside the form
    timeInput.setCustomValidity("");
    rentalError.hidden = true;
    gearModal.hidden = true;
    updateRental();
    modal.hidden = false;
    nameInput.focus();
}

function closeModal() {
    gearModal.hidden = true;
    modal.hidden = true;
}

timeInput.addEventListener("input", () => timeInput.setCustomValidity(""));

form.addEventListener("submit", e => {
    e.preventDefault();

    const name = nameInput.value.trim();
    if (!name) { nameInput.focus(); return; }

    const time = timeInput.value;

    // don't allow two bookings at the same time on the same date
    if (bookings.some(b => b.date === selectedDate && b.time === time)) {
        timeInput.setCustomValidity("That time is already booked on this date.");
        timeInput.reportValidity();
        return;
    }

    // equipment details are only saved for Camera Rent bookings
    let rental = null;
    if (getService() === RENT_SERVICE) {
        const state = getRentalState();
        if (state.items.length === 0) {
            rentalError.hidden = false;
            return;
        }
        rental = { days: state.days, items: state.items, total: state.total };
    }

    bookings.push({
        id: makeId(),
        name,
        service: getService(),
        date: selectedDate,
        time,
        rental,
    });

    saveBookings();
    renderCalendar();
    renderDetails();
    renderAllSchedules();
    closeModal();
});

document.getElementById("cancelBtn").addEventListener("click", closeModal);
modal.addEventListener("click", e => { if (e.target === modal) closeModal(); });

document.addEventListener("keydown", e => {
    if (e.key !== "Escape") return;
    if (!gearModal.hidden) { closeGear(); return; }   // close only the top popup
    closeModal();
    closeConfirm(false);
});

// ---------- start ----------
renderCalendar();
renderDetails();
renderAllSchedules();

// ---------- inquiry popup ----------
const inquiryLink  = document.getElementById("inq-btn");
const inquiryModal = document.querySelector(".modal-inquiry");
const inquiryForm  = document.getElementById("inquiryForm");

function closeInquiry() {
    inquiryModal.classList.remove("show");
}

inquiryLink.addEventListener("click", e => {
    e.preventDefault();
    inquiryModal.classList.add("show");
});

inquiryForm.addEventListener("submit", e => {
    e.preventDefault();
    inquiryForm.reset();
    closeInquiry();
});

inquiryModal.addEventListener("click", e => { if (e.target === inquiryModal) closeInquiry(); });
document.addEventListener("keydown", e => { if (e.key === "Escape") closeInquiry(); });
document.getElementById("inqClose").addEventListener("click", closeInquiry);

// ---------- mobile menu ----------
const menuBtn = document.getElementById("menuBtn");
const mainNav = document.querySelector("header nav");

if (menuBtn && mainNav) {
    menuBtn.addEventListener("click", () => {
        const open = mainNav.classList.toggle("open");
        menuBtn.setAttribute("aria-expanded", open);
    });

    // close the menu after tapping a link
    mainNav.addEventListener("click", e => {
        if (e.target.closest("a")) {
            mainNav.classList.remove("open");
            menuBtn.setAttribute("aria-expanded", "false");
        }
    });
}