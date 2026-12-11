const API_BASE = "http://127.0.0.1:8000/api";
const KEYS = {
  batches: "sevatrack_editorial_batches_v4",
  staff: "sevatrack_editorial_staff_v4"
};

const SEED_BATCHES = [
  { id: 1, ref: "SR-2601", date: "2026-12-09", donor: "VS Hall Student Council", category: "Clothes", qty: 140, zone: "Lathikata Block", status: "Distributed", hash: "8f4a9c2e1b70d3e5a41c98b2f04d6e19" },
  { id: 2, ref: "SR-2602", date: "2026-12-10", donor: "Rourkela Book Trust", category: "Books", qty: 85, zone: "Jalda Block", status: "Collected", hash: "3c91e7b4a208f5d1c64e29a8b710f3c2" },
  { id: 3, ref: "SR-2603", date: "2026-12-10", donor: "Industrial Area Traders Assoc.", category: "Food", qty: 200, zone: "Lathikata Block", status: "Distributed", hash: "7d20b8f1e493a6c5d12f80e3b947a1d6" },
  { id: 4, ref: "SR-2604", date: "2026-12-11", donor: "Faculty Quarters Welfare", category: "Clothes", qty: 65, zone: "Koelnagar Hub", status: "Collected", hash: "5a84d1c9f302e7b6a91d45c8e203f7b1" },
  { id: 5, ref: "SR-2605", date: "2026-12-11", donor: "Rotary Community Chapter", category: "Books", qty: 110, zone: "Lathikata Block", status: "Distributed", hash: "2e67f9a3d814c0b5e73a19d4f682c0e9" },
  { id: 6, ref: "SR-2606", date: "2026-12-11", donor: "Sector-2 Residents Guild", category: "Food", qty: 95, zone: "Jalda Block", status: "Distributed", hash: "9b13c5e8a740d2f6b81e34a9c507d2f4" }
];

const SEED_STAFF = [
  { id: 101, name: "Ritesh Kumar Padhan", phone: "94370-11204", role: "Distribution Lead", zone: "Lathikata Block" },
  { id: 102, name: "Sneha Mohanty", phone: "94370-88319", role: "Collection Hub", zone: "Jalda Block" },
  { id: 103, name: "Arjun Behera", phone: "94370-55910", role: "Inventory Audit", zone: "Koelnagar Hub" },
  { id: 104, name: "Priya Nanda", phone: "94370-77412", role: "Distribution Lead", zone: "Jalda Block" }
];

let batches = JSON.parse(localStorage.getItem(KEYS.batches)) || [...SEED_BATCHES];
let staff = JSON.parse(localStorage.getItem(KEYS.staff)) || [...SEED_STAFF];
let backendConnected = false;

let blockChart = null;
let sectorChart = null;

const VIEWS = {
  overview: {
    heading: "Program Overview",
    description: "Verified supply intake, block-level distribution velocity, and field coordinator deployment."
  },
  ledger: {
    heading: "Supply Ledger",
    description: "Cryptographically indexed donation batches and last-mile delivery verification."
  },
  workforce: {
    heading: "Field Coordinators",
    description: "Personnel accountable for collection hub verification and village handover."
  },
  blocks: {
    heading: "Block Allocation",
    description: "Fulfillment ratios and coordinator coverage across active relief blocks."
  }
};

// Check if Python SQLite API is running
async function syncWithBackend() {
  try {
    const res = await fetch(`${API_BASE}/state`, { signal: AbortSignal.timeout(900) });
    if (!res.ok) return;
    const data = await res.json();
    batches = data.batches;
    staff = data.staff;
    backendConnected = true;
    document.getElementById("backend-dot").classList.add("online");
    document.getElementById("backend-label").textContent = "SQLite API Connected";
    render();
  } catch {
    backendConnected = false;
  }
}

async function computeAuditHash(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
}

function notify(msg) {
  const bar = document.getElementById("notice-bar");
  bar.textContent = msg;
  bar.classList.add("visible");
  clearTimeout(window._noticeTimer);
  window._noticeTimer = setTimeout(() => bar.classList.remove("visible"), 2800);
}

function persistLocal() {
  localStorage.setItem(KEYS.batches, JSON.stringify(batches));
  localStorage.setItem(KEYS.staff, JSON.stringify(staff));
}

function switchView(key) {
  document.querySelectorAll(".nav-link").forEach(btn => btn.classList.toggle("active", btn.dataset.view === key));
  document.querySelectorAll(".panel-view").forEach(sec => sec.classList.remove("active"));
  document.getElementById(`view-${key}`).classList.add("active");
  document.getElementById("view-heading").textContent = VIEWS[key].heading;
  document.getElementById("view-description").textContent = VIEWS[key].description;
}

document.querySelectorAll(".nav-link").forEach(btn => {
  btn.addEventListener("click", () => switchView(btn.dataset.view));
});

// Command Bar
const CMD_ACTIONS = [
  { name: "View: Program Overview", tag: "01", run: () => switchView("overview") },
  { name: "View: Audited Supply Ledger", tag: "02", run: () => switchView("ledger") },
  { name: "View: Field Coordinators", tag: "03", run: () => switchView("workforce") },
  { name: "View: Block Allocation Matrix", tag: "04", run: () => switchView("blocks") },
  { name: "Action: Download CSV Ledger", tag: "CSV", run: () => exportAuditCSV() },
  { name: "Action: Print CSR Audit Brief", tag: "PDF", run: () => window.print() }
];

function openCommandBar() {
  document.getElementById("cmd-overlay").classList.add("open");
  const input = document.getElementById("cmd-search");
  input.value = "";
  renderCommands();
  setTimeout(() => input.focus(), 40);
}

function closeCommandBar() {
  document.getElementById("cmd-overlay").classList.remove("open");
}

function renderCommands() {
  const q = document.getElementById("cmd-search").value.toLowerCase();
  const list = CMD_ACTIONS.filter(c => c.name.toLowerCase().includes(q));
  window._cmdList = list;
  document.getElementById("cmd-results").innerHTML = list.map((c, i) => `
    <button class="cmd-item" onclick="execCommand(${i})">
      <span>${c.name}</span>
      <kbd>${c.tag}</kbd>
    </button>
  `).join("");
}

function execCommand(i) {
  closeCommandBar();
  if (window._cmdList[i]) window._cmdList[i].run();
}

document.addEventListener("keydown", e => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    openCommandBar();
  } else if (e.key === "Escape") {
    closeCommandBar();
    closeInspector();
  }
});

// Intake Handlers
document.getElementById("form-batch").addEventListener("submit", async function (e) {
  e.preventDefault();
  const donor = document.getElementById("in-donor").value.trim();
  const category = document.getElementById("in-category").value;
  const qty = parseInt(document.getElementById("in-qty").value, 10);
  const zone = document.getElementById("in-zone").value.trim();
  const ref = `SR-${2601 + batches.length}`;
  const date = new Date().toISOString().split("T")[0];
  const hash = await computeAuditHash(`${ref}|${donor}|${category}|${qty}|${zone}|${Date.now()}`);

  const entry = { id: Date.now(), ref, date, donor, category, qty, zone, status: "Collected", hash };

  if (backendConnected) {
    await fetch(`${API_BASE}/batches`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(entry)
    });
    await syncWithBackend();
  } else {
    batches.unshift(entry);
    persistLocal();
    render();
  }

  this.reset();
  notify(`Committed batch ${ref} (${qty} units)`);
});

document.getElementById("form-coordinator").addEventListener("submit", async function (e) {
  e.preventDefault();
  const entry = {
    id: Date.now(),
    name: document.getElementById("in-vname").value.trim(),
    phone: document.getElementById("in-vphone").value.trim(),
    role: document.getElementById("in-vrole").value,
    zone: document.getElementById("in-vzone").value.trim()
  };

  if (backendConnected) {
    await fetch(`${API_BASE}/staff`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(entry)
    });
    await syncWithBackend();
  } else {
    staff.unshift(entry);
    persistLocal();
    render();
  }

  this.reset();
  notify(`Assigned ${entry.name} to ${entry.zone}`);
});

async function toggleBatchState(id) {
  if (backendConnected) {
    await fetch(`${API_BASE}/batches/${id}/toggle`, { method: "PATCH" });
    await syncWithBackend();
  } else {
    batches = batches.map(b => b.id === id ? { ...b, status: b.status === "Collected" ? "Distributed" : "Collected" } : b);
    persistLocal();
    render();
  }
  notify("Updated batch delivery state");
}

async function removeBatch(id) {
  if (backendConnected) {
    await fetch(`${API_BASE}/batches/${id}`, { method: "DELETE" });
    await syncWithBackend();
  } else {
    batches = batches.filter(b => b.id !== id);
    persistLocal();
    render();
  }
  notify("Removed batch record");
}

async function removeStaff(id) {
  if (backendConnected) {
    await fetch(`${API_BASE}/staff/${id}`, { method: "DELETE" });
    await syncWithBackend();
  } else {
    staff = staff.filter(s => s.id !== id);
    persistLocal();
    render();
  }
  notify("Removed coordinator assignment");
}

async function resetSeedData() {
  if (backendConnected) {
    await fetch(`${API_BASE}/reset`, { method: "POST" });
    await syncWithBackend();
  } else {
    batches = [...SEED_BATCHES];
    staff = [...SEED_STAFF];
    persistLocal();
    render();
  }
  notify("Restored baseline relief dataset");
}

// Audit Inspector
function inspectBatch(id) {
  const b = batches.find(item => item.id === id);
  if (!b) return;
  document.getElementById("insp-title").textContent = `${b.ref} — ${b.donor}`;
  document.getElementById("insp-body").innerHTML = `
    <div class="audit-kv"><span>Reference ID</span><strong class="mono-code">${b.ref}</strong></div>
    <div class="audit-kv"><span>Intake Date</span><strong>${b.date}</strong></div>
    <div class="audit-kv"><span>Relief Sector</span><strong>${b.category}</strong></div>
    <div class="audit-kv"><span>Quantity</span><strong>${b.qty} Units</strong></div>
    <div class="audit-kv"><span>Destination Block</span><strong>${b.zone}</strong></div>
    <div class="audit-kv"><span>Current State</span><strong>${b.status === "Distributed" ? "Delivered" : "Staging"}</strong></div>
    <div>
      <label style="display:block;margin-bottom:0.4rem">SHA-256 Audit Digest</label>
      <div class="hash-box">${b.hash}</div>
    </div>
    <button class="btn btn-solid btn-full" style="margin-top:0.5rem" onclick="toggleBatchState(${b.id}); inspectBatch(${b.id});">
      ${b.status === "Collected" ? "Confirm Field Delivery" : "Revert to Staging"}
    </button>
  `;
  document.getElementById("scrim").classList.add("open");
  document.getElementById("inspector").classList.add("open");
}

function closeInspector() {
  document.getElementById("scrim").classList.remove("open");
  document.getElementById("inspector").classList.remove("open");
}

// Metrics & Editorial Charts
function renderMetrics() {
  const total = batches.reduce((acc, b) => acc + b.qty, 0);
  const delivered = batches.filter(b => b.status === "Distributed").reduce((acc, b) => acc + b.qty, 0);
  const pct = total ? Math.round((delivered / total) * 100) : 0;

  document.getElementById("stat-total").textContent = total.toLocaleString();
  document.getElementById("stat-rate").textContent = `${pct}%`;
  document.getElementById("stat-bar").style.width = `${pct}%`;

  document.getElementById("count-batches").textContent = batches.length;
  document.getElementById("count-staff").textContent = staff.length;

  ["Clothes", "Books", "Food"].forEach(sec => {
    const sum = batches.filter(b => b.category === sec).reduce((a, b) => a + b.qty, 0);
    const del = batches.filter(b => b.category === sec && b.status === "Distributed").reduce((a, b) => a + b.qty, 0);
    document.getElementById(`stat-${sec.toLowerCase()}`).textContent = sum.toLocaleString();
    document.getElementById(`stat-${sec.toLowerCase()}-sub`).textContent = `${del.toLocaleString()} units delivered`;
  });

  const zones = new Set([...batches.map(b => b.zone), ...staff.map(s => s.zone)]);
  document.getElementById("stat-volunteers").textContent = staff.length;
  document.getElementById("stat-zones-sub").textContent = `Across ${zones.size} field blocks`;
}

function renderCharts() {
  if (typeof Chart === "undefined") return;
  const zones = [...new Set(batches.map(b => b.zone))];
  const deliveredData = zones.map(z => batches.filter(b => b.zone === z && b.status === "Distributed").reduce((a, b) => a + b.qty, 0));
  const stagingData = zones.map(z => batches.filter(b => b.zone === z && b.status === "Collected").reduce((a, b) => a + b.qty, 0));

  const ctx1 = document.getElementById("blockChart").getContext("2d");
  if (blockChart) blockChart.destroy();
  blockChart = new Chart(ctx1, {
    type: "bar",
    data: {
      labels: zones,
      datasets: [
        { label: "Delivered", data: deliveredData, backgroundColor: "#1b4332", borderRadius: 3, barThickness: 34 },
        { label: "Staging", data: stagingData, backgroundColor: "#d97706", borderRadius: 3, barThickness: 34 }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { stacked: true, grid: { display: false }, ticks: { color: "#52525b", font: { family: "Inter", size: 12 } } },
        y: { stacked: true, beginAtZero: true, border: { display: false }, grid: { color: "#eceae4" }, ticks: { color: "#71717a", font: { family: "JetBrains Mono", size: 11 } } }
      }
    }
  });

  const sectorTotals = ["Clothes", "Books", "Food"].map(c => batches.filter(b => b.category === c).reduce((a, b) => a + b.qty, 0));
  const ctx2 = document.getElementById("sectorChart").getContext("2d");
  if (sectorChart) sectorChart.destroy();
  sectorChart = new Chart(ctx2, {
    type: "doughnut",
    data: {
      labels: ["Winter Apparel", "Educational Kits", "Dry Ration"],
      datasets: [{
        data: sectorTotals,
        backgroundColor: ["#1b4332", "#52796f", "#b45309"],
        borderColor: "#ffffff",
        borderWidth: 3
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "74%",
      plugins: {
        legend: {
          position: "bottom",
          labels: { color: "#52525b", usePointStyle: true, pointStyle: "circle", padding: 18, font: { family: "Inter", size: 12 } }
        }
      }
    }
  });
}

function renderTables() {
  const sec = document.getElementById("sel-sector").value;
  const st = document.getElementById("sel-state").value;
  const q = document.getElementById("q-ledger").value.toLowerCase();

  const filteredBatches = batches.filter(b => {
    const okSec = sec === "ALL" || b.category === sec;
    const okSt = st === "ALL" || b.status === st;
    const okQ = b.donor.toLowerCase().includes(q) || b.zone.toLowerCase().includes(q) || b.ref.toLowerCase().includes(q);
    return okSec && okSt && okQ;
  });

  document.getElementById("tbody-ledger").innerHTML = filteredBatches.map(b => `
    <tr>
      <td class="mono-code">${b.ref}</td>
      <td>${b.date}</td>
      <td><strong>${b.donor}</strong></td>
      <td>${b.category}</td>
      <td class="mono-code" style="color:var(--ink-primary);font-weight:600">${b.qty}</td>
      <td>${b.zone}</td>
      <td>
        <span class="state-pill ${b.status === "Distributed" ? "state-delivered" : "state-staging"}" onclick="toggleBatchState(${b.id})">
          ${b.status === "Distributed" ? "Delivered" : "Staging"}
        </span>
      </td>
      <td class="align-right">
        <button class="link-btn" onclick="inspectBatch(${b.id})">Digest</button>
        <button class="link-btn link-danger" onclick="removeBatch(${b.id})">Remove</button>
      </td>
    </tr>
  `).join("");

  const sq = document.getElementById("q-staff").value.toLowerCase();
  const filteredStaff = staff.filter(s =>
    s.name.toLowerCase().includes(sq) || s.role.toLowerCase().includes(sq) || s.zone.toLowerCase().includes(sq)
  );

  document.getElementById("tbody-staff").innerHTML = filteredStaff.map(s => `
    <tr>
      <td><strong>${s.name}</strong></td>
      <td>${s.role}</td>
      <td>${s.zone}</td>
      <td class="mono-code">${s.phone}</td>
      <td class="align-right">
        <button class="link-btn link-danger" onclick="removeStaff(${s.id})">Remove</button>
      </td>
    </tr>
  `).join("");

  const zones = [...new Set([...batches.map(b => b.zone), ...staff.map(s => s.zone)])];
  document.getElementById("grid-blocks").innerHTML = zones.map(z => {
    const zTotal = batches.filter(b => b.zone === z).reduce((a, b) => a + b.qty, 0);
    const zDel = batches.filter(b => b.zone === z && b.status === "Distributed").reduce((a, b) => a + b.qty, 0);
    const zStaff = staff.filter(s => s.zone === z);
    const rate = zTotal ? Math.round((zDel / zTotal) * 100) : 0;

    return `
      <article class="block-card">
        <div class="box-head" style="margin-bottom:0">
          <h3>${z}</h3>
          <span class="eyebrow">${rate}% FULFILLED</span>
        </div>
        <div class="block-figures">
          <div><strong>${zTotal}</strong><span>Allocated</span></div>
          <div><strong>${zDel}</strong><span>Delivered</span></div>
          <div><strong>${zStaff.length}</strong><span>Coordinators</span></div>
        </div>
        <p style="font-size:0.8rem;color:var(--ink-secondary)">
          Field Lead: <strong>${zStaff.length ? zStaff.map(s => s.name).join(", ") : "Pending Assignment"}</strong>
        </p>
      </article>
    `;
  }).join("");
}

function render() {
  renderMetrics();
  renderCharts();
  renderTables();
}

function exportAuditCSV() {
  let csv = "Reference,Date,Partner,Sector,Units,Target_Block,Delivery_State,SHA256_Digest\n";
  batches.forEach(b => {
    csv += `"${b.ref}","${b.date}","${b.donor}","${b.category}",${b.qty},"${b.zone}","${b.status}","${b.hash}"\n`;
  });
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `SevaTrack_Audit_Ledger_${new Date().toISOString().split("T")[0]}.csv`;
  link.click();
  notify("Downloaded cryptographic CSV audit ledger");
}

render();
syncWithBackend();
