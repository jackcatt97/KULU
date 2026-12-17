/* ------------------------------------------------------------------
   KULU site settings. Edit these, commit and push: Vercel redeploys.
   ------------------------------------------------------------------ */

// Formspree form ID: the last part of your form's endpoint, https://formspree.io/f/<ID>
const FORMSPREE_ID = "xkjjvzyz";

// Contact details shown in the "Say hello" section and in the form's error message
const CONFIG = {
  EMAIL: "info@kulugroup.co.za",
  WHATSAPP: "+27 63 281 7102",
  PARTNER_EMAIL: "taylor@kulugroup.co.za",

  // Online booking (the KULU web app). The website's "Book a wash" buttons and the
  // kulugroup.co.za/book link (used by the QR codes) go here once BOOKING_OPENS has passed.
  // Until then, and while BOOKING_URL is empty, they say "Booking opens 11 January".
  BOOKING_URL: "",
  BOOKING_OPENS: "2027-01-11T00:00:00+02:00",

  // App store links. Leave empty until the app is live: the buttons and the
  // QR code (kulugroup.co.za/app) then show a "coming soon" page instead.
  APP_STORE_URL: "",
  PLAY_STORE_URL: "",

  // KULU @FitLife opening hours for the "Open now" badge (24-hour, Cape Town time).
  // One entry per day; null means closed.
  HOURS: {
    Monday: ["07:00", "17:00"],
    Tuesday: ["07:00", "17:00"],
    Wednesday: ["07:00", "17:00"],
    Thursday: ["07:00", "17:00"],
    Friday: ["07:00", "17:00"],
    Saturday: ["07:00", "14:00"],
    Sunday: null
  },

  // When the site opens, in Cape Town time (+02:00). Until then the homepage shows a
  // countdown and the site card says "Opening 11 January"; afterwards, "Open now" / "Closed now"
  OPENING_AT: "2027-01-11T09:00:00+02:00"
};

/* ------------------------------------------------------------------ */

// Render contact details from CONFIG
function hrefFor(key, value) {
  if (key === "WHATSAPP") return "https://wa.me/" + value.replace(/\D/g, "");
  return "mailto:" + value;
}
document.querySelectorAll("[data-config]").forEach(function (a) {
  var value = CONFIG[a.dataset.config];
  if (!value) return;
  a.textContent = value;
  a.href = hrefFor(a.dataset.config, value);
});
var yr = document.getElementById("yr");
if (yr) yr.textContent = new Date().getFullYear();

// Online booking: switch every "Book" button, QR and label to live once booking opens
var bookingLive = !!CONFIG.BOOKING_URL && Date.now() >= new Date(CONFIG.BOOKING_OPENS).getTime();
if (bookingLive) {
  document.querySelectorAll("[data-book-text]").forEach(function (el) { el.textContent = el.dataset.bookText; });
  document.querySelectorAll("[data-book]").forEach(function (a) {
    a.href = CONFIG.BOOKING_URL; a.classList.remove("soon"); a.removeAttribute("aria-disabled");
  });
  document.querySelectorAll("[data-book-qr]").forEach(function (q) { q.classList.remove("soon"); });
  document.querySelectorAll("[data-book-hide]").forEach(function (el) { el.hidden = true; });
}
// kulugroup.co.za/book: forward to the web app once booking is open
if (document.body.hasAttribute("data-book-redirect") && bookingLive) location.replace(CONFIG.BOOKING_URL);

// App store buttons: real store links once CONFIG has them, otherwise "Coming soon" and not clickable
document.querySelectorAll("[data-store]").forEach(function (a) {
  var url = CONFIG[a.dataset.store], label = a.querySelector("[data-store-label]");
  if (url) { a.href = url; return; }
  a.removeAttribute("href"); a.setAttribute("aria-disabled", "true"); a.classList.add("soon");
  if (label) label.textContent = "Coming soon to";
});

// Until the app is live the page shows "App coming soon" (the default in the HTML).
// As soon as either store link is set, swap in the live wording and links.
if (CONFIG.APP_STORE_URL || CONFIG.PLAY_STORE_URL) {
  document.querySelectorAll("[data-live-text]").forEach(function (el) {
    el.textContent = el.dataset.liveText;
    if (el.dataset.liveHref) el.href = el.dataset.liveHref;
    el.classList.remove("soon"); el.removeAttribute("aria-disabled");
  });
  document.querySelectorAll(".qr-wrap").forEach(function (q) { q.classList.remove("soon"); });
  document.querySelectorAll("[data-hide-live]").forEach(function (el) { el.hidden = true; });
}

// /app (the QR code target): send phones to the right store
if (document.body.hasAttribute("data-app-redirect")) {
  var ua = navigator.userAgent, target = "";
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) target = CONFIG.APP_STORE_URL;
  else if (/Android/.test(ua)) target = CONFIG.PLAY_STORE_URL;
  if (target) location.replace(target);
  else document.body.classList.add("show-stores");
}

// Opening countdown, then the "Open now" badge (CONFIG.OPENING_AT and HOURS)
var openingAt = CONFIG.OPENING_AT ? new Date(CONFIG.OPENING_AT) : null;
var countdown = document.querySelector("[data-countdown]");
function pad(n) { return (n < 10 ? "0" : "") + n; }
function renderStatus() {
  var notYet = openingAt && Date.now() < openingAt.getTime();
  if (countdown) {
    countdown.hidden = !notYet;
    var heroStatus = countdown.parentNode.querySelector("[data-open-status]");
    if (heroStatus) heroStatus.hidden = notYet;
  }
  document.querySelectorAll("[data-open-status]").forEach(function (el) { renderBadge(el, notYet); });
  return notYet;
}
function tickCountdown() {
  var ms = openingAt.getTime() - Date.now();
  if (ms <= 0) { clearInterval(cdTimer); renderStatus(); return; }
  var left = Math.ceil(ms / 1000);
  var parts = { d: Math.floor(left / 86400), h: Math.floor(left / 3600) % 24, m: Math.floor(left / 60) % 60, s: left % 60 };
  countdown.querySelectorAll("[data-cd]").forEach(function (b) {
    var v = pad(parts[b.dataset.cd]);
    if (b.textContent === v) return;
    b.textContent = v;
    b.classList.remove("tick"); void b.offsetWidth; b.classList.add("tick"); // replay the flip-in
  });
}
if (renderStatus() && countdown) { tickCountdown(); var cdTimer = setInterval(tickCountdown, 1000); }

function renderBadge(el, notYet) {
  var text = el.querySelector(".status-text"), suffix = el.closest(".hero") ? " · KULU @FitLife" : "";
  el.classList.toggle("soon", notYet);
  if (notYet) {
    text.innerHTML = "<b>Opening " + new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", timeZone: "Africa/Johannesburg" }).format(openingAt) + "</b>" + suffix;
    return;
  }
  var days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var fmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Johannesburg", weekday: "long", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  var bits = {}; fmt.formatToParts(new Date()).forEach(function (x) { bits[x.type] = x.value; });
  var today = days.indexOf(bits.weekday), now = bits.hour + ":" + bits.minute, hrs = CONFIG.HOURS[days[today]];
  var isOpen = !!hrs && now >= hrs[0] && now < hrs[1];
  el.classList.toggle("open", isOpen);
  if (isOpen) { text.innerHTML = "<b>Open now</b> · until " + hrs[1] + suffix; return; }
  // closed: find the next opening time
  var next = "";
  if (hrs && now < hrs[0]) next = hrs[0];
  else for (var i = 1; i <= 7; i++) {
    var d = days[(today + i) % 7], h = CONFIG.HOURS[d];
    if (h) { next = (i === 1 ? "tomorrow" : d) + " " + h[0]; break; }
  }
  text.innerHTML = "Closed now" + (next ? " · opens " + next : "") + suffix;
}

// Pop-up panels (e.g. "More about this KULU"). data-dialog-focus jumps to a part of the panel
document.querySelectorAll("[data-dialog]").forEach(function (btn) {
  var d = document.getElementById(btn.dataset.dialog);
  if (!d || !d.showModal) return;
  btn.addEventListener("click", function () {
    d.showModal();
    var target = btn.dataset.dialogFocus && document.getElementById(btn.dataset.dialogFocus);
    if (target) { target.scrollIntoView({ block: "center" }); target.focus(); target.classList.add("hl"); setTimeout(function () { target.classList.remove("hl"); }, 1600); }
  });
});
document.querySelectorAll("dialog").forEach(function (d) {
  d.addEventListener("click", function (e) { if (e.target === d || e.target.closest("[data-dialog-close]")) d.close(); });
});

// Hero headline: rotate the second word (train, gym, shop) every 2 seconds
document.querySelectorAll("[data-rotate]").forEach(function (box) {
  var words = [].slice.call(box.children), i = 0;
  if (words.length < 2) return;
  setInterval(function () {
    if (document.hidden) return;
    var cur = words[i]; i = (i + 1) % words.length; var next = words[i];
    cur.classList.remove("on"); cur.classList.add("out");
    next.classList.remove("out"); next.classList.add("on");
    // once it has rolled away, send it back underneath without animating
    setTimeout(function () { cur.classList.add("reset"); cur.classList.remove("out"); void cur.offsetWidth; cur.classList.remove("reset"); }, 600);
  }, 2000);
});

// Copy buttons
document.querySelectorAll("[data-copy]").forEach(function (b) {
  b.addEventListener("click", function () {
    var el = document.getElementById(b.dataset.copy), t = el.textContent.trim();
    function done() { b.textContent = "Copied"; setTimeout(function () { b.textContent = "Copy"; }, 1600); }
    function sel() { var r = document.createRange(); r.selectNodeContents(el); var s = getSelection(); s.removeAllRanges(); s.addRange(r); b.textContent = "Selected"; }
    try { navigator.clipboard.writeText(t).then(done, sel); } catch (e) { sel(); }
  });
});

// Mobile menu
var menuBtn = document.querySelector(".menu-btn"), mnav = document.getElementById("mnav");
if (menuBtn && mnav) {
function setMenu(open) {
  menuBtn.setAttribute("aria-expanded", open);
  menuBtn.querySelector(".vh").textContent = open ? "Close menu" : "Menu";
  mnav.hidden = !open;
}
menuBtn.addEventListener("click", function () { setMenu(mnav.hidden); });
mnav.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
document.addEventListener("keydown", function (e) {
  if (e.key === "Escape" && !mnav.hidden) { setMenu(false); menuBtn.focus(); }
});
document.addEventListener("click", function (e) {
  if (!mnav.hidden && !e.target.closest("nav")) setMenu(false);
});
matchMedia("(min-width: " + (mnav.dataset.bp || "641px") + ")").addEventListener("change", function (e) { if (e.matches) setMenu(false); });
}

// Form: enquiry type toggle
var form = document.getElementById("f");
if (form) {
var tp = document.getElementById("t-partner"), tn = document.getElementById("t-news"),
    sw = document.getElementById("site-wrap");
function sync() { sw.hidden = !tp.checked; }
tp.addEventListener("change", sync); tn.addEventListener("change", sync);

// "Book a site visit" scrolls to the form (via #hello) and picks the partner option
document.querySelectorAll("[data-partner]").forEach(function (a) {
  a.addEventListener("click", function () { tp.checked = true; sync(); });
});
// Buttons that jump to the form with an option chosen, e.g. data-pick="t-news"
document.querySelectorAll("[data-pick]").forEach(function (a) {
  a.addEventListener("click", function () { var r = document.getElementById(a.dataset.pick); if (r) { r.checked = true; sync(); } });
});
sync();

// Form: send to Formspree
var ok = document.getElementById("f-ok"), err = document.getElementById("f-err"),
    sendBtn = form.querySelector('button[type="submit"]');
form.action = "https://formspree.io/f/" + FORMSPREE_ID;

form.addEventListener("submit", function (e) {
  e.preventDefault();
  var n = document.getElementById("f-name"), m = document.getElementById("f-email");
  if (!n.value.trim()) { n.focus(); return; }
  if (!m.value.includes("@")) { m.focus(); return; }

  var data = new FormData(form);
  if (!tp.checked) data.delete("site");
  data.append("_subject", "KULU website: " + data.get("enquiry_type"));

  ok.hidden = true; err.hidden = true;
  sendBtn.disabled = true; sendBtn.textContent = "Sending…";

  fetch(form.action, { method: "POST", body: data, headers: { Accept: "application/json" } })
    .then(function (res) {
      if (!res.ok) throw new Error("Formspree responded " + res.status);
      form.reset(); sync();
      ok.hidden = false;
    })
    .catch(function () { err.hidden = false; })
    .finally(function () { sendBtn.disabled = false; sendBtn.textContent = "Send"; });
});
}
