/* ============================================================
   REPORT.JS — Incident Report Form Logic
   ============================================================ */

let isAnon = false;
let selectedIncidentType = '';

// ---- INIT ----
window.addEventListener('DOMContentLoaded', () => {
  // Set default date/time
  const now = new Date();
  const dateStr = now.toISOString().split('T')[0];
  const timeStr = now.toTimeString().slice(0, 5);
  const dateEl = document.getElementById('incident-date');
  const timeEl = document.getElementById('incident-time');
  if (dateEl) dateEl.value = dateStr;
  if (timeEl) timeEl.value = timeStr;

  // Char counter
  const desc = document.getElementById('incident-description');
  if (desc) {
    desc.addEventListener('input', () => {
      const count = desc.value.length;
      const counter = document.getElementById('char-count');
      if (counter) counter.textContent = Math.min(count, 500);
      if (count > 450) counter.style.color = 'var(--accent-red)';
      else counter.style.color = 'var(--text-muted)';
    });
  }

  // Drag and drop
  const zone = document.getElementById('upload-zone');
  if (zone) {
    zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('drag-over'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
    zone.addEventListener('drop', e => {
      e.preventDefault();
      zone.classList.remove('drag-over');
      const files = e.dataTransfer.files;
      if (files.length) handleImageUpload({ files });
    });
  }
});

// ---- ANONYMOUS TOGGLE ----
function toggleAnon() {
  isAnon = !isAnon;
  const toggle = document.getElementById('anon-toggle');
  const sw = document.getElementById('anon-switch');
  const badge = document.getElementById('anon-status-badge');
  const infoSection = document.getElementById('reporter-info-section');

  toggle.classList.toggle('checked', isAnon);
  sw.classList.toggle('on', isAnon);

  if (badge) badge.style.display = isAnon ? 'inline-flex' : 'none';
  if (infoSection) infoSection.style.display = isAnon ? 'none' : 'block';

  showToast(
    isAnon ? '🕵️' : '👤',
    isAnon ? 'Anonymous Mode On' : 'Anonymous Mode Off',
    isAnon ? 'Your identity will not be attached to this report.' : 'Your name will be included in the report.',
    isAnon ? 'purple' : 'blue'
  );
}

// ---- INCIDENT TYPE SELECTION ----
function selectType(el, typeName) {
  document.querySelectorAll('.incident-type-btn').forEach(b => b.classList.remove('selected'));
  el.classList.add('selected');
  selectedIncidentType = typeName;
  const hidden = document.getElementById('selected-incident-type');
  if (hidden) hidden.value = typeName;
}

// ---- SEVERITY LABEL ----
function updateSeverity(val) {
  const labels = ['', 'Minor', 'Low', 'Moderate', 'High', 'Critical'];
  const colors = ['', 'var(--accent-green)', 'var(--accent-blue)', 'var(--accent-yellow)', 'var(--accent-orange)', 'var(--accent-red)'];
  const label = document.getElementById('severity-label');
  if (label) {
    label.textContent = labels[val] || 'Moderate';
    label.style.color = colors[val] || 'var(--accent-yellow)';
  }
}

// ---- LOCATION ----
function getReportLocation() {
  if (!navigator.geolocation) {
    showToast('⚠️', 'GPS Unavailable', 'Could not get your location', 'yellow');
    return;
  }
  showToast('📍', 'Locating...', 'Getting your current position', 'blue');
  navigator.geolocation.getCurrentPosition(
    pos => {
      const locEl = document.getElementById('incident-location');
      if (locEl) {
        locEl.value = `Lat: ${pos.coords.latitude.toFixed(5)}, Lng: ${pos.coords.longitude.toFixed(5)} (GPS)`;
      }
      showToast('✅', 'Location Detected', `Coordinates captured successfully`, 'green');
    },
    () => {
      showToast('⚠️', 'GPS Failed', 'Location permissions denied', 'orange');
    }
  );
}

// ---- IMAGE UPLOAD ----
function handleImageUpload(input) {
  const files = input.files;
  if (!files || !files.length) return;
  const preview = document.getElementById('upload-preview');
  if (!preview) return;

  Array.from(files).slice(0, 6).forEach(file => {
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = e => {
      const img = document.createElement('img');
      img.src = e.target.result;
      img.className = 'upload-thumb';
      img.alt = 'Uploaded evidence';
      preview.appendChild(img);
    };
    reader.readAsDataURL(file);
  });
  showToast('📷', 'Images Attached', `${Math.min(files.length, 6)} image(s) ready for upload`, 'blue');
}

// ---- FORM VALIDATION ----
function validateForm() {
  const type = selectedIncidentType;
  const location = (document.getElementById('incident-location') || {}).value;
  const desc = (document.getElementById('incident-description') || {}).value;

  if (!type) {
    showToast('⚠️', 'Missing Field', 'Please select an incident type', 'orange');
    return false;
  }
  if (!location || location.trim().length < 3) {
    showToast('⚠️', 'Missing Field', 'Please enter the incident location', 'orange');
    document.getElementById('incident-location').focus();
    return false;
  }
  if (!desc || desc.trim().length < 20) {
    showToast('⚠️', 'Description Too Short', 'Please provide more details (min 20 characters)', 'orange');
    document.getElementById('incident-description').focus();
    return false;
  }
  return true;
}

// ---- SUBMIT REPORT ----
function submitReport() {
  if (!validateForm()) return;

  const btn = document.getElementById('submit-btn');
  btn.disabled = true;
  btn.innerHTML = '⏳ Submitting...';

  // Simulate network delay
  setTimeout(() => {
    const reportId = generateId('RPT');
    const report = {
      id: reportId,
      type: 'Incident',
      incidentType: selectedIncidentType,
      anonymous: isAnon,
      location: document.getElementById('incident-location').value,
      description: document.getElementById('incident-description').value,
      severity: document.getElementById('severity-range').value,
      date: document.getElementById('incident-date').value,
      time: document.getElementById('incident-time').value,
      status: 'Pending',
      submittedAt: new Date().toISOString(),
      reporter: isAnon ? 'Anonymous' : (document.getElementById('reporter-name')?.value || 'Unknown')
    };

    // Save to localStorage
    const history = Storage.get('sg_history', []);
    history.unshift({
      id: report.id,
      type: 'Incident',
      level: getSeverityLabel(report.severity),
      date: new Date().toLocaleString('en-IN'),
      location: report.location,
      status: 'Pending',
      desc: `${report.incidentType} — ${report.description.slice(0, 80)}...`,
      incidentType: report.incidentType,
      anonymous: report.anonymous,
      reporter: report.reporter
    });
    Storage.set('sg_history', history);

    // Show success
    document.getElementById('report-form-container').style.display = 'none';
    const successCard = document.getElementById('success-card');
    successCard.classList.add('show');
    document.getElementById('report-id-tag').textContent = 'Report #' + reportId;

    showToast('✅', 'Report Submitted', `ID: ${reportId} — Authorities notified.`, 'green');

    btn.disabled = false;
    btn.innerHTML = '📤 Submit Incident Report';
  }, 1800);
}

function getSeverityLabel(val) {
  const labels = { '1': 'Minor', '2': 'Low', '3': 'Moderate', '4': 'High', '5': 'Critical' };
  return labels[String(val)] || 'Moderate';
}

// ---- RESET FORM ----
function resetForm() {
  document.getElementById('success-card').classList.remove('show');
  document.getElementById('report-form-container').style.display = 'block';
  document.querySelectorAll('.incident-type-btn').forEach(b => b.classList.remove('selected'));
  selectedIncidentType = '';
  isAnon = false;
  document.getElementById('anon-toggle').classList.remove('checked');
  document.getElementById('anon-switch').classList.remove('on');
  document.getElementById('anon-status-badge').style.display = 'none';
  document.getElementById('reporter-info-section').style.display = 'block';
  document.getElementById('incident-description').value = '';
  document.getElementById('incident-location').value = '';
  document.getElementById('upload-preview').innerHTML = '';
  document.getElementById('char-count').textContent = '0';

  const now = new Date();
  document.getElementById('incident-date').value = now.toISOString().split('T')[0];
  document.getElementById('incident-time').value = now.toTimeString().slice(0, 5);
}
