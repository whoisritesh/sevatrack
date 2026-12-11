const STORAGE_KEYS = {
  donations: "sevatrack_ent_donations_v3",
  volunteers: "sevatrack_ent_volunteers_v3",
  theme: "sevatrack_ent_theme"
};

const DEFAULT_DONATIONS = [
  { id: 1001, batch: "ST-2601", donor: "VS Hall Campus Drive", category: "Clothes", qty: 140, zone: "Zone A - Lathikata", status: "Distributed", date: "2026-12-09", verifier: "Ritesh Kumar" },
  { id: 1002, batch: "ST-2602", donor: "Community Book Bank", category: "Books", qty: 85, zone: "Zone B - Jalda", status: "Collected", date: "2026-12-10", verifier: "Sneha Mohanty" },
  { id: 1003, batch: "ST-2603", donor: "Rourkela Traders Assoc.", category: "Food", qty: 200, zone: "Zone A - Lathikata", status: "Distributed", date: "2026-12-10", verifier: "Ritesh Kumar" },
  { id: 1004, batch: "ST-2604", donor: "Faculty Quarters Block C", category: "Clothes", qty: 65, zone: "Zone C - Koelnagar", status: "Collected", date: "2026-12-11", verifier: "Arjun Behera" },
  { id: 1005, batch: "ST-2605", donor: "Rotary Youth Wing", category: "Books", qty: 110, zone: "Zone A - Lathikata", status: "Distributed", date: "2026-12-11", verifier: "Ritesh Kumar" },
  { id: 1006, batch: "ST-2606", donor: "Sector-2 Residents Welfare", category: "Food", qty: 95, zone: "Zone B - Jalda", status: "Distributed", date: "2026-12-11", verifier: "Priya Nanda" }
];

const DEFAULT_VOLUNTEERS = [
  { id: 101, name: "Ritesh Kumar", phone: "94370-11204", role: "Field Distribution", zone: "Zone A - Lathikata" },
  { id: 102, name: "Sneha Mohanty", phone: "94370-88319", role: "Collection Lead", zone: "Zone B - Jalda" },
  { id: 103, name: "Arjun Behera", phone: "94370-55910", role: "Sorting & Logistics", zone: "Zone C - Koelnagar" },
  { id: 104, name: "Priya Nanda", phone: "94370-77412", role: "Field Distribution", zone: "Zone B - Jalda" }
];

let donations = JSON.parse(localStorage.getItem(STORAGE_KEYS.donations)) || [...DEFAULT_DONATIONS];
let volunteers = JSON.parse(localStorage.getItem(STORAGE_KEYS.volunteers)) || [...DEFAULT_VOLUNTEERS];

let zoneChartInstance = null;
let categoryChartInstance = null;

const VIEW_META = {
  dashboard: {
    title: "Executive Overview",
    subtitle: "Real-time relief inventory telemetry, last-mile fulfillment rate, and field workforce allocation"
  },
  donations: {
    title: "Supply & Inventory",
    subtitle: "Audit incoming relief batches, toggle delivery status, and inspect batch verification logs"
  },
  volunteers: {
    title: "Field Workforce",
    subtitle: "Active coordinators and logistics leads deployed across relief zones"
  },
  zones: {
    title: "Block & Zone Matrix",
    subtitle: "Granular zone fulfillment breakdown and volunteer coverage density"
  }
};

// Theme Management
function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem(STORAGE_KEYS.theme, theme);
  const btn = document.getElementById("theme-toggle-btn");
  if (btn) {
    btn.innerHTML = theme === "dark"
      ? `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/></svg> Switch to Light Mode`
      : `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg> Switch to Dark Mode`;
  }
  renderCharts();
}

function toggleTheme() {
  const current = document.documentElement.getAttribute("data-theme");
  applyTheme(current === "dark" ? "light" : "dark");
}

// Navigation
function switchView(viewKey) {
  document.querySelectorAll(".nav-item").forEach(b => {
    b.classList.toggle("active", b.dataset.view === viewKey);
  });
  document.querySelectorAll(".view-section").forEach(sec => sec.classList.remove("active"));
  document.getElementById(`view-${viewKey}`).classList.add("active");

  document.getElementById("page-title").textContent = VIEW_META[viewKey].title;
  document.getElementById("crumb-current").textContent = VIEW_META[viewKey].title;
  document.getElementById("page-subtitle").textContent = VIEW_META[viewKey].subtitle;
}

document.querySelectorAll(".nav-item").forEach(btn => {
  btn.addEventListener("click", () => switchView(btn.dataset.view));
});

// Command Palette
const COMMANDS = [
  { label: "Go to Executive Overview", hint: "View", action: () => switchView("dashboard") },
  { label: "Go to Supply & Inventory Ledger", hint: "View", action: () => switchView("donations") },
  { label: "Go to Field Workforce Directory", hint: "View", action: () => switchView("volunteers") },
  { label: "Go to Block & Zone Matrix", hint: "View", action: () => switchView("zones") },
  { label: "Export CSR Audit CSV", hint: "Action", action: () => exportCSV() },
  { label: "Print CSR Impact Report", hint: "PDF", action: () => window.print() },
  { label: "Toggle Light / Dark Theme", hint: "Theme", action: () => toggleTheme() }
];

function openCommandPalette() {
  document.getElementById("cmd-modal").classList.add("open");
  const input = document.getElementById("cmd-input");
  input.value = "";
  filterCommands();
  setTimeout(() => input.focus(), 50);
}

function closeCommandPalette() {
  document.getElementById("cmd-modal").classList.remove("open");
}

function filterCommands() {
  const q = document.getElementById("cmd-input").value.toLowerCase();
  const matches = COMMANDS.filter(c => c.label.toLowerCase().includes(q));
  document.getElementById("cmd-list").innerHTML = matches.map((c, idx) => `
    <button class="cmd-option" onclick="runCommand(${idx})">
      <span>${c.label}</span>
      <kbd>${c.hint}</kbd>
    </button>
  `).join("");
  window._filteredCmds = matches;
}

function runCommand(idx) {
  closeCommandPalette();
  if (window._filteredCmds[idx]) window._filteredCmds[idx].action();
}

document.addEventListener("keydown", e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    openCommandPalette();
  } else if (e.key === "Escape") {
    closeCommandPalette();
    closeDrawer();
  }
});

// Toast & Persistence
function showToast(msg) {
  const container = document.getElementById("toast-container");
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}

function saveState() {
  localStorage.setItem(STORAGE_KEYS.donations, JSON.stringify(donations));
  localStorage.setItem(STORAGE_KEYS.volunteers, JSON.stringify(volunteers));
}

function loadDemoData() {
  donations = [...DEFAULT_DONATIONS];
  volunteers = [...DEFAULT_VOLUNTEERS];
  saveState();
  renderAll();
  showToast("Enterprise demo dataset restored");
}

// Form Submissions
document.getElementById("donation-form").addEventListener("submit", function (e) {
  e.preventDefault();
  const nextNum = 2601 + donations.length;
  const entry = {
    id: Date.now(),
    batch: `ST-${nextNum}`,
    donor: document.getElementById("donor-name").value.trim(),
    category: document.getElementById("item-category").value,
    qty: parseInt(document.getElementById("item-qty").value, 10),
    zone: document.getElementById("item-zone").value.trim(),
    status: "Collected",
    date: new Date().toISOString().split("T")[0],
    verifier: "Field Desk"
  };
  donations.unshift(entry);
  saveState();
  this.reset();
  renderAll();
  showToast(`Batch ${entry.batch} (${entry.qty} units) logged to staging`);
});

document.getElementById("volunteer-form").addEventListener("submit", function (e) {
  e.preventDefault();
  const entry = {
    id: Date.now(),
    name: document.getElementById("vol-name").value.trim(),
    phone: document.getElementById("vol-phone").value.trim(),
    role: document.getElementById("vol-role").value,
    zone: document.getElementById("vol-zone").value.trim()
  };
  volunteers.unshift(entry);
  saveState();
  this.reset();
  renderAll();
  showToast(`${entry.name} deployed to ${entry.zone}`);
});

function toggleStatus(id) {
  donations = donations.map(d =>
    d.id === id ? { ...d, status: d.status === "Collected" ? "Distributed" : "Collected" } : d
  );
  saveState();
  renderAll();
  showToast("Batch fulfillment status updated");
}

function deleteDonation(id) {
  donations = donations.filter(d => d.id !== id);
  saveState();
  renderAll();
  showToast("Batch removed from ledger");
}

function deleteVolunteer(id) {
  volunteers = volunteers.filter(v => v.id !== id);
  saveState();
  renderAll();
  showToast("Coordinator removed from active roster");
}

// Audit Drawer
function openBatchDrawer(id) {
  const item = donations.find(d => d.id === id);
  if (!item) return;
  document.getElementById("drawer-title").textContent = `${item.batch} — ${item.donor}`;
  document.getElementById("drawer-body").innerHTML = `
    <div class="detail-row"><span>Batch Code</span><strong class="mono">${item.batch}</strong></div>
    <div class="detail-row"><span>Intake Date</span><span>${item.date}</span></div>
    <div class="detail-row"><span>Category</span><strong>${item.category}</strong></div>
    <div class="detail-row"><span>Quantity</span><strong class="mono">${item.qty} Units</strong></div>
    <div class="detail-row"><span>Target Zone</span><span>${item.zone}</span></div>
    <div class="detail-row"><span>Verified By</span><span>${item.verifier || "Field Coordinator"}</span></div>
    <div class="detail-row"><span>Current Status</span><strong>${item.status}</strong></div>
    <button class="btn btn-primary btn-block" style="margin-top:0.75rem" onclick="toggleStatus(${item.id}); openBatchDrawer(${item.id});">
      Toggle Status (${item.status === "Collected" ? "Mark Distributed" : "Return to Staging"})
    </button>
  `;
  document.getElementById("drawer-backdrop").classList.add("open");
  document.getElementById("audit-drawer").classList.add("open");
}

function closeDrawer() {
  document.getElementById("drawer-backdrop").classList.remove("open");
  document.getElementById("audit-drawer").classList.remove("open");
}

// KPIs & Charts
function updateKPIs() {
  const totalItems = donations.reduce((s, d) => s + d.qty, 0);
  const totalDist = donations.filter(d => d.status === "Distributed").reduce((s, d) => s + d.qty, 0);
  const pct = totalItems > 0 ? Math.round((totalDist / totalItems) * 100) : 0;

  document.getElementById("kpi-total").textContent = totalItems.toLocaleString();
  document.getElementById("kpi-rate").textContent = `${pct}% Fulfilled`;
  document.getElementById("kpi-progress-bar").style.width = `${pct}%`;
  document.getElementById("sidebar-progress").style.width = `${pct}%`;
  document.getElementById("kpi-beneficiaries").textContent = `Est. ${Math.round(totalDist * 0.42)} households impacted`;

  document.getElementById("nav-count-donations").textContent = donations.length;
  document.getElementById("nav-count-volunteers").textContent = volunteers.length;

  ["Clothes", "Books", "Food"].forEach(cat => {
    const catTotal = donations.filter(d => d.category === cat).reduce((s, d) => s + d.qty, 0);
    const catDist = donations.filter(d => d.category === cat && d.status === "Distributed").reduce((s, d) => s + d.qty, 0);
    document.getElementById(`kpi-${cat.toLowerCase()}`).textContent = catTotal.toLocaleString();
    document.getElementById(`kpi-${cat.toLowerCase()}-sub`).textContent = `${catDist.toLocaleString()} delivered to field`;
  });

  const uniqueZones = new Set([...donations.map(d => d.zone), ...volunteers.map(v => v.zone)]);
  document.getElementById("kpi-volunteers").textContent = volunteers.length;
  document.getElementById("kpi-zones-badge").textContent = `${uniqueZones.size} Zones`;
}

function renderCharts() {
  if (typeof Chart === "undefined") return;
  const isDark = document.documentElement.getAttribute("data-theme") === "dark";
  const gridColor = isDark ? "rgba(148, 163, 184, 0.12)" : "rgba(15, 23, 42, 0.06)";
  const labelColor = isDark ? "#94a3b8" : "#64748b";

  const zones = [...new Set(donations.map(d => d.zone))];
  const distributedByZone = zones.map(z =>
    donations.filter(d => d.zone === z && d.status === "Distributed").reduce((s, d) => s + d.qty, 0)
  );
  const collectedByZone = zones.map(z =>
    donations.filter(d => d.zone === z && d.status === "Collected").reduce((s, d) => s + d.qty, 0)
  );

  const zoneCtx = document.getElementById("zoneChart").getContext("2d");
  if (zoneChartInstance) zoneChartInstance.destroy();
  zoneChartInstance = new Chart(zoneCtx, {
    type: "bar",
    data: {
      labels: zones,
      datasets: [
        { label: "Distributed to Field", data: distributedByZone, backgroundColor: "#10b981", borderRadius: 6 },
        { label: "Warehouse Staging", data: collectedByZone, backgroundColor: "#f59e0b", borderRadius: 6 }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { position: "bottom", labels: { color: labelColor, usePointStyle: true } } },
      scales: {
        x: { stacked: true, grid: { display: false }, ticks: { color: labelColor } },
        y: { stacked: true, beginAtZero: true, grid: { color: gridColor }, ticks: { color: labelColor } }
      }
    }
  });

  const catTotals = ["Clothes", "Books", "Food"].map(c =>
    donations.filter(d => d.category === c).reduce((s, d) => s + d.qty, 0)
  );

  const catCtx = document.getElementById("categoryChart").getContext("2d");
  if (categoryChartInstance) categoryChartInstance.destroy();
  categoryChartInstance = new Chart(catCtx, {
    type: "doughnut",
    data: {
      labels: ["Apparel & Winter", "Books & Education", "Ration & Nutrition"],
      datasets: [{
        data: catTotals,
        backgroundColor: ["#10b981", "#0284c7", "#f59e0b"],
        borderWidth: 0,
        hoverOffset: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "72%",
      plugins: { legend: { position: "bottom", labels: { color: labelColor, usePointStyle: true } } }
    }
  });
}

function getInitials(name) {
  return name.split(" ").map(p => p[0]).slice(0, 2).join("").toUpperCase();
}

function renderTablesAndZones() {
  const catFilter = document.getElementById("filter-category").value;
  const statusFilter = document.getElementById("filter-status").value;
  const donQuery = document.getElementById("search-donations").value.toLowerCase();

  const filteredDonations = donations.filter(d => {
    const matchesCat = catFilter === "ALL" || d.category === catFilter;
    const matchesStatus = statusFilter === "ALL" || d.status === statusFilter;
    const matchesText =
      d.donor.toLowerCase().includes(donQuery) ||
      d.zone.toLowerCase().includes(donQuery) ||
      (d.batch && d.batch.toLowerCase().includes(donQuery));
    return matchesCat && matchesStatus && matchesText;
  });

  document.getElementById("donation-tbody").innerHTML = filteredDonations.map(d => `
    <tr>
      <td class="mono" style="font-size:0.78rem;color:var(--text-muted)">${d.batch || "ST-2600"}</td>
      <td>${d.date}</td>
      <td><strong>${d.donor}</strong></td>
      <td>${d.category}</td>
      <td class="mono"><strong>${d.qty}</strong></td>
      <td>${d.zone}</td>
      <td>
        <span class="status-badge ${d.status === "Distributed" ? "status-distributed" : "status-collected"}"
              onclick="toggleStatus(${d.id})">
          ● ${d.status}
        </span>
      </td>
      <td>
        <div class="action-group">
          <button class="btn-table" onclick="openBatchDrawer(${d.id})">Inspect</button>
          <button class="btn-table btn-table-del" onclick="deleteDonation(${d.id})">✕</button>
        </div>
      </td>
    </tr>
  `).join("");

  const volQuery = document.getElementById("search-volunteers").value.toLowerCase();
  const filteredVols = volunteers.filter(v =>
    v.name.toLowerCase().includes(volQuery) ||
    v.role.toLowerCase().includes(volQuery) ||
    v.zone.toLowerCase().includes(volQuery)
  );

  document.getElementById("volunteer-tbody").innerHTML = filteredVols.map(v => `
    <tr>
      <td>
        <div class="avatar-cell">
          <div class="avatar-circle">${getInitials(v.name)}</div>
          <strong>${v.name}</strong>
        </div>
      </td>
      <td><span class="role-badge">${v.role}</span></td>
      <td>${v.zone}</td>
      <td class="mono" style="font-size:0.82rem">${v.phone}</td>
      <td>
        <div class="action-group">
          <button class="btn-table btn-table-del" onclick="deleteVolunteer(${v.id})">Remove</button>
        </div>
      </td>
    </tr>
  `).join("");

  const allZones = [...new Set([...donations.map(d => d.zone), ...volunteers.map(v => v.zone)])];
  document.getElementById("zone-summary-grid").innerHTML = allZones.map(zone => {
    const zTotal = donations.filter(d => d.zone === zone).reduce((s, d) => s + d.qty, 0);
    const zDist = donations.filter(d => d.zone === zone && d.status === "Distributed").reduce((s, d) => s + d.qty, 0);
    const zVols = volunteers.filter(v => v.zone === zone);
    const zPct = zTotal > 0 ? Math.round((zDist / zTotal) * 100) : 0;

    return `
      <div class="zone-card">
        <div class="kpi-header">
          <h4>${zone}</h4>
          <span class="trend-badge trend-up">${zPct}% Fulfilled</span>
        </div>
        <div class="zone-metrics">
          <div><strong>${zTotal}</strong><span>Total Units</span></div>
          <div><strong>${zDist}</strong><span>Delivered</span></div>
          <div><strong>${zVols.length}</strong><span>Coordinators</span></div>
        </div>
        <div class="progress-track"><div class="progress-fill" style="width:${zPct}%"></div></div>
        <p style="font-size:0.78rem;color:var(--text-secondary);margin-top:0.65rem">
          Assigned Team: <strong>${zVols.length ? zVols.map(v => v.name).join(", ") : "Unassigned"}</strong>
        </p>
      </div>
    `;
  }).join("");
}

function renderAll() {
  updateKPIs();
  renderCharts();
  renderTablesAndZones();
}

function exportCSV() {
  let csv = "=== SEVATRAK CSR AUDIT LEDGER ===\nBatch,Date,Donor,Category,Quantity,Zone,Status,Verifier\n";
  donations.forEach(d => {
    csv += `"${d.batch || "ST-2600"}","${d.date}","${d.donor}","${d.category}",${d.qty},"${d.zone}","${d.status}","${d.verifier || "Field Desk"}"\n`;
  });
  csv += "\n=== DEPLOYED VOLUNTEER DIRECTORY ===\nID,Name,Phone,Role,Assigned Zone\n";
  volunteers.forEach(v => {
    csv += `${v.id},"${v.name}","${v.phone}","${v.role}","${v.zone}"\n`;
  });

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `SevaTrack_Enterprise_CSR_Audit_${new Date().toISOString().split("T")[0]}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  showToast("CSR Audit CSV exported");
}

// Init
const savedTheme = localStorage.getItem(STORAGE_KEYS.theme) || "light";
applyTheme(savedTheme);
renderAll();
