/* ============================================================
   MAIN.JS — Shared utilities for SafeGuard Platform
   ============================================================ */

/* --- TOAST NOTIFICATION SYSTEM --- */
function showToast(icon, title, message, type = 'blue') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const colorMap = {
    red: 'rgba(239,68,68,0.3)',
    green: 'rgba(34,197,94,0.3)',
    blue: 'rgba(59,130,246,0.3)',
    yellow: 'rgba(234,179,8,0.3)',
    orange: 'rgba(249,115,22,0.3)',
    purple: 'rgba(139,92,246,0.3)'
  };

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.style.borderColor = colorMap[type] || 'var(--border-light)';
  toast.innerHTML = `
    <div class="toast-icon">${icon}</div>
    <div class="toast-content">
      <div class="toast-title">${title}</div>
      <div class="toast-msg">${message}</div>
    </div>
  `;
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('removing');
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

/* --- GENERATE RANDOM ID --- */
function generateId(prefix = 'ID') {
  return prefix + '-' + Math.random().toString(36).substring(2, 8).toUpperCase();
}

/* --- FORMAT DATE --- */
function formatDate(dateStr) {
  const d = new Date(dateStr);
  if (isNaN(d)) return dateStr;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

/* --- TIME AGO --- */
function timeAgo(dateStr) {
  const d = new Date(dateStr);
  if (isNaN(d)) return '';
  const diff = Date.now() - d.getTime();
  const mins = Math.floor(diff / 60000);
  const hrs = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  if (hrs < 24) return `${hrs}h ago`;
  return `${days}d ago`;
}

/* --- STORAGE HELPERS --- */
const Storage = {
  get(key, fallback = []) {
    try {
      return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback));
    } catch { return fallback; }
  },
  set(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }
};

/* --- NAV ACTIVE STATE (auto-detect) --- */
(function setActiveNav() {
  const page = window.location.pathname.split('/').pop() || 'index.html';
  const map = {
    'index.html': 'nav-home',
    'sos.html': 'nav-sos',
    'map.html': 'nav-map',
    'report.html': 'nav-report',
    'history.html': 'nav-history'
  };
  const activeId = map[page];
  if (activeId) {
    const el = document.getElementById(activeId);
    if (el) el.classList.add('active');
  }
})();
