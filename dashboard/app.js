import { firebaseConfig, FIELDS, MAP_CENTER } from "./firebase-config.js";

const BLOOD_TYPES = ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"];
const $ = (id) => document.getElementById(id);
const demo = new URLSearchParams(location.search).has("demo") || firebaseConfig.apiKey === "YOUR_API_KEY";

const state = { users: [], requests: [], tab: "requests", map: null, layer: null, chart: null };

/* ---------- helpers ---------- */
const toDate = (v) => (v?.toDate ? v.toDate() : v ? new Date(v) : null);
const norm = (s) => String(s ?? "").trim().toLowerCase();
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const normType = (s) => {
  const t = String(s ?? "").toUpperCase().replace(/\s/g, "").replace("POSITIVE", "+").replace("NEGATIVE", "-");
  return BLOOD_TYPES.includes(t) ? t : "";
};
const coords = (d, f) => {
  const g = d.location;
  const lat = d[f.lat] ?? g?.latitude ?? g?.lat;
  const lng = d[f.lng] ?? g?.longitude ?? g?.lng;
  return typeof lat === "number" && typeof lng === "number" ? [lat, lng] : null;
};
const fmtDate = (d) => (d ? d.toLocaleString("en-PH", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "–");
const dayKey = (d) => d.toLocaleDateString("en-CA");

function mapUser(id, d) {
  const f = FIELDS.user;
  return {
    id,
    name: d[f.name] || "Unnamed",
    isDonor: norm(d[f.role]).includes("donor"),
    role: norm(d[f.role]).includes("donor") ? "Donor" : "Blood seeker",
    bloodType: normType(d[f.bloodType]),
    createdAt: toDate(d[f.createdAt]),
    joinedLabel: typeof d.joinedDate === "string" ? d.joinedDate : "",
    pos: coords(d, f),
    available: d[f.available] !== false,
  };
}
function mapRequest(id, d) {
  const f = FIELDS.request;
  // The app marks a request done with fulfilled: true (there is no status field).
  const status = d[f.fulfilled] === true ? "fulfilled" : norm(d[f.status]) || "open";
  return {
    id,
    bloodType: normType(d[f.bloodType]),
    status,
    isOpen: status === "open" || status === "pending" || status === "active",
    isFulfilled: status === "fulfilled" || status === "completed",
    hospital: d[f.hospital] || d[f.location] || "",
    urgency: d[f.urgency] || "",
    createdAt: toDate(d[f.createdAt]),
    pos: coords(d, f),
  };
}

/* ---------- render ---------- */
function render() {
  const { users, requests } = state;
  const donors = users.filter((u) => u.isDonor);
  const availableDonors = donors.filter((u) => u.available);
  const open = requests.filter((r) => r.isOpen);
  const fulfilled = requests.filter((r) => r.isFulfilled);
  const dayAgo = Date.now() - 864e5;
  const stale = open.filter((r) => r.createdAt && r.createdAt.getTime() < dayAgo);

  $("kUsers").textContent = users.length;
  $("kUsersSub").textContent = `${donors.length} donors, ${users.length - donors.length} blood seekers`;
  $("kOpen").textContent = open.length;
  $("kOpenSub").textContent = stale.length ? `${stale.length} waiting more than 24 hours` : "None waiting over 24 hours";
  $("kOpenSub").className = "k-sub" + (stale.length ? " bad" : "");
  $("kRate").textContent = requests.length ? Math.round((fulfilled.length / requests.length) * 100) + "%" : "–";
  $("kRateSub").textContent = `${fulfilled.length} of ${requests.length} requests`;
  $("kDonors").textContent = availableDonors.length;
  $("kDonorsSub").textContent = donors.length - availableDonors.length ? `${donors.length - availableDonors.length} marked unavailable` : "All marked available";

  renderBoard(availableDonors, open);
  renderTrend();
  renderMap(availableDonors, open);
  renderTable();
}

function renderBoard(donors, open) {
  const rows = BLOOD_TYPES.map((t) => ({
    t, d: donors.filter((u) => u.bloodType === t).length, r: open.filter((x) => x.bloodType === t).length,
  }));
  const max = Math.max(1, ...rows.map((x) => Math.max(x.d, x.r)));
  $("board").innerHTML =
    `<div class="board-head"><span></span><span>Donors</span><span>Open requests</span><span></span></div>` +
    rows.map((x) => {
      const short = x.r > x.d;
      const note = short ? `Short by ${x.r - x.d}` : x.r === 0 ? "No open requests" : "Covered";
      return `<div class="bt-row">
        <span class="bt-label">${x.t}</span>
        <div class="bt-side left"><span class="bt-count">${x.d}</span><div class="bar don" style="width:${(x.d / max) * 100}%"></div></div>
        <div class="bt-side"><div class="bar req" style="width:${(x.r / max) * 100}%"></div><span class="bt-count">${x.r}</span></div>
        <span class="bt-note ${short ? "short" : ""}">${note}</span>
      </div>`;
    }).join("");
}

function renderTrend() {
  if (typeof Chart === "undefined") { $("trend").replaceWith(Object.assign(document.createElement("p"), { className: "muted", textContent: "Chart couldn't load. Check your internet connection." })); return; }
  const days = [];
  for (let i = 29; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); days.push(dayKey(d)); }
  const count = (list) => {
    const m = Object.fromEntries(days.map((k) => [k, 0]));
    list.forEach((x) => { if (x.createdAt && m[dayKey(x.createdAt)] !== undefined) m[dayKey(x.createdAt)]++; });
    return days.map((k) => m[k]);
  };
  const labels = days.map((k) => k.slice(5));
  const data = {
    labels,
    datasets: [
      { label: "New requests", data: count(state.requests), borderColor: "#b3122d", backgroundColor: "#b3122d", tension: .3, pointRadius: 2 },
      { label: "New sign-ups", data: count(state.users), borderColor: "#0f7b6c", backgroundColor: "#0f7b6c", tension: .3, pointRadius: 2 },
    ],
  };
  // The app doesn't store a sign-up timestamp yet, so hide an all-zero sign-up line.
  if (!state.users.some((u) => u.createdAt)) data.datasets.pop();
  if (state.chart) { state.chart.data = data; state.chart.update(); return; }
  state.chart = new Chart($("trend"), {
    type: "line", data,
    options: {
      responsive: true, maintainAspectRatio: false, interaction: { mode: "index", intersect: false },
      plugins: { legend: { position: "bottom" } },
      scales: { y: { beginAtZero: true, ticks: { precision: 0 } }, x: { ticks: { maxTicksLimit: 8 } } },
    },
  });
}

function renderMap(donors, open) {
  if (typeof L === "undefined") { $("map").textContent = "Map couldn't load. Check your internet connection."; return; }
  if (!state.map) {
    state.map = L.map("map").setView(MAP_CENTER, 12);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "&copy; OpenStreetMap contributors", maxZoom: 18 }).addTo(state.map);
    state.layer = L.layerGroup().addTo(state.map);
  }
  state.layer.clearLayers();
  const pin = (pos, color, html) => L.circleMarker(pos, { radius: 7, color: "#fff", weight: 2, fillColor: color, fillOpacity: .95 }).bindPopup(html).addTo(state.layer);
  donors.forEach((u) => u.pos && pin(u.pos, "#0f7b6c", `<b>${esc(u.name)}</b><br>Donor ${esc(u.bloodType)}`));
  open.forEach((r) => r.pos && pin(r.pos, "#b3122d", `<b>${esc(r.bloodType || "?")} needed</b><br>${esc(r.hospital)}`));
}

function renderTable() {
  const q = norm($("search").value);
  const isReq = state.tab === "requests";
  let rows, head;
  if (isReq) {
    head = ["Requested", "Blood type", "Hospital", "Urgency", "Status"];
    rows = state.requests.filter((r) => !q || norm(r.hospital + r.bloodType + r.status + r.urgency).includes(q))
      .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0))
      .map((r) => [fmtDate(r.createdAt), esc(r.bloodType || "–"), esc(r.hospital || "–"), esc(r.urgency || "–"),
        `<span class="chip ${r.isOpen ? "open" : r.isFulfilled ? "fulfilled" : "other"}">${esc(r.isOpen ? "Open" : r.isFulfilled ? "Fulfilled" : r.status)}</span>`]);
  } else {
    head = ["Joined", "Name", "Role", "Blood type"];
    rows = state.users.filter((u) => !q || norm(u.name + u.role + u.bloodType).includes(q))
      .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0))
      .map((u) => [u.createdAt ? fmtDate(u.createdAt) : esc(u.joinedLabel || "–"), esc(u.name), u.role, esc(u.bloodType || "–")]);
  }
  const shown = rows.slice(0, 200);
  $("table").innerHTML = `<thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>` +
    (shown.length ? shown.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("") :
      `<tr><td class="empty" colspan="${head.length}">${q ? "Nothing matches that search." : isReq ? "No requests yet. They show up here as soon as someone posts one in the app." : "No users yet."}</td></tr>`) + "</tbody>";
  $("tableNote").textContent = rows.length > 200 ? `Showing the newest 200 of ${rows.length}. Use search to narrow down.` : "";
}

function setTab(tab) {
  state.tab = tab;
  $("tabReq").setAttribute("aria-selected", tab === "requests");
  $("tabUsers").setAttribute("aria-selected", tab === "users");
  renderTable();
}
$("tabReq").onclick = () => setTab("requests");
$("tabUsers").onclick = () => setTab("users");
$("search").oninput = renderTable;

function setStatus(text, cls) { $("status").textContent = text; $("status").className = "pill " + (cls || ""); }
function showApp() { $("login").hidden = true; $("app").hidden = false; setTimeout(() => state.map?.invalidateSize(), 50); }

/* ---------- demo data ---------- */
function startDemo() {
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const weights = ["O+","O+","O+","O+","A+","A+","A+","B+","B+","AB+","O-","A-","B-","AB-"];
  const names = ["Maria Santos","Juan Dela Cruz","Ana Reyes","Mark Villanueva","Liza Ortega","Paolo Cabahug","Grace Tumulak","Rico Abella","Jessa Mangubat","Noel Pacaña","Dina Lopez","Kyle Bacalso"];
  const hospitals = ["Dalaguete District Hospital","Cebu South Medical Center","Argao Community Hospital","Carcar City Hospital","Cebu Doctors' University Hospital"];
  const near = () => [MAP_CENTER[0] + (rnd() - .5) * .14, MAP_CENTER[1] + (rnd() - .5) * .14];
  const ago = (days) => new Date(Date.now() - rnd() * days * 864e5);
  state.users = Array.from({ length: 64 }, (_, i) => ({
    id: "u" + i, name: pick(names), isDonor: rnd() < .72, bloodType: pick(weights), createdAt: ago(30), pos: near(), available: rnd() < .85,
  })).map((u) => ({ ...u, role: u.isDonor ? "Donor" : "Blood seeker" }));
  state.requests = Array.from({ length: 38 }, (_, i) => {
    const st = rnd() < .45 ? "fulfilled" : "open";
    return { id: "r" + i, bloodType: pick(["O+","O+","A+","B+","O-","AB+","A-","B-"]), status: st, isOpen: st === "open", isFulfilled: st === "fulfilled",
      hospital: pick(hospitals), urgency: pick(["Urgent", "Normal"]), createdAt: ago(30), pos: near() };
  });
  $("demoBanner").hidden = false;
  setStatus("Demo data", "");
  showApp(); render();
}

/* ---------- live (Firebase) ---------- */
async function startLive() {
  const V = "10.12.5";
  const [{ initializeApp }, auth, fs] = await Promise.all([
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-app.js`),
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-auth.js`),
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-firestore.js`),
  ]);
  const app = initializeApp(firebaseConfig);
  const a = auth.getAuth(app);
  const db = fs.getFirestore(app);
  let unsubs = [];

  $("loginForm").onsubmit = async (e) => {
    e.preventDefault(); $("loginError").textContent = "";
    try { await auth.signInWithEmailAndPassword(a, $("email").value, $("password").value); }
    catch { $("loginError").textContent = "Email or password is wrong. Check both and try again."; }
  };
  $("signOut").hidden = false;
  $("signOut").onclick = () => auth.signOut(a);

  auth.onAuthStateChanged(a, async (user) => {
    unsubs.forEach((u) => u()); unsubs = [];
    if (!user) { $("app").hidden = true; $("login").hidden = false; return; }
    const token = await user.getIdTokenResult(true);
    if (!token.claims.admin) {
      await auth.signOut(a);
      $("loginError").textContent = "This account isn't an admin. Ask a DuGO admin to grant access (see README step 4).";
      return;
    }
    showApp(); setStatus("Connecting…", "");
    const watch = (name, map, key) => fs.onSnapshot(fs.collection(db, FIELDS.collections[name]),
      (snap) => { state[key] = snap.docs.map((d) => map(d.id, d.data())); setStatus("Live", "live"); render(); },
      (err) => { console.error(err); setStatus("No access", "err"); $("tableNote").textContent = `Can't read "${FIELDS.collections[name]}": ${err.code}. Check your Firestore rules (README step 3).`; });
    unsubs = [watch("users", mapUser, "users"), watch("requests", mapRequest, "requests")];
  });
}

if (demo) startDemo();
else startLive().catch((e) => { console.error(e); $("login").hidden = false; $("loginError").textContent = "Couldn't load Firebase. Check your connection and firebase-config.js."; });
