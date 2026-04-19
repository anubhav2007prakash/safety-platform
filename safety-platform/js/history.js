/* ============================================================
   HISTORY.JS — Report History Page Logic
   ============================================================ */

let allReports = [];
let currentFilter = 'all';
let currentSearch = '';

// ---- ICON MAP ----
const typeIcons = {
  SOS: '🚨',
  Harassment: '😡',
  'Theft/Robbery': '👜',
  'Physical Assault': '🤛',
  'Suspicious Activity': '🕵️',
  Accident: '🚗',
  Incident: '📋',
  Other: '📝'
};

const iconClasses = {
  SOS: 'sos',
  Harassment: 'harassment',
  'Theft/Robbery': 'theft',
  Accident: 'accident',
  Other: 'incident',
  Incident: 'incident'
};

// ---- DEMO DATA (shown if no localStorage data) ----
const DEMO_REPORTS = [
  {
    id: 'SOS-DEMO001',
    type: 'SOS',
    level: 'High',
    date: new Date(Date.now() - 86400000).toLocaleString('en-IN'),
    location: 'Lat: 28.6139, Lng: 77.2090',
    status: 'Resolved',
    desc: 'HIGH emergency alert activated. All systems engaged.',
    incidentType: 'SOS',
    anonymous: false,
    reporter: 'Demo User'
  },
  {
    id: 'RPT-DEMO002',
    type: 'Incident',
    level: '3',
    incidentType: 'Harassment',
    date: new Date(Date.now() - 2 * 86400000).toLocaleString('en-IN'),
    location: 'Near Connaught Place Metro, New Delhi',
    status: 'In Progress',
    desc: 'Harassment — A person was following me near the metro station in the evening. I managed to reach a police post.',
    anonymous: true,
    reporter: 'Anonymous'
  },
  {
    id: 'RPT-DEMO003',
    type: 'Incident',
    level: '4',
    incidentType: 'Theft/Robbery',
    date: new Date(Date.now() - 4 * 86400000).toLocaleString('en-IN'),
    location: 'Palika Bazaar, New Delhi',
    status: 'Pending',
    desc: 'Theft/Robbery — Mobile phone snatched near Palika Bazaar. Perpetrator fled towards underground market.',
    anonymous: false,
    reporter: 'Demo User'
  },
  {
    id: 'SOS-DEMO004',
    type: 'SOS',
    level: 'Medium',
    date: new Date(Date.now() - 6 * 86400000).toLocaleString('en-IN'),
    location: 'Lat: 28.6050, Lng: 77.2000',
    status: 'Resolved',
    desc: 'MEDIUM emergency alert. Alert + Siren activated.',
    anonymous: false,
    reporter: 'Demo User'
  },
  {
    id: 'RPT-DEMO005',
    type: 'Incident',
    level: '2',
    incidentType: 'Suspicious Activity',
    date: new Date(Date.now() - 8 * 86400000).toLocaleString('en-IN'),
    location: 'Barakhamba Road, New Delhi',
    status: 'Resolved',
    desc: 'Suspicious Activity — Two men were loitering near the ATM for over 30 minutes. Police were informed.',
    anonymous: true,
    reporter: 'Anonymous'
  },
  {
    id: 'RPT-DEMO006',
    type: 'Incident',
    level: '5',
    incidentType: 'Physical Assault',
    date: new Date(Date.now() - 12 * 86400000).toLocaleString('en-IN'),
    location: 'Kashmere Gate Bus Stand',
    status: 'Pending',
    desc: 'Physical Assault — Witnessed a road-rage altercation that turned violent. Reported to traffic police.',
    anonymous: false,
    reporter: 'Demo User'
  }
];

// ---- LOAD HISTORY ----
function loadHistory() {
  const stored = Storage.get('sg_history', []);
  // Merge stored with demo (demo only if no real data)
  allReports = stored.length > 0 ? stored : DEMO_REPORTS;
  updateStats();
  renderList();
}

// ---- STATS ----
function updateStats() {
  const total = allReports.length;
  const pending = allReports.filter(r => r.status === 'Pending' || r.status === 'In Progress').length;
  const resolved = allReports.filter(r => r.status === 'Resolved').length;
  const sos = allReports.filter(r => r.type === 'SOS').length;

  setStatEl('stat-total', total);
  setStatEl('stat-pending', pending);
  setStatEl('stat-resolved', resolved);
  setStatEl('stat-sos', sos);
}

function setStatEl(id, val) {
  const el = document.getElementById(id);
  if (!el) return;
  animateNumber(el, parseInt(el.textContent) || 0, val);
}

function animateNumber(el, from, to) {
  const diff = to - from;
  if (diff === 0) return;
  const steps = 20;
  let step = 0;
  const interval = setInterval(() => {
    step++;
    el.textContent = Math.round(from + (diff * step / steps));
    if (step >= steps) { el.textContent = to; clearInterval(interval); }
  }, 30);
}

// ---- RENDER REPORT LIST ----
function renderList() {
  const list = document.getElementById('report-list');
  const empty = document.getElementById('empty-state');
  if (!list) return;

  let filtered = allReports;

  // Filter by type/status
  if (currentFilter !== 'all') {
    if (currentFilter === 'SOS') {
      filtered = filtered.filter(r => r.type === 'SOS');
    } else {
      filtered = filtered.filter(r => r.status === currentFilter);
    }
  }

  // Search
  if (currentSearch.trim()) {
    const q = currentSearch.toLowerCase();
    filtered = filtered.filter(r =>
      (r.id || '').toLowerCase().includes(q) ||
      (r.incidentType || r.type || '').toLowerCase().includes(q) ||
      (r.location || '').toLowerCase().includes(q) ||
      (r.desc || '').toLowerCase().includes(q)
    );
  }

  if (filtered.length === 0) {
    list.innerHTML = '';
    if (empty) empty.classList.add('show');
    return;
  }
  if (empty) empty.classList.remove('show');

  list.innerHTML = filtered.map((r, i) => buildCard(r, i)).join('');
}

// ---- BUILD CARD HTML ----
function buildCard(r, index) {
  const icon = typeIcons[r.incidentType] || typeIcons[r.type] || '📋';
  const iconClass = iconClasses[r.incidentType] || iconClasses[r.type] || 'incident';
  const statusClass = r.status === 'Resolved' ? 'resolved' :
                      r.status === 'In Progress' ? 'progress' :
                      r.type === 'SOS' ? 'sos' : 'pending';
  const statusBadge = getStatusBadge(r.status);
  const levelBadge = getLevelBadge(r.level, r.type);

  return `
    <div class="report-card ${statusClass}" id="card-${r.id}" style="animation: fadeSlideIn 0.3s ease ${index * 0.05}s both;">
      <div class="report-icon ${iconClass}">${icon}</div>
      <div>
        <div class="report-id">${r.id}</div>
        <div class="report-title">${r.incidentType || r.type} ${r.type === 'SOS' ? '— Emergency Alert' : 'Report'}</div>
        <div class="report-meta">
          <span>📅 ${r.date || 'Unknown'}</span>
          <span>📍 ${truncate(r.location, 40)}</span>
          <span>👤 ${r.anonymous ? '🕵️ Anonymous' : r.reporter || 'User'}</span>
        </div>
      </div>
      <div class="report-actions">
        ${statusBadge}
        ${levelBadge}
        <button class="expand-btn" onclick="toggleDetail('${r.id}')" id="expand-${r.id}">Details ↓</button>
      </div>
      <div class="report-detail" id="detail-${r.id}">
        <div style="margin-bottom:8px;"><strong>Description:</strong><br/>${r.desc || 'No description provided.'}</div>
        <div style="margin-bottom:8px;"><strong>Location:</strong> ${r.location}</div>
        <div style="margin-bottom:8px;"><strong>Status:</strong> ${r.status} ${getStatusNote(r.status)}</div>
        <div style="margin-bottom:8px;"><strong>Report Type:</strong> ${r.type} ${r.incidentType ? '— ' + r.incidentType : ''}</div>
        ${r.type === 'SOS' ? `<div style="color:var(--accent-red);font-size:0.78rem;">⚠️ SOS emergency alert — Level: ${r.level ? r.level.toUpperCase() : 'N/A'}</div>` : ''}
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap;margin-top:10px;">
          <button onclick="markResolved('${r.id}')" class="btn btn-success" style="font-size:0.78rem;padding:6px 14px;">✅ Mark Resolved</button>
          <button onclick="deleteReport('${r.id}')" class="btn btn-outline" style="font-size:0.78rem;padding:6px 14px;color:var(--accent-red);border-color:rgba(239,68,68,0.3);">🗑️ Delete</button>
        </div>
      </div>
    </div>
  `;
}

function getStatusBadge(status) {
  const map = {
    'Pending': '<span class="badge badge-yellow">⏳ Pending</span>',
    'Resolved': '<span class="badge badge-green">✅ Resolved</span>',
    'In Progress': '<span class="badge badge-blue">🔄 In Progress</span>',
  };
  return map[status] || '<span class="badge badge-yellow">⏳ Pending</span>';
}

function getLevelBadge(level, type) {
  if (type === 'SOS') {
    const map = { high: 'badge-red', medium: 'badge-orange', low: 'badge-yellow', High: 'badge-red', Medium: 'badge-orange', Low: 'badge-yellow' };
    const cls = map[level] || 'badge-red';
    return `<span class="badge ${cls}">🚨 ${String(level).toUpperCase()}</span>`;
  }
  const severityMap = { '1':'Minor','2':'Low','3':'Moderate','4':'High','5':'Critical' };
  const colorMap = { '1':'badge-green','2':'badge-blue','3':'badge-yellow','4':'badge-orange','5':'badge-red' };
  return `<span class="badge ${colorMap[level] || 'badge-yellow'}">${severityMap[level] || level}</span>`;
}

function getStatusNote(status) {
  const map = {
    'Pending': '— Awaiting review by authorities',
    'In Progress': '— Under active investigation',
    'Resolved': '— Case has been closed'
  };
  return `<em style="font-size:0.78rem;color:var(--text-muted);">${map[status] || ''}</em>`;
}

function truncate(str, n) {
  if (!str) return '';
  return str.length > n ? str.slice(0, n) + '…' : str;
}

// ---- EXPAND DETAIL ----
function toggleDetail(id) {
  const detail = document.getElementById('detail-' + id);
  const btn = document.getElementById('expand-' + id);
  if (!detail) return;
  const isOpen = detail.classList.contains('open');
  detail.classList.toggle('open', !isOpen);
  btn.textContent = isOpen ? 'Details ↓' : 'Close ↑';
}

// ---- MARK RESOLVED ----
function markResolved(id) {
  const stored = Storage.get('sg_history', []);
  // Try stored first
  let updated = stored.map(r => r.id === id ? { ...r, status: 'Resolved' } : r);
  Storage.set('sg_history', updated);

  // Update in-memory
  allReports = allReports.map(r => r.id === id ? { ...r, status: 'Resolved' } : r);
  renderList();
  updateStats();
  showToast('✅', 'Marked Resolved', `Report ${id} has been resolved.`, 'green');
}

// ---- DELETE REPORT ----
function deleteReport(id) {
  const stored = Storage.get('sg_history', []);
  Storage.set('sg_history', stored.filter(r => r.id !== id));
  allReports = allReports.filter(r => r.id !== id);
  renderList();
  updateStats();
  showToast('🗑️', 'Report Deleted', `Report ${id} removed from history.`, 'red');
}

// ---- CLEAR ALL ----
function clearHistory() {
  if (!confirm('Delete all report history? Demo data will reappear on next load.')) return;
  Storage.set('sg_history', []);
  allReports = DEMO_REPORTS; // Reset to demo
  renderList();
  updateStats();
  showToast('🗑️', 'History Cleared', 'All saved reports have been removed.', 'red');
}

// ---- FILTER ----
function setFilter(filter, btn) {
  currentFilter = filter;
  document.querySelectorAll('.filter-pill').forEach(b => b.classList.remove('active', 'all', 'pending', 'resolved', 'sos'));
  btn.classList.add('active');
  const classMap = { all: 'all', Pending: 'pending', Resolved: 'resolved', SOS: 'sos' };
  if (classMap[filter]) btn.classList.add(classMap[filter]);
  renderList();
}

// ---- SEARCH ----
function filterHistory() {
  currentSearch = document.getElementById('history-search')?.value || '';
  renderList();
}

// ---- CSS ANIMATION (injected) ----
const styleEl = document.createElement('style');
styleEl.textContent = `
  @keyframes fadeSlideIn {
    from { opacity: 0; transform: translateY(12px); }
    to { opacity: 1; transform: translateY(0); }
  }
  .badge-orange { background: rgba(249,115,22,0.15); color: var(--accent-orange); border: 1px solid rgba(249,115,22,0.3); }
`;
document.head.appendChild(styleEl);

// ---- INIT ----
window.addEventListener('DOMContentLoaded', loadHistory);
