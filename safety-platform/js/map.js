/* ============================================================
   MAP.JS — Smart Safety Map Logic (Leaflet-based)
   ============================================================ */

// Delhi center as default base
const BASE_LAT = 28.6139;
const BASE_LNG = 77.2090;

let safetyMap = null;
let userMarker = null;
let userCircle = null;
let layerGroups = {};
let activeFilters = { unsafe: true, safe: true, police: true, hospital: true, radius: true };

// ---- SIMULATED DATA POINTS ----
const mapData = {
  unsafe: [
    { lat: 28.6095, lng: 77.2119, name: 'Dark Alley Zone', detail: 'Multiple theft reports in this area at night. Avoid after 9 PM.', level: 'High' },
    { lat: 28.6068, lng: 77.2045, name: 'Unlit Underpass', detail: 'Poorly lit underpass. Harassment incidents reported.', level: 'Medium' },
    { lat: 28.6175, lng: 77.2155, name: 'Isolated Market Lane', detail: 'Deserted after evening hours. Suspicious activity reported.', level: 'Medium' },
    { lat: 28.6210, lng: 77.1980, name: 'Construction Zone Night', detail: 'Active construction zone. Multiple mugging incidents.', level: 'High' },
    { lat: 28.6042, lng: 77.2189, name: 'Old Quarter Alley', detail: 'Narrow lanes with limited surveillance.', level: 'Low' }
  ],
  safe: [
    { lat: 28.6180, lng: 77.2010, name: 'Janpath Commercial Zone', detail: 'High footfall, well-lit, CCTV coverage. Safe area.', safeLevel: 'Very Safe' },
    { lat: 28.6153, lng: 77.2073, name: 'Connaught Place Central', detail: 'Busy commercial hub with police presence 24/7.', safeLevel: 'Very Safe' },
    { lat: 28.6120, lng: 77.1960, name: 'Tolstoy Marg', detail: 'Government offices, security personnel present.', safeLevel: 'Safe' },
    { lat: 28.6200, lng: 77.2130, name: 'Barakhamba Road', detail: 'Well-patrolled area near metro station.', safeLevel: 'Safe' },
  ],
  police: [
    { lat: 28.6151, lng: 77.2087, name: 'Connaught Place Police Station', detail: 'Main police station. 24/7 emergency services.', phone: '011-23721111' },
    { lat: 28.6105, lng: 77.1978, name: 'Janpath Police Post', detail: 'Police outpost for tourist safety.', phone: '011-23737435' },
    { lat: 28.6230, lng: 77.2080, name: 'Barakhamba Road PS', detail: 'Full police station with emergency response team.', phone: '100' },
  ],
  hospital: [
    { lat: 28.6131, lng: 77.2173, name: 'Ram Manohar Lohia Hospital', detail: 'Government hospital with trauma center. 24/7 emergency.', phone: '011-23365525' },
    { lat: 28.6073, lng: 77.2005, name: 'Willingdon Hospital', detail: 'Multi-specialty hospital with ambulance services.', phone: '011-23017575' },
    { lat: 28.6249, lng: 77.2115, name: 'Lady Hardinge Medical College', detail: 'Major government hospital.', phone: '011-23408358' },
  ]
};

// ---- INITIALIZE MAP ----
function initSafetyMap() {
  if (safetyMap) return;

  safetyMap = L.map('safety-map', {
    center: [BASE_LAT, BASE_LNG],
    zoom: 14,
    zoomControl: true,
  });

  // Dark-ish OpenStreetMap tiles
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© <a href="https://openstreetmap.org">OpenStreetMap</a> contributors',
    maxZoom: 19
  }).addTo(safetyMap);

  // Create all layer groups
  layerGroups.unsafe = L.layerGroup().addTo(safetyMap);
  layerGroups.safe = L.layerGroup().addTo(safetyMap);
  layerGroups.police = L.layerGroup().addTo(safetyMap);
  layerGroups.hospital = L.layerGroup().addTo(safetyMap);
  layerGroups.radius = L.layerGroup().addTo(safetyMap);
  layerGroups.user = L.layerGroup().addTo(safetyMap);

  populateLayers();
  locateUser();
}

// ---- POPULATE ALL MARKERS ----
function populateLayers() {
  // UNSAFE zones (red)
  mapData.unsafe.forEach(pt => {
    const radius = pt.level === 'High' ? 180 : pt.level === 'Medium' ? 120 : 80;
    L.circle([pt.lat, pt.lng], {
      color: '#ef4444', fillColor: '#ef4444',
      fillOpacity: 0.18, radius, weight: 2
    }).addTo(layerGroups.unsafe);

    const marker = L.circleMarker([pt.lat, pt.lng], {
      radius: 8, fillColor: '#ef4444', color: '#fff',
      weight: 2, fillOpacity: 1
    }).addTo(layerGroups.unsafe);

    marker.bindPopup(createPopup('🔴', pt.name, `
      <strong>Type:</strong> Unsafe Zone<br/>
      <strong>Risk Level:</strong> ${pt.level}<br/>
      <strong>Details:</strong> ${pt.detail}<br/>
      <em style="color:#ef4444;">⚠️ Exercise caution in this area</em>
    `));
  });

  // SAFE zones (green)
  mapData.safe.forEach(pt => {
    L.circle([pt.lat, pt.lng], {
      color: '#22c55e', fillColor: '#22c55e',
      fillOpacity: 0.12, radius: 150, weight: 2
    }).addTo(layerGroups.safe);

    const marker = L.circleMarker([pt.lat, pt.lng], {
      radius: 8, fillColor: '#22c55e', color: '#fff',
      weight: 2, fillOpacity: 1
    }).addTo(layerGroups.safe);

    marker.bindPopup(createPopup('🟢', pt.name, `
      <strong>Type:</strong> Safe Zone<br/>
      <strong>Safety Level:</strong> ${pt.safeLevel}<br/>
      <strong>Details:</strong> ${pt.detail}
    `));
  });

  // POLICE stations (blue)
  mapData.police.forEach(pt => {
    const icon = L.divIcon({
      html: '<div style="background:#3b82f6;width:28px;height:28px;border-radius:50%;border:3px solid white;display:flex;align-items:center;justify-content:center;font-size:14px;box-shadow:0 2px 8px rgba(0,0,0,0.4);">🚔</div>',
      iconSize: [28, 28], iconAnchor: [14, 14]
    });
    L.marker([pt.lat, pt.lng], { icon }).addTo(layerGroups.police)
      .bindPopup(createPopup('🚔', pt.name, `
        <strong>Type:</strong> Police Station<br/>
        <strong>Details:</strong> ${pt.detail}<br/>
        <strong>Contact:</strong> <a href="tel:${pt.phone}">${pt.phone}</a>
      `));
  });

  // HOSPITALS (orange)
  mapData.hospital.forEach(pt => {
    const icon = L.divIcon({
      html: '<div style="background:#f97316;width:28px;height:28px;border-radius:50%;border:3px solid white;display:flex;align-items:center;justify-content:center;font-size:14px;box-shadow:0 2px 8px rgba(0,0,0,0.4);">🏥</div>',
      iconSize: [28, 28], iconAnchor: [14, 14]
    });
    L.marker([pt.lat, pt.lng], { icon }).addTo(layerGroups.hospital)
      .bindPopup(createPopup('🏥', pt.name, `
        <strong>Type:</strong> Hospital<br/>
        <strong>Details:</strong> ${pt.detail}<br/>
        <strong>Contact:</strong> <a href="tel:${pt.phone}">${pt.phone}</a>
      `));
  });
}

// ---- USER LOCATION ----
function locateUser() {
  if (!navigator.geolocation) {
    addUserLocation(BASE_LAT, BASE_LNG, false);
    return;
  }
  showToast('📍', 'Locating...', 'Getting your current position', 'blue');
  navigator.geolocation.getCurrentPosition(
    pos => {
      addUserLocation(pos.coords.latitude, pos.coords.longitude, true);
      showToast('✅', 'Location Found', 'Map centered on your position', 'green');
    },
    () => {
      addUserLocation(BASE_LAT, BASE_LNG, false);
      showToast('⚠️', 'GPS Unavailable', 'Showing default location (Delhi)', 'yellow');
    }
  );
}

function addUserLocation(lat, lng, real) {
  layerGroups.user.clearLayers();
  layerGroups.radius.clearLayers();

  // User marker
  const userIcon = L.divIcon({
    html: `<div style="background:#8b5cf6;width:20px;height:20px;border-radius:50%;border:3px solid white;box-shadow:0 2px 10px rgba(139,92,246,0.6);animation:pulse 2s infinite;"></div>`,
    iconSize: [20, 20], iconAnchor: [10, 10]
  });
  L.marker([lat, lng], { icon: userIcon }).addTo(layerGroups.user)
    .bindPopup(createPopup('📍', real ? 'Your Location' : 'Simulated Location (Delhi)', real ? 'Real-time GPS position' : 'GPS unavailable — showing default position'));

  // Pulsing accuracy circle
  L.circle([lat, lng], {
    color: '#8b5cf6', fillColor: '#8b5cf6',
    fillOpacity: 0.08, radius: 100, weight: 2, dashArray: '6,4'
  }).addTo(layerGroups.user);

  // Safety radius (blue ring)
  const safetyRadius = L.circle([lat, lng], {
    color: '#3b82f6', fillColor: '#3b82f6',
    fillOpacity: 0.05, radius: 500, weight: 2, dashArray: '8,6'
  }).addTo(layerGroups.radius);

  safetyRadius.bindPopup(createPopup('⭕', 'Your Safety Radius', '500m safety zone. Any incident within this radius alerts you.'));

  safetyMap.setView([lat, lng], 15);
  updateSafetyScore(lat, lng);
}

// ---- SAFETY SCORE ----
function updateSafetyScore(lat, lng) {
  // Count nearby unsafe zones within ~0.5km
  let unsafeNearby = 0;
  mapData.unsafe.forEach(pt => {
    const dist = haversine(lat, lng, pt.lat, pt.lng);
    if (dist < 0.5) unsafeNearby++;
  });

  let score = Math.max(30, 90 - unsafeNearby * 20);
  const circle = document.getElementById('safety-score-circle');
  const label = document.getElementById('safety-score-label');
  const bar = document.getElementById('score-bar');

  if (circle) circle.textContent = score;
  if (bar) bar.style.width = score + '%';

  if (score >= 70) {
    circle.className = 'score-circle good';
    if (label) { label.textContent = 'Relatively Safe'; label.style.color = 'var(--accent-green)'; }
    if (bar) bar.style.background = 'linear-gradient(90deg,var(--accent-green),#86efac)';
  } else if (score >= 45) {
    circle.className = 'score-circle moderate';
    if (label) { label.textContent = 'Moderate Risk'; label.style.color = 'var(--accent-yellow)'; }
    if (bar) bar.style.background = 'linear-gradient(90deg,var(--accent-yellow),#fde68a)';
  } else {
    circle.className = 'score-circle risky';
    if (label) { label.textContent = 'High Risk Area'; label.style.color = 'var(--accent-red)'; }
    if (bar) bar.style.background = 'linear-gradient(90deg,var(--accent-red),#fca5a5)';
  }
}

function haversine(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180) * Math.cos(lat2*Math.PI/180) * Math.sin(dLng/2)**2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}

// ---- LAYER TOGGLE ----
function toggleLayer(layerName) {
  activeFilters[layerName] = !activeFilters[layerName];
  const btn = document.getElementById('filter-' + layerName);

  if (activeFilters[layerName]) {
    safetyMap.addLayer(layerGroups[layerName]);
    btn.classList.add('active');
  } else {
    safetyMap.removeLayer(layerGroups[layerName]);
    btn.classList.remove('active');
  }
}

// ---- FLY TO POINT ----
function flyToPoint(lat, lng) {
  if (!safetyMap) return;
  safetyMap.flyTo([lat, lng], 17, { duration: 1.2 });
}

// ---- POPUP HTML ----
function createPopup(icon, title, body) {
  return `<div class="info-popup-content" style="min-width:200px;max-width:280px;">
    <div style="font-weight:700;margin-bottom:6px;font-size:0.95rem;">${icon} ${title}</div>
    <div style="font-size:0.82rem;color:#475569;line-height:1.6;">${body}</div>
  </div>`;
}

// ---- INIT ON PAGE LOAD ----
window.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('safety-map')) {
    // Wait for Leaflet to be available
    if (window.L) {
      initSafetyMap();
    } else {
      const interval = setInterval(() => {
        if (window.L) { clearInterval(interval); initSafetyMap(); }
      }, 100);
    }
  }
});
