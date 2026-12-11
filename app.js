const STORAGE_KEYS = {
  donations: "sevatrack_pro_donations_v2",
  volunteers: "sevatrack_pro_volunteers_v2"
};

const DEFAULT_DONATIONS = [
  { id: 1, donor: "VS Hall Campus Drive", category: "Clothes", qty: 140, zone: "Zone A - Lathikata", status: "Distributed", date: "2026-12-09" },
  { id: 2, donor: "Community Book Bank", category: "Books", qty: 85, zone: "Zone B - Jalda", status: "Collected", date: "2026-12-10" },
  { id: 3, donor: "Rourkela Traders Assoc.", category: "Food", qty: 200, zone: "Zone A - Lathikata", status: "Distributed", date: "2026-12-10" },
  { id: 4, donor: "Faculty Quarters Block C", category: "Clothes", qty: 65, zone: "Zone C - Koelnagar", status: "Collected", date: "2026-12-11" },
  { id: 5, donor: "Rotary Youth Wing", category: "Books", qty: 110, zone: "Zone A - Lathikata", status: "Distributed", date: "2026-12-11" },
  { id: 6, donor: "Sector-2 Residents Welfare", category: "Food", qty: 95, zone: "Zone B - Jalda", status: "Distributed", date: "2026-12-11" }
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
    title: "Overview & Analytics",
    subtitle: "Real-time collection, distribution progress, and volunteer deployment across Rourkela blocks"
  },
  donations: {
    title: "Donation Inventory Ledger",
    subtitle: "Filter, audit, and update field delivery status for all incoming relief batches"
  },
  volunteers: {
    title: "Volunteer Field Roster",
    subtitle: "Active coordinators assigned across collection and distribution zones"
  },
  zones: {
    title: "Zone Coverage & Readiness",
    subtitle: "Block-level fulfillment metrics and assigned volunteer density"
  }
};

// Navigation Switching
document.querySelectorAll(".nav-item").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".nav-item").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");

    const viewKey = btn.dataset.view;
    document.querySelectorAll(".view-section").forEach(sec => sec.classList.remove("active"));
    document.getElementById(`view-${viewKey}`).classList.add("active");

    document.getElementById("page-title").textContent = VIEW_META[viewKey].title;
    document.getElementById("page-subtitle").textContent = VIEW_META[viewKey].subtitle;
  });
});

function showToast(message) {
  const container = document.getElementById("toast-container");
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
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
  showToast("Demo dataset restored");
}

// Form Handlers
document.getElementById("donation-form").addEventListener("submit", function (e) {
  e.preventDefault();
  const entry = {
    id: Date.now(),
    donor: document.getElementById("donor-name").value.trim(),
    category: document.getElementById("item-category").value,
    qty: parseInt(document.getElementById("item-qty").value, 10),
    zone: document.getElementById("item-zone").value.trim(),
    status: "Collected",
    date: new Date().toISOString().split("T")[0]
  };
  donations.unshift(entry);
  saveState();
  this.reset();
  renderAll();
  showToast(`Logged ${entry.qty} ${entry.category} units for ${entry.zone}`);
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
  showToast(`Assigned ${entry.name} to ${entry.zone}`);
});

function toggleStatus(id) {
  donations = donations.map(d =>
    d.id === id ? { ...d, status: d.status === "Collected" ? "Distributed" : "Collected" } : d
  );
  saveState();
  renderAll();
  showToast("Delivery status updated");
}

function deleteDonation(id) {
  donations = donations.filter(d => d.id !== id);
  saveState();
  renderAll();
  showToast("Donation entry removed");
}

function deleteVolunteer(id) {
  volunteers = volunteers.filter(v => v.id !== id);
  saveState();
  renderAll();
  showToast("Volunteer removed from roster");
}

function updateKPIs() {
  const totalItems = donations.reduce((s, d) => s + d.qty, 0);
  const totalDist = donations.filter(d => d.status === "Distributed").reduce((s, d) => s + d.qty, 0);
  const pct = totalItems > 0 ? Math.round((totalDist / totalItems) * 100) : 0;

  document.getElementById("kpi-total").textContent = totalItems.toLocaleString();
  document.getElementById("kpi-rate").textContent = `${pct}% Distributed`;
  document.getElementById("kpi-progress-bar").style.width = `${pct}%`;

  ["Clothes", "Books", "Food"].forEach(cat => {
    const catTotal = donations.filter(d => d.category === cat).reduce((s, d) => s + d.qty, 0);
    const catDist = donations.filter(d => d.category === cat && d.status === "Distributed").reduce((s, d) => s + d.qty, 0);
    document.getElementById(`kpi-${cat.toLowerCase()}`).textContent = catTotal.toLocaleString();
    document.getElementById(`kpi-${cat.toLowerCase()}-sub`).textContent = `${catDist.toLocaleString()} delivered to field`;
  });

  const uniqueZones = new Set([
    ...donations.map(d => d.zone),
    ...volunteers.map(v => v.zone)
  ]);

  document.getElementById("kpi-volunteers").textContent = volunteers.length;
  document.getElementById("kpi-zones-badge").textContent = `${uniqueZones.size} Zones`;
}

function renderCharts() {
  if (typeof Chart === "undefined") return;

  const zones = [...new Set(donations.map(d => d.zone))];
  const collectedByZone = zones.map(z =>
    donations.filter(d => d.zone === z && d.status === "Collected").reduce((s, d) => s + d.qty, 0)
  );
  const distributedByZone = zones.map(z =>
    donations.filter(d => d.zone === z && d.status === "Distributed").reduce((s, d) => s + d.qty, 0)
  );

  const zoneCtx = document.getElementById("zoneChart").getContext("2d");
  if (zoneChartInstance) zoneChartInstance.destroy();
  zoneChartInstance = new Chart(zoneCtx, {
    type: "bar",
    data: {
      labels: zones,
      datasets: [
        { label: "Distributed", data: distributedByZone, backgroundColor: "#059669", borderRadius: 6 },
        { label: "In Warehouse (Collected)", data: collectedByZone, backgroundColor: "#f59e0b", borderRadius: 6 }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { position: "bottom" } },
      scales: {
        x: { stacked: true, grid: { display: false } },
        y: { stacked: true, beginAtZero: true }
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
      labels: ["Clothes & Blankets", "Books & Kits", "Food & Rations"],
      datasets: [{
        data: catTotals,
        backgroundColor: ["#059669", "#0284c7", "#d97706"],
        borderWidth: 0
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "68%",
      plugins: { legend: { position: "bottom" } }
    }
  });
}

function renderTablesAndZones() {
  const catFilter = document.getElementById("filter-category").value;
  const statusFilter = document.getElementById("filter-status").value;
  const donQuery = document.getElementById("search-donations").value.toLowerCase();

  const filteredDonations = donations.filter(d => {
    const matchesCat = catFilter === "ALL" || d.category === catFilter;
    const matchesStatus = statusFilter === "ALL" || d.status === statusFilter;
    const matchesText = d.donor.toLowerCase().includes(donQuery) || d.zone.toLowerCase().includes(donQuery);
    return matchesCat && matchesStatus && matchesText;
  });

  document.getElementById("donation-tbody").innerHTML = filteredDonations.map(d => `
    <tr>
      <td>${d.date}</td>
      <td><strong>${d.donor}</strong></td>
      <td>${d.category}</td>
      <td><strong>${d.qty}</strong></td>
      <td>${d.zone}</td>
      <td>
        <span class="status-badge ${d.status === "Distributed" ? "status-distributed" : "status-collected"}"
              onclick="toggleStatus(${d.id})">
          ● ${d.status}
        </span>
      </td>
      <td><button class="btn-icon-del" onclick="deleteDonation(${d.id})">Remove</button></td>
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
      <td><strong>${v.name}</strong></td>
      <td><span class="role-badge">${v.role}</span></td>
      <td>${v.zone}</td>
      <td>${v.phone}</td>
      <td><button class="btn-icon-del" onclick="deleteVolunteer(${v.id})">Remove</button></td>
    </tr>
  `).join("");

  // Zone Coverage Cards
  const allZones = [...new Set([...donations.map(d => d.zone), ...volunteers.map(v => v.zone)])];
  document.getElementById("zone-summary-grid").innerHTML = allZones.map(zone => {
    const zTotal = donations.filter(d => d.zone === zone).reduce((s, d) => s + d.qty, 0);
    const zDist = donations.filter(d => d.zone === zone && d.status === "Distributed").reduce((s, d) => s + d.qty, 0);
    const zVols = volunteers.filter(v => v.zone === zone);
    const zPct = zTotal > 0 ? Math.round((zDist / zTotal) * 100) : 0;

    return `
      <div class="zone-card">
        <div class="kpi-top">
          <h4>${zone}</h4>
          <span class="kpi-pill pill-emerald">${zPct}% Fulfilled</span>
        </div>
        <div class="zone-stats">
          <div><strong>${zTotal}</strong><br><span style="color:#64748b">Total Units</span></div>
          <div><strong>${zDist}</strong><br><span style="color:#64748b">Delivered</span></div>
          <div><strong>${zVols.length}</strong><br><span style="color:#64748b">Volunteers</span></div>
        </div>
        <div class="progress-track"><div class="progress-fill" style="width:${zPct}%"></div></div>
        <p style="font-size:0.78rem;color:#64748b;margin-top:0.65rem">
          Lead Team: ${zVols.length ? zVols.map(v => v.name).join(", ") : "Unassigned"}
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
  let csv = "=== DONATION INVENTORY ===\nID,Date,Donor,Category,Quantity,Zone,Status\n";
  donations.forEach(d => {
    csv += `${d.id},"${d.date}","${d.donor}","${d.category}",${d.qty},"${d.zone}","${d.status}"\n`;
  });
  csv += "\n=== VOLUNTEER ROSTER ===\nID,Name,Phone,Role,Assigned Zone\n";
  volunteers.forEach(v => {
    csv += `${v.id},"${v.name}","${v.phone}","${v.role}","${v.zone}"\n`;
  });

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `SevaTrack_Pro_Audit_${new Date().toISOString().split("T")[0]}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  showToast("CSV audit report downloaded");
}

renderAll();
