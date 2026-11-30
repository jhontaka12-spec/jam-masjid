import type { MosqueConfig } from './mosqueConfig';

export const STANDALONE_PRAYTIMES_JS = `(() => {
  const D2R = Math.PI / 180;
  const R2D = 180 / Math.PI;

  function fixAngle(a) {
    let res = a - 360 * Math.floor(a / 360);
    if (res < 0) res += 360;
    return res;
  }

  function julianDate(year, month, day) {
    if (month <= 2) {
      year -= 1;
      month += 12;
    }
    const A = Math.floor(year / 100);
    const B = 2 - A + Math.floor(A / 4);
    return Math.floor(365.25 * (year + 4716)) + Math.floor(30.6001 * (month + 1)) + day + B - 1524.5;
  }

  function sunPosition(jd) {
    const D = jd - 2451545.0;
    const g = fixAngle(357.529 + 0.98560028 * D);
    const q = fixAngle(280.459 + 0.98564736 * D);
    const L = fixAngle(q + 1.915 * Math.sin(g * D2R) + 0.02 * Math.sin(2 * g * D2R));
    const e = 23.439 - 0.00000036 * D;
    const ra = (Math.atan2(Math.cos(e * D2R) * Math.sin(L * D2R), Math.cos(L * D2R)) * R2D) / 15;
    const decl = Math.asin(Math.sin(e * D2R) * Math.sin(L * D2R)) * R2D;
    let eqTime = q / 15 - ra;
    if (eqTime > 12) eqTime -= 24;
    if (eqTime < -12) eqTime += 24;
    return { decl, eqTime };
  }

  function hourAngle(lat, decl, angle) {
    const cosH =
      (Math.sin(angle * D2R) - Math.sin(lat * D2R) * Math.sin(decl * D2R)) /
      (Math.cos(lat * D2R) * Math.cos(decl * D2R));
    const clamped = Math.max(-1, Math.min(1, cosH));
    return (Math.acos(clamped) * R2D) / 15;
  }

  function calculatePrayerTimes(date, lat, lng, tz) {
    const jd = julianDate(date.getFullYear(), date.getMonth() + 1, date.getDate()) - lng / (15 * 24);
    const { decl, eqTime } = sunPosition(jd + 0.5);
    const midday = 12 + tz - lng / 15 - eqTime;

    const fajrHA = hourAngle(lat, decl, -20);
    const sunriseHA = hourAngle(lat, decl, -0.833);
    const asrAngle = Math.atan(1 / (1 + Math.tan(Math.abs(lat - decl) * D2R))) * R2D;
    const asrHA = hourAngle(lat, decl, asrAngle);
    const sunsetHA = hourAngle(lat, decl, -0.833);
    const ishaHA = hourAngle(lat, decl, -18);

    const toMin = (hours, ihtiyat) => {
      let m = Math.round(hours * 60) + ihtiyat;
      while (m < 0) m += 1440;
      while (m >= 1440) m -= 1440;
      return m;
    };

    return {
      subuh: toMin(midday - fajrHA, 2),
      terbit: toMin(midday - sunriseHA, -1),
      dzuhur: toMin(midday, 2),
      ashar: toMin(midday + asrHA, 2),
      maghrib: toMin(midday + sunsetHA, 2),
      isya: toMin(midday + ishaHA, 2)
    };
  }

  function formatMinutes(totalMinutes, use12) {
    let m = Math.round(totalMinutes) % 1440;
    if (m < 0) m += 1440;
    const h24 = Math.floor(m / 60);
    const min = m % 60;
    if (!use12) {
      return String(h24).padStart(2, "0") + ":" + String(min).padStart(2, "0");
    }
    const period = h24 >= 12 ? "PM" : "AM";
    const h12 = h24 % 12 || 12;
    return String(h12).padStart(2, "0") + ":" + String(min).padStart(2, "0") + " " + period;
  }

  const HIJRI_MONTHS = [
    "Muharram", "Safar", "Rabiul Awal", "Rabiul Akhir",
    "Jumadil Awal", "Jumadil Akhir", "Rajab", "Syaban",
    "Ramadhan", "Syawal", "Dzulqadah", "Dzulhijjah"
  ];

  function getHijriDateString(date, offsetDays) {
    const shifted = new Date(date.getTime() + (offsetDays || 0) * 86400000);
    const jd = Math.floor(julianDate(shifted.getFullYear(), shifted.getMonth() + 1, shifted.getDate()) + 0.5);
    const l = jd - 1948440 + 10632;
    const n = Math.floor((l - 1) / 10631);
    const l2 = l - 10631 * n + 354;
    const j =
      Math.floor((10985 - l2) / 5316) * Math.floor((50 * l2) / 17719) +
      Math.floor(l2 / 5670) * Math.floor((43 * l2) / 15238);
    const l3 =
      l2 -
      Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
      Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
      29;
    const month = Math.floor((24 * l3) / 709);
    const day = l3 - Math.floor((709 * month) / 24);
    const year = 30 * n + j - 30;
    const monthName = HIJRI_MONTHS[(month - 1 + 12) % 12] || "Muharram";
    return day + " " + monthName + " " + year + " H";
  }

  window.MosqueClockEngine = {
    calculatePrayerTimes,
    formatMinutes,
    getHijriDateString
  };
})();
`;

export const STANDALONE_STYLES_CSS = `*, *::before, *::after {
  box-sizing: border-box;
}

:root {
  --bg-scrim-opacity: 0.15;
}

html, body {
  margin: 0;
  padding: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
  font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  color: #ffffff;
  background: #0f172a;
  user-select: none;
}

.hidden {
  display: none !important;
}

.bg-image {
  position: fixed;
  inset: 0;
  background-size: cover;
  background-position: center;
  z-index: 0;
}

.bg-scrim {
  position: fixed;
  inset: 0;
  background: rgba(8, 15, 32, var(--bg-scrim-opacity, 0.15));
  z-index: 1;
}

.app-shell {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
}

.top-bar {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 16px;
  padding: 14px 24px;
  background: linear-gradient(180deg, rgba(15, 29, 54, 0.88) 0%, rgba(15, 29, 54, 0.65) 100%);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid rgba(255, 255, 255, 0.15);
}

.date-cluster {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.date-day {
  font-size: clamp(18px, 2.1vw, 28px);
  font-weight: 800;
  color: #fde047;
  line-height: 1.1;
}

.date-gregorian {
  font-size: clamp(13px, 1.4vw, 18px);
  font-weight: 600;
}

.date-hijri {
  font-size: clamp(12px, 1.25vw, 16px);
  color: #cbd5e1;
}

.mosque-identity {
  display: flex;
  align-items: center;
  gap: 14px;
  text-align: left;
}

.mosque-emblem {
  flex-shrink: 0;
  filter: drop-shadow(0 2px 6px rgba(0, 0, 0, 0.4));
}

.mosque-text h1 {
  margin: 0;
  font-size: clamp(20px, 2.4vw, 32px);
  font-weight: 800;
  line-height: 1.15;
  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.4);
}

.mosque-text p {
  margin: 2px 0 0;
  font-size: clamp(11px, 1.1vw, 15px);
  color: #e2e8f0;
}

.mosque-phone {
  color: #fde047 !important;
  font-weight: 600;
}

.clock-cluster {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 14px;
}

.clock-display {
  display: flex;
  align-items: baseline;
  gap: 8px;
  font-variant-numeric: tabular-nums;
}

.clock-hm {
  font-size: clamp(32px, 4.4vw, 62px);
  font-weight: 800;
  line-height: 1;
  letter-spacing: -0.02em;
  text-shadow: 0 2px 10px rgba(0, 0, 0, 0.45);
}

.clock-side {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  line-height: 1.1;
}

.clock-ampm {
  font-size: clamp(11px, 1vw, 14px);
  font-weight: 700;
  color: #fde047;
}

.clock-sec {
  font-size: clamp(16px, 1.8vw, 24px);
  font-weight: 700;
  color: #e2e8f0;
}

.top-actions {
  display: flex;
  gap: 8px;
}

.icon-btn {
  width: 42px;
  height: 42px;
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.25);
  background: rgba(15, 23, 42, 0.65);
  color: #ffffff;
  font-size: 18px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.icon-btn:hover, .icon-btn:focus-visible {
  background: rgba(30, 58, 138, 0.85);
  outline: 2px solid #fde047;
}

.center-stage {
  flex: 1;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  padding: 16px 24px;
}

.floating-pills {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.glass-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 18px;
  border-radius: 12px;
  background: rgba(15, 23, 42, 0.72);
  backdrop-filter: blur(8px);
  border: 1px solid rgba(255, 255, 255, 0.2);
  font-size: clamp(14px, 1.5vw, 20px);
  font-variant-numeric: tabular-nums;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.3);
}

.glass-pill strong {
  color: #fde047;
}

.prayer-strip {
  padding: 0 16px 12px;
}

.prayer-grid {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 10px;
}

.prayer-card {
  border-radius: 12px;
  overflow: hidden;
  text-align: center;
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.35);
  border: 2px solid rgba(255, 255, 255, 0.16);
  transition: transform 0.2s ease, border-color 0.2s ease;
}

.prayer-card.active {
  transform: translateY(-4px);
  border-color: #fde047;
  box-shadow: 0 10px 24px rgba(250, 204, 21, 0.32);
}

.prayer-head {
  padding: 7px 8px;
  font-size: clamp(13px, 1.35vw, 18px);
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  background: #1e3a8a;
}

.prayer-body {
  padding: 12px 8px;
  font-size: clamp(20px, 2.4vw, 34px);
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  background: #2563eb;
}

.prayer-card[data-prayer="subuh"] .prayer-head { background: #0e7490; }
.prayer-card[data-prayer="subuh"] .prayer-body { background: #0891b2; }
.prayer-card[data-prayer="terbit"] .prayer-head { background: #b45309; }
.prayer-card[data-prayer="terbit"] .prayer-body { background: #d97706; }
.prayer-card[data-prayer="dzuhur"] .prayer-head { background: #1d4ed8; }
.prayer-card[data-prayer="dzuhur"] .prayer-body { background: #2563eb; }
.prayer-card[data-prayer="ashar"] .prayer-head { background: #0f766e; }
.prayer-card[data-prayer="ashar"] .prayer-body { background: #0d9488; }
.prayer-card[data-prayer="maghrib"] .prayer-head { background: #9f1239; }
.prayer-card[data-prayer="maghrib"] .prayer-body { background: #be123c; }
.prayer-card[data-prayer="isya"] .prayer-head { background: #3730a3; }
.prayer-card[data-prayer="isya"] .prayer-body { background: #4338ca; }

.ticker-bar {
  background: #090d16;
  border-top: 1px solid rgba(255, 255, 255, 0.14);
  padding: 10px 0;
  overflow: hidden;
}

.ticker-viewport {
  width: 100%;
  overflow: hidden;
  white-space: nowrap;
}

.ticker-track {
  display: inline-block;
  padding-left: 100%;
  font-size: clamp(14px, 1.45vw, 20px);
  font-weight: 600;
  color: #f8fafc;
  animation: ticker-scroll 30s linear infinite;
}

@keyframes ticker-scroll {
  0% { transform: translateX(0); }
  100% { transform: translateX(-100%); }
}

.iqamah-overlay {
  position: fixed;
  inset: 0;
  z-index: 40;
  background: rgba(9, 14, 28, 0.92);
  backdrop-filter: blur(12px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}

.overlay-card {
  max-width: 620px;
  width: 100%;
  text-align: center;
  padding: 40px 28px;
  border-radius: 20px;
  background: linear-gradient(160deg, #1e3a68 0%, #0f172a 100%);
  border: 2px solid #fde047;
}

.overlay-badge {
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.12em;
  color: #fde047;
}

.overlay-title {
  margin: 12px 0 6px;
  font-size: clamp(32px, 5vw, 56px);
  font-weight: 800;
}

.overlay-timer {
  font-size: clamp(56px, 9vw, 96px);
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  color: #fde047;
  margin: 10px 0;
}

.overlay-sub {
  margin: 0 0 24px;
  color: #cbd5e1;
  font-size: 16px;
}

.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 50;
  background: rgba(2, 6, 23, 0.78);
  backdrop-filter: blur(6px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
}

.modal-panel {
  width: 100%;
  max-width: 820px;
  max-height: 90vh;
  background: #0f172a;
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 16px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  color: #f8fafc;
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  background: #1e293b;
  border-bottom: 1px solid rgba(255, 255, 255, 0.12);
}

.modal-header h2 {
  margin: 0;
  font-size: 18px;
}

.modal-body {
  padding: 20px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.form-section h3 {
  margin: 0 0 10px;
  font-size: 14px;
  color: #fde047;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.form-grid.five-cols {
  grid-template-columns: repeat(5, minmax(0, 1fr));
}

label {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 13px;
  color: #cbd5e1;
}

input[type="text"],
input[type="number"],
select,
textarea {
  width: 100%;
  padding: 9px 11px;
  border-radius: 8px;
  border: 1px solid #334155;
  background: #1e293b;
  color: #ffffff;
  font-size: 14px;
}

.bg-preview-wrap {
  margin-top: 10px;
}

.bg-preview {
  height: 96px;
  border-radius: 10px;
  background-size: cover;
  background-position: center;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 600;
  border: 1px solid #334155;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.8);
}

.adj-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.adj-item {
  background: #1e293b;
  padding: 10px;
  border-radius: 10px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 13px;
}

.stepper {
  display: flex;
  align-items: center;
  gap: 6px;
}

.stepper input {
  text-align: center;
}

.btn-step {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  border: 1px solid #475569;
  background: #334155;
  color: #ffffff;
  font-size: 16px;
  cursor: pointer;
}

.checkbox-row {
  flex-direction: row;
  align-items: center;
  margin-top: 10px;
}

.sync-actions, .gps-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}

.btn-primary, .btn-secondary, .btn-danger {
  padding: 10px 16px;
  border-radius: 8px;
  border: none;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

.btn-primary {
  background: #eab308;
  color: #0f172a;
}

.btn-secondary {
  background: #334155;
  color: #ffffff;
}

.btn-danger {
  background: #dc2626;
  color: #ffffff;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  padding-top: 8px;
}

@media (max-width: 768px) {
  .top-bar {
    grid-template-columns: 1fr;
    text-align: center;
    padding: 12px 14px;
    gap: 10px;
  }
  .mosque-identity, .clock-cluster {
    justify-content: center;
  }
  .prayer-grid {
    grid-template-columns: repeat(3, 1fr);
  }
  .form-grid, .form-grid.five-cols, .adj-grid {
    grid-template-columns: 1fr;
  }
}
`;

export function buildStandaloneHtml(): string {
  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <meta name="theme-color" content="#1f3b64" />
  <title>Jam Digital Masjid — TV &amp; HP</title>
  <link rel="icon" type="image/svg+xml" href="./icon.svg" />
  <link rel="stylesheet" href="./styles.css" />
</head>
<body data-theme="jasma">
  <div class="bg-image" id="bgImage" aria-hidden="true"></div>
  <div class="bg-scrim" id="bgScrim" aria-hidden="true"></div>

  <div class="app-shell" id="appShell">
    <header class="top-bar">
      <div class="date-cluster">
        <div class="date-day" id="dayName">Sabtu</div>
        <div class="date-gregorian" id="gregorianDate">30 November 2026</div>
        <div class="date-hijri" id="hijriDate">20 Jumadil Akhir 1448</div>
      </div>

      <div class="mosque-identity">
        <div class="mosque-emblem" aria-hidden="true">
          <svg viewBox="0 0 64 72" width="46" height="52">
            <path d="M8 66 L8 28 Q32 4 56 28 L56 66 Z" fill="#f7d348" stroke="#182b49" stroke-width="3"/>
            <circle cx="32" cy="27" r="7" fill="#182b49"/>
            <path d="M21 56 L21 43 Q21 36 32 36 Q43 36 43 43 L43 56 Z" fill="#182b49"/>
            <path d="M45 34 L51 30 M45 39 L52 39" stroke="#182b49" stroke-width="2.5" stroke-linecap="round"/>
          </svg>
        </div>
        <div class="mosque-text">
          <h1 id="mosqueName">Masjid Al-Ikhlas</h1>
          <p id="mosqueAddress">Jl. Raya Harmoni No. 12, Indonesia</p>
          <p class="mosque-phone" id="mosquePhone">HP: 0812-3456-7890</p>
        </div>
      </div>

      <div class="clock-cluster">
        <div class="clock-display" id="clockDisplay">
          <span class="clock-hm" id="clockHM">11:07</span>
          <span class="clock-side">
            <span class="clock-ampm" id="clockAmPm">WIB</span>
            <span class="clock-sec" id="clockSec">26</span>
          </span>
        </div>
        <div class="top-actions">
          <button type="button" class="icon-btn focusable" id="btnFullscreen" title="Layar Penuh (F)" aria-label="Layar Penuh">⛶</button>
          <button type="button" class="icon-btn focusable" id="btnSettings" title="Pengaturan (S)" aria-label="Pengaturan">⚙</button>
        </div>
      </div>
    </header>

    <main class="center-stage">
      <div class="floating-pills">
        <div class="glass-pill" id="nextPrayerPill">
          <span id="nextPrayerLabel">Dzuhur</span>
          <span>-</span>
          <strong id="nextPrayerCountdown">00:16:34</strong>
        </div>
        <div class="glass-pill" id="eventPill">
          <span id="eventLabel">Ramadhan 98 hari lagi</span>
        </div>
      </div>
    </main>

    <section class="prayer-strip" aria-label="Jadwal Waktu Sholat">
      <div class="prayer-grid" id="prayerGrid"></div>
    </section>

    <footer class="ticker-bar" aria-label="Teks Berjalan">
      <div class="ticker-viewport">
        <div class="ticker-track" id="tickerTrack">
          Janganlah engkau marah, niscaya bagimu sorga
        </div>
      </div>
    </footer>
  </div>

  <div class="iqamah-overlay hidden" id="iqamahOverlay" role="dialog" aria-modal="true" aria-labelledby="overlayTitle">
    <div class="overlay-card">
      <div class="overlay-badge" id="overlayBadge">WAKTU SHOLAT TELAH TIBA</div>
      <h2 class="overlay-title" id="overlayTitle">DZUHUR</h2>
      <div class="overlay-timer" id="overlayTimer">10:00</div>
      <p class="overlay-sub" id="overlaySub">Menuju Iqamah • Luruskan dan rapatkan shaf</p>
      <button type="button" class="btn-secondary focusable" id="btnDismissOverlay">Tutup Tampilan (Esc)</button>
    </div>
  </div>

  <div class="modal-backdrop hidden" id="settingsModal" role="dialog" aria-modal="true" aria-labelledby="settingsHeading">
    <div class="modal-panel">
      <div class="modal-header">
        <h2 id="settingsHeading">Pengaturan Jam Masjid</h2>
        <button type="button" class="icon-btn focusable" id="btnCloseSettings" aria-label="Tutup Pengaturan">✕</button>
      </div>

      <form id="settingsForm" class="modal-body">
        <div class="form-section">
          <h3>Identitas Masjid</h3>
          <div class="form-grid">
            <label><span>Nama Masjid</span><input type="text" id="inpMosqueName" required /></label>
            <label><span>Alamat Masjid</span><input type="text" id="inpMosqueAddress" /></label>
            <label><span>No. HP / Pengurus</span><input type="text" id="inpMosquePhone" placeholder="HP: 0812-3456-7890" /></label>
            <label>
              <span>Format Jam</span>
              <select id="inpTimeFormat">
                <option value="24">24 Jam (13:45)</option>
                <option value="12">12 Jam (01:45 PM)</option>
              </select>
            </label>
          </div>
        </div>

        <div class="form-section">
          <h3>Latar Belakang (Wallpaper Masjid)</h3>
          <div class="form-grid">
            <label><span>Pilih Gambar dari HP / TV / PC</span><input type="file" id="inpBgFile" accept="image/*" /></label>
            <label><span>Atau Tempel URL Gambar</span><input type="text" id="inpBgUrl" placeholder="https://contoh.com/masjid.jpg" /></label>
            <label><span>Kegelapan Lapisan (<span id="bgDimVal">15</span>%)</span><input type="range" id="inpBgDim" min="0" max="85" value="15" /></label>
            <div class="gps-row"><button type="button" class="btn-secondary focusable" id="btnClearBg">Pakai Latar Bawaan</button></div>
          </div>
          <div class="bg-preview-wrap"><div class="bg-preview" id="bgPreview">Latar Bawaan (Masjid Senja)</div></div>
        </div>

        <div class="form-section">
          <h3>Lokasi &amp; Jadwal Sholat</h3>
          <div class="form-grid">
            <label><span>Pilih Wilayah / Kota</span><select id="inpCityPreset"></select></label>
            <label><span>Nama Wilayah (Isi / Tambah Sendiri)</span><input type="text" id="inpCityName" placeholder="Contoh: Kec. Mlati, Yogyakarta" /></label>
            <div class="gps-row sync-actions">
              <button type="button" class="btn-secondary focusable" id="btnUseGPS">Ambil GPS</button>
              <button type="button" class="btn-secondary focusable" id="btnAddCity">+ Simpan ke Daftar</button>
              <button type="button" class="btn-danger focusable hidden" id="btnDeleteCity">Hapus Wilayah</button>
            </div>
            <div></div>
            <label><span>Latitude</span><input type="number" step="0.0001" id="inpLat" required /></label>
            <label><span>Longitude</span><input type="number" step="0.0001" id="inpLng" required /></label>
            <label>
              <span>Zona Waktu (UTC+)</span>
              <select id="inpTimezone">
                <option value="7">WIB (UTC+7)</option>
                <option value="8">WITA (UTC+8)</option>
                <option value="9">WIT (UTC+9)</option>
              </select>
            </label>
            <label><span>Koreksi Hijriah (Hari)</span><input type="number" min="-2" max="2" id="inpHijriOffset" /></label>
          </div>
        </div>

        <div class="form-section">
          <h3>Koreksi Jadwal Sholat (- / + Menit)</h3>
          <div class="adj-grid">
            <div class="adj-item"><span>Shubuh</span><div class="stepper"><button type="button" class="btn-step focusable" data-adj-target="adjSubuh" data-adj-delta="-1">−</button><input type="number" min="-30" max="30" id="adjSubuh" /><button type="button" class="btn-step focusable" data-adj-target="adjSubuh" data-adj-delta="1">+</button></div></div>
            <div class="adj-item"><span>Syuruq</span><div class="stepper"><button type="button" class="btn-step focusable" data-adj-target="adjTerbit" data-adj-delta="-1">−</button><input type="number" min="-30" max="30" id="adjTerbit" /><button type="button" class="btn-step focusable" data-adj-target="adjTerbit" data-adj-delta="1">+</button></div></div>
            <div class="adj-item"><span>Dzuhur</span><div class="stepper"><button type="button" class="btn-step focusable" data-adj-target="adjDzuhur" data-adj-delta="-1">−</button><input type="number" min="-30" max="30" id="adjDzuhur" /><button type="button" class="btn-step focusable" data-adj-target="adjDzuhur" data-adj-delta="1">+</button></div></div>
            <div class="adj-item"><span>Ashar</span><div class="stepper"><button type="button" class="btn-step focusable" data-adj-target="adjAshar" data-adj-delta="-1">−</button><input type="number" min="-30" max="30" id="adjAshar" /><button type="button" class="btn-step focusable" data-adj-target="adjAshar" data-adj-delta="1">+</button></div></div>
            <div class="adj-item"><span>Maghrib</span><div class="stepper"><button type="button" class="btn-step focusable" data-adj-target="adjMaghrib" data-adj-delta="-1">−</button><input type="number" min="-30" max="30" id="adjMaghrib" /><button type="button" class="btn-step focusable" data-adj-target="adjMaghrib" data-adj-delta="1">+</button></div></div>
            <div class="adj-item"><span>Isya</span><div class="stepper"><button type="button" class="btn-step focusable" data-adj-target="adjIsya" data-adj-delta="-1">−</button><input type="number" min="-30" max="30" id="adjIsya" /><button type="button" class="btn-step focusable" data-adj-target="adjIsya" data-adj-delta="1">+</button></div></div>
          </div>
        </div>

        <div class="form-section">
          <h3>Durasi Iqamah (Menit) &amp; Audio</h3>
          <div class="form-grid five-cols">
            <label><span>Subuh</span><input type="number" min="0" max="30" id="iqSubuh" /></label>
            <label><span>Dzuhur</span><input type="number" min="0" max="30" id="iqDzuhur" /></label>
            <label><span>Ashar</span><input type="number" min="0" max="30" id="iqAshar" /></label>
            <label><span>Maghrib</span><input type="number" min="0" max="30" id="iqMaghrib" /></label>
            <label><span>Isya</span><input type="number" min="0" max="30" id="iqIsya" /></label>
          </div>
          <label class="checkbox-row">
            <input type="checkbox" id="inpSoundEnabled" />
            <span>Bunyikan nada pengingat saat masuk waktu sholat &amp; selesai Iqamah</span>
          </label>
        </div>

        <div class="form-section">
          <h3>Teks Berjalan (Bawah) &amp; Info Kanan</h3>
          <label><span>Teks Berjalan (pisahkan antar pesan dengan tanda • )</span><textarea id="inpTicker" rows="2"></textarea></label>
          <label><span>Keterangan Kanan (kosongkan untuk hitung mundur hari besar Islam otomatis)</span><input type="text" id="inpCustomEvent" /></label>
        </div>

        <div class="form-section">
          <h3>Sinkronisasi TV &amp; HP (Ekspor / Impor)</h3>
          <div class="sync-actions">
            <button type="button" class="btn-secondary focusable" id="btnExportConfig">Ekspor Pengaturan (Salin JSON)</button>
            <button type="button" class="btn-secondary focusable" id="btnImportConfig">Impor Pengaturan</button>
            <button type="button" class="btn-secondary focusable" id="btnTestIqamah">Uji Layar Iqamah</button>
            <button type="button" class="btn-danger focusable" id="btnResetConfig">Reset Default</button>
          </div>
        </div>

        <div class="modal-footer">
          <button type="submit" class="btn-primary focusable">Simpan Pengaturan</button>
        </div>
      </form>
    </div>
  </div>

  <script src="./praytimes.js"></script>
  <script src="./app.js"></script>
</body>
</html>
`;
}

export function buildStandaloneAppJs(bakedConfig: MosqueConfig): string {
  const defaultConfigJson = JSON.stringify(bakedConfig, null, 2);
  return `(() => {
  const STORAGE_KEY = "jam_masjid_config_v2";

  const DEFAULT_BG_SVG = "data:image/svg+xml;utf8," + encodeURIComponent(\`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#3566b8"/>
          <stop offset="48%" stop-color="#87a6df"/>
          <stop offset="74%" stop-color="#f3c5a2"/>
          <stop offset="100%" stop-color="#e59a6c"/>
        </linearGradient>
        <linearGradient id="water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#6b7da8"/>
          <stop offset="50%" stop-color="#445c84"/>
          <stop offset="100%" stop-color="#223554"/>
        </linearGradient>
        <radialGradient id="sun" cx="0.72" cy="0.62" r="0.22">
          <stop offset="0%" stop-color="#fff4b8" stop-opacity="0.95"/>
          <stop offset="40%" stop-color="#f8b26a" stop-opacity="0.45"/>
          <stop offset="100%" stop-color="#f8b26a" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="1600" height="580" fill="url(#sky)"/>
      <rect width="1600" height="580" fill="url(#sun)"/>
      <rect y="560" width="1600" height="340" fill="url(#water)"/>
      <rect y="542" width="1600" height="22" fill="#2a3a52"/>
      <g transform="translate(820, 270)">
        <rect x="40" y="180" width="280" height="110" fill="#e6ecf5"/>
        <rect x="65" y="210" width="32" height="54" rx="16" fill="#3a527a"/>
        <rect x="115" y="210" width="32" height="54" rx="16" fill="#3a527a"/>
        <rect x="165" y="210" width="32" height="54" rx="16" fill="#3a527a"/>
        <rect x="215" y="210" width="32" height="54" rx="16" fill="#3a527a"/>
        <rect x="265" y="210" width="32" height="54" rx="16" fill="#3a527a"/>
        <path d="M110 180 C110 110, 155 75, 180 55 C205 75, 250 110, 250 180 Z" fill="#f3c64f"/>
        <rect x="177" y="24" width="6" height="34" fill="#f3c64f"/>
        <path d="M48 180 C48 145, 72 128, 82 118 C92 128, 116 145, 116 180 Z" fill="#d8e1f0"/>
        <path d="M244 180 C244 145, 268 128, 278 118 C288 128, 312 145, 312 180 Z" fill="#d8e1f0"/>
        <rect x="330" y="65" width="24" height="225" fill="#e6ecf5"/>
        <path d="M326 65 L342 35 L358 65 Z" fill="#f3c64f"/>
      </g>
      <g opacity="0.28" transform="translate(820, 850) scale(1, -0.75)">
        <rect x="40" y="180" width="280" height="110" fill="#f3c64f"/>
        <path d="M110 180 C110 110, 155 75, 180 55 C205 75, 250 110, 250 180 Z" fill="#f3c64f"/>
        <rect x="330" y="65" width="24" height="225" fill="#e6ecf5"/>
      </g>
      <ellipse cx="320" cy="240" rx="150" ry="42" fill="#ffffff" opacity="0.35"/>
      <ellipse cx="390" cy="225" rx="95" ry="34" fill="#ffffff" opacity="0.4"/>
    </svg>
  \`);

  const CITY_PRESETS = [
    { name: "Jakarta Pusat (WIB)", lat: -6.1751, lng: 106.8650, tz: 7 },
    { name: "Bandung (WIB)", lat: -6.9175, lng: 107.6191, tz: 7 },
    { name: "Semarang (WIB)", lat: -6.9667, lng: 110.4167, tz: 7 },
    { name: "Yogyakarta (WIB)", lat: -7.7956, lng: 110.3695, tz: 7 },
    { name: "Surabaya (WIB)", lat: -7.2575, lng: 112.7521, tz: 7 },
    { name: "Medan (WIB)", lat: 3.5952, lng: 98.6722, tz: 7 },
    { name: "Banda Aceh (WIB)", lat: 5.5483, lng: 95.3238, tz: 7 },
    { name: "Padang (WIB)", lat: -0.9471, lng: 100.4172, tz: 7 },
    { name: "Pekanbaru (WIB)", lat: 0.5071, lng: 101.4478, tz: 7 },
    { name: "Palembang (WIB)", lat: -2.9761, lng: 104.7754, tz: 7 },
    { name: "Pontianak (WIB)", lat: -0.0263, lng: 109.3425, tz: 7 },
    { name: "Banjarmasin (WITA)", lat: -3.3186, lng: 114.5944, tz: 8 },
    { name: "Balikpapan (WITA)", lat: -1.2379, lng: 116.8529, tz: 8 },
    { name: "Samarinda (WITA)", lat: -0.5022, lng: 117.1536, tz: 8 },
    { name: "Denpasar (WITA)", lat: -8.6705, lng: 115.2126, tz: 8 },
    { name: "Mataram (WITA)", lat: -8.5833, lng: 116.1167, tz: 8 },
    { name: "Makassar (WITA)", lat: -5.1477, lng: 119.4327, tz: 8 },
    { name: "Manado (WITA)", lat: 1.4748, lng: 124.8421, tz: 8 },
    { name: "Ambon (WIT)", lat: -3.6954, lng: 128.1814, tz: 9 },
    { name: "Jayapura (WIT)", lat: -2.5916, lng: 140.6690, tz: 9 }
  ];

  const DEFAULT_CONFIG = ${defaultConfigJson};

  const PRAYER_ORDER = [
    { key: "subuh", label: "Shubuh", hasIqamah: true },
    { key: "terbit", label: "Syuruq", hasIqamah: false },
    { key: "dzuhur", label: "Dzuhur", hasIqamah: true },
    { key: "ashar", label: "Ashar", hasIqamah: true },
    { key: "maghrib", label: "Maghrib", hasIqamah: true },
    { key: "isya", label: "Isya", hasIqamah: true }
  ];

  const el = (id) => document.getElementById(id);

  let config = loadConfig();
  let currentTimes = null;
  let lastDateKey = "";
  let triggeredPrayerKey = "";
  let iqamahState = { active: false, prayerLabel: "", endTimeMs: 0 };
  let pendingBgImage = "";

  function loadConfig() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(DEFAULT_CONFIG);
      const parsed = JSON.parse(raw);
      return {
        ...DEFAULT_CONFIG,
        ...parsed,
        customCities: Array.isArray(parsed.customCities) ? parsed.customCities : [],
        prayerOffsets: { ...DEFAULT_CONFIG.prayerOffsets, ...(parsed.prayerOffsets || {}) },
        iqamahMinutes: { ...DEFAULT_CONFIG.iqamahMinutes, ...(parsed.iqamahMinutes || {}) }
      };
    } catch {
      return structuredClone(DEFAULT_CONFIG);
    }
  }

  function saveConfig() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  }

  function playChime(type = "adzan") {
    if (!config.soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const notes = type === "iqamah" ? [880, 660, 880] : [523.25, 659.25, 783.99];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        const start = ctx.currentTime + i * 0.22;
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.18, start + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.38);
      });
    } catch {}
  }

  function getIslamicEventLabel(date, offsetDays = 0) {
    if (config.customEvent && config.customEvent.trim()) return config.customEvent.trim();
    const shifted = new Date(date.getTime() + offsetDays * 86400000);
    const jd = Math.floor(shifted.getTime() / 86400000 + 2440587.5);
    const l = jd - 1948440 + 10632;
    const n = Math.floor((l - 1) / 10631);
    const l2 = l - 10631 * n + 354;
    const j = Math.floor((10985 - l2) / 5316) * Math.floor((50 * l2) / 17719) + Math.floor(l2 / 5670) * Math.floor((43 * l2) / 15238);
    const l3 = l2 - Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) - Math.floor(j / 16) * Math.floor((15238 * j) / 43) + 29;
    const hMonth = Math.floor((24 * l3) / 709);
    const hDay = l3 - Math.floor((709 * hMonth) / 24);
    const dayOfHijriYear = (hMonth - 1) * 29.53 + hDay;
    const events = [
      { name: "Tahun Baru Hijriah", dayOfYear: 1 },
      { name: "Maulid Nabi", dayOfYear: 2 * 29.53 + 12 },
      { name: "Isra Mi'raj", dayOfYear: 6 * 29.53 + 27 },
      { name: "Awal Ramadhan", dayOfYear: 8 * 29.53 + 1 },
      { name: "Idul Fitri", dayOfYear: 9 * 29.53 + 1 },
      { name: "Idul Adha", dayOfYear: 11 * 29.53 + 10 }
    ];
    let best = null;
    for (const ev of events) {
      let diff = Math.round(ev.dayOfYear - dayOfHijriYear);
      if (diff < 0) diff += 354;
      if (!best || diff < best.diff) best = { name: ev.name, diff };
    }
    if (best.diff === 0) return \`Hari ini: \${best.name}\`;
    return \`\${best.name} \${best.diff} hari lagi\`;
  }

  function applyVisualConfig() {
    const customBg = config.bgImage && config.bgImage.trim();
    const bgSrc = customBg || DEFAULT_BG_SVG;
    el("bgImage").style.backgroundImage = \`url("\${bgSrc.replace(/"/g, '\\\\"')}")\`;
    const dimRatio = Number(config.bgDim ?? 15) / 100;
    el("bgScrim").style.setProperty("--bg-scrim-opacity", String(dimRatio));
    el("mosqueName").textContent = config.mosqueName;
    el("mosqueAddress").textContent = config.mosqueAddress;
    el("mosquePhone").textContent = config.mosquePhone || "";
    el("tickerTrack").textContent = config.ticker;
    el("eventLabel").textContent = getIslamicEventLabel(new Date(), Number(config.hijriOffset) || 0);
  }

  function updateBgPreview(src) {
    const preview = el("bgPreview");
    const effective = src || DEFAULT_BG_SVG;
    preview.style.backgroundImage = \`url("\${effective.replace(/"/g, '\\\\"')}")\`;
    preview.textContent = src ? "Pratinjau Latar Belakang Kustom" : "Latar Bawaan (Masjid Senja)";
  }

  function compressImageFile(file, maxW = 1920, maxH = 1080, quality = 0.82) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Gagal membaca file"));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("File bukan gambar yang valid"));
        img.onload = () => {
          let { width, height } = img;
          const ratio = Math.min(1, maxW / width, maxH / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL("image/jpeg", quality));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function startIqamah(prayerLabel, minutes) {
    if (!minutes || minutes <= 0) return;
    iqamahState = { active: true, prayerLabel, endTimeMs: Date.now() + minutes * 60 * 1000 };
    el("overlayBadge").textContent = "WAKTU SHOLAT TELAH TIBA";
    el("overlayTitle").textContent = prayerLabel.toUpperCase();
    el("overlaySub").textContent = "Menuju Iqamah • Luruskan dan rapatkan shaf";
    el("iqamahOverlay").classList.remove("hidden");
    playChime("adzan");
  }

  function dismissIqamah() {
    iqamahState.active = false;
    el("iqamahOverlay").classList.add("hidden");
  }

  function getTzLabel(tz) {
    if (Number(tz) === 8) return "WITA";
    if (Number(tz) === 9) return "WIT";
    return "WIB";
  }

  function updateClockAndPrayers() {
    const now = new Date();
    const dateKey = \`\${now.getFullYear()}-\${now.getMonth()}-\${now.getDate()}\`;
    if (dateKey !== lastDateKey || !currentTimes) {
      lastDateKey = dateKey;
      const rawTimes = window.MosqueClockEngine.calculatePrayerTimes(now, Number(config.lat), Number(config.lng), Number(config.tz));
      const offs = config.prayerOffsets || {};
      currentTimes = {
        ...rawTimes,
        subuh: rawTimes.subuh + (Number(offs.subuh) || 0),
        terbit: rawTimes.terbit + (Number(offs.terbit) || 0),
        dzuhur: rawTimes.dzuhur + (Number(offs.dzuhur) || 0),
        ashar: rawTimes.ashar + (Number(offs.ashar) || 0),
        maghrib: rawTimes.maghrib + (Number(offs.maghrib) || 0),
        isya: rawTimes.isya + (Number(offs.isya) || 0)
      };
      el("dayName").textContent = new Intl.DateTimeFormat("id-ID", { weekday: "long" }).format(now);
      el("gregorianDate").textContent = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric" }).format(now);
      el("hijriDate").textContent = window.MosqueClockEngine.getHijriDateString(now, Number(config.hijriOffset) || 0);
      el("eventLabel").textContent = getIslamicEventLabel(now, Number(config.hijriOffset) || 0);
    }

    const h24 = now.getHours();
    const m = now.getMinutes();
    const s = now.getSeconds();
    if (config.timeFormat === "12") {
      const h12 = h24 % 12 || 12;
      el("clockHM").textContent = \`\${String(h12).padStart(2, "0")}:\${String(m).padStart(2, "0")}\`;
      el("clockAmPm").textContent = h24 >= 12 ? "PM" : "AM";
    } else {
      el("clockHM").textContent = \`\${String(h24).padStart(2, "0")}:\${String(m).padStart(2, "0")}\`;
      el("clockAmPm").textContent = getTzLabel(config.tz);
    }
    el("clockSec").textContent = String(s).padStart(2, "0");

    const nowSec = h24 * 3600 + m * 60 + s;
    let nextPrayer = null;
    for (const item of PRAYER_ORDER) {
      const targetSec = currentTimes[item.key] * 60;
      if (targetSec > nowSec) {
        nextPrayer = { ...item, diffSec: targetSec - nowSec };
        break;
      }
    }
    if (!nextPrayer) {
      const tomorrowSubuhSec = (currentTimes.subuh + 1440) * 60;
      nextPrayer = { key: "subuh", label: "Shubuh", diffSec: tomorrowSubuhSec - nowSec };
    }

    const dh = Math.floor(nextPrayer.diffSec / 3600);
    const dm = Math.floor((nextPrayer.diffSec % 3600) / 60);
    const ds = nextPrayer.diffSec % 60;
    el("nextPrayerLabel").textContent = nextPrayer.label;
    el("nextPrayerCountdown").textContent = \`\${String(dh).padStart(2, "0")}:\${String(dm).padStart(2, "0")}:\${String(ds).padStart(2, "0")}\`;

    const currentMin = h24 * 60 + m;
    for (const item of PRAYER_ORDER) {
      if (item.hasIqamah && currentTimes[item.key] === currentMin && s === 0) {
        const triggerId = \`\${dateKey}-\${item.key}\`;
        if (triggeredPrayerKey !== triggerId) {
          triggeredPrayerKey = triggerId;
          startIqamah(item.label, Number(config.iqamahMinutes[item.key] || 10));
        }
      }
    }

    if (iqamahState.active) {
      const remSec = Math.max(0, Math.ceil((iqamahState.endTimeMs - Date.now()) / 1000));
      el("overlayTimer").textContent = \`\${String(Math.floor(remSec / 60)).padStart(2, "0")}:\${String(remSec % 60).padStart(2, "0")}\`;
      if (remSec === 0) {
        el("overlayBadge").textContent = "IQAMAH";
        el("overlaySub").textContent = "Luruskan & Rapatkan Shaf • Sholat akan segera dimulai";
        playChime("iqamah");
        setTimeout(() => {
          if (iqamahState.active && Date.now() >= iqamahState.endTimeMs) dismissIqamah();
        }, 12000);
      }
    }

    const grid = el("prayerGrid");
    const use12 = config.timeFormat === "12";
    grid.innerHTML = PRAYER_ORDER.map((item) => {
      const isNext = item.key === nextPrayer.key;
      const timeStr = window.MosqueClockEngine.formatMinutes(currentTimes[item.key], use12).replace(/ (AM|PM)/, "");
      return \`<div class="prayer-card\${isNext ? " active" : ""}" data-prayer="\${item.key}"><div class="prayer-head">\${item.label}</div><div class="prayer-body">\${timeStr}</div></div>\`;
    }).join("");
  }

  function populateCityDropdown() {
    const select = el("inpCityPreset");
    const customList = Array.isArray(config.customCities) ? config.customCities : [];
    const customOpts = customList.length
      ? \`<optgroup label="Wilayah Buatan Sendiri">\` + customList.map((c, idx) => \`<option value="user-\${idx}">\${c.name}</option>\`).join("") + \`</optgroup>\`
      : "";
    const presetOpts = \`<optgroup label="Kota Indonesia">\` + CITY_PRESETS.map((c, idx) => \`<option value="preset-\${idx}">\${c.name}</option>\`).join("") + \`</optgroup>\`;
    select.innerHTML = \`<option value="custom">-- Pilih Wilayah / Isi Sendiri --</option>\` + customOpts + presetOpts;
  }

  function updateDeleteCityButton() {
    const val = el("inpCityPreset").value;
    el("btnDeleteCity").classList.toggle("hidden", !val.startsWith("user-"));
  }

  function openSettings() {
    populateCityDropdown();
    el("inpMosqueName").value = config.mosqueName;
    el("inpMosqueAddress").value = config.mosqueAddress;
    el("inpMosquePhone").value = config.mosquePhone || "";
    el("inpTimeFormat").value = config.timeFormat;
    pendingBgImage = config.bgImage || "";
    el("inpBgFile").value = "";
    el("inpBgUrl").value = pendingBgImage.startsWith("data:") ? "" : pendingBgImage;
    el("inpBgDim").value = String(config.bgDim ?? 15);
    el("bgDimVal").textContent = String(config.bgDim ?? 15);
    updateBgPreview(pendingBgImage);
    el("inpCityName").value = config.cityLabel || "";
    el("inpCityPreset").value = "custom";
    updateDeleteCityButton();
    el("inpLat").value = config.lat;
    el("inpLng").value = config.lng;
    el("inpTimezone").value = String(config.tz);
    el("inpHijriOffset").value = config.hijriOffset;
    const offs = config.prayerOffsets || {};
    el("adjSubuh").value = offs.subuh ?? 0;
    el("adjTerbit").value = offs.terbit ?? 0;
    el("adjDzuhur").value = offs.dzuhur ?? 0;
    el("adjAshar").value = offs.ashar ?? 0;
    el("adjMaghrib").value = offs.maghrib ?? 0;
    el("adjIsya").value = offs.isya ?? 0;
    el("iqSubuh").value = config.iqamahMinutes.subuh;
    el("iqDzuhur").value = config.iqamahMinutes.dzuhur;
    el("iqAshar").value = config.iqamahMinutes.ashar;
    el("iqMaghrib").value = config.iqamahMinutes.maghrib;
    el("iqIsya").value = config.iqamahMinutes.isya;
    el("inpSoundEnabled").checked = Boolean(config.soundEnabled);
    el("inpTicker").value = config.ticker;
    el("inpCustomEvent").value = config.customEvent || "";
    el("settingsModal").classList.remove("hidden");
  }

  function closeSettings() {
    el("settingsModal").classList.add("hidden");
  }

  async function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      else await document.exitFullscreen();
    } catch {}
  }

  function initEvents() {
    el("btnFullscreen").addEventListener("click", toggleFullscreen);
    el("btnSettings").addEventListener("click", openSettings);
    el("btnCloseSettings").addEventListener("click", closeSettings);
    el("btnDismissOverlay").addEventListener("click", dismissIqamah);

    document.querySelectorAll(".btn-step[data-adj-target]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = el(btn.dataset.adjTarget);
        const delta = parseInt(btn.dataset.adjDelta, 10) || 0;
        if (!target) return;
        target.value = String(Math.max(-30, Math.min(30, (parseInt(target.value, 10) || 0) + delta)));
      });
    });

    el("inpBgFile").addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        pendingBgImage = await compressImageFile(file);
        el("inpBgUrl").value = "";
        updateBgPreview(pendingBgImage);
      } catch (err) {
        alert(err.message || "Gagal memuat gambar.");
      }
    });

    el("inpBgUrl").addEventListener("input", (e) => {
      pendingBgImage = e.target.value.trim();
      updateBgPreview(pendingBgImage);
    });

    el("inpBgDim").addEventListener("input", (e) => { el("bgDimVal").textContent = e.target.value; });
    el("btnClearBg").addEventListener("click", () => {
      pendingBgImage = "";
      el("inpBgFile").value = "";
      el("inpBgUrl").value = "";
      updateBgPreview("");
    });

    el("inpCityPreset").addEventListener("change", (e) => {
      const val = e.target.value;
      updateDeleteCityButton();
      const source = val.startsWith("preset-") ? CITY_PRESETS[Number(val.replace("preset-", ""))] : val.startsWith("user-") ? (config.customCities || [])[Number(val.replace("user-", ""))] : null;
      if (source) {
        el("inpCityName").value = source.name;
        el("inpLat").value = source.lat;
        el("inpLng").value = source.lng;
        el("inpTimezone").value = String(source.tz);
      }
    });

    el("btnAddCity").addEventListener("click", () => {
      const name = el("inpCityName").value.trim();
      const lat = parseFloat(el("inpLat").value);
      const lng = parseFloat(el("inpLng").value);
      const tz = parseInt(el("inpTimezone").value, 10) || 7;
      if (!name || Number.isNaN(lat) || Number.isNaN(lng)) return;
      config.customCities = Array.isArray(config.customCities) ? config.customCities : [];
      const existingIdx = config.customCities.findIndex((c) => c.name.toLowerCase() === name.toLowerCase());
      const entry = { name, lat, lng, tz };
      if (existingIdx >= 0) config.customCities[existingIdx] = entry;
      else config.customCities.push(entry);
      saveConfig();
      populateCityDropdown();
      el("inpCityPreset").value = \`user-\${config.customCities.findIndex((c) => c.name === name)}\`;
      updateDeleteCityButton();
    });

    el("btnDeleteCity").addEventListener("click", () => {
      const val = el("inpCityPreset").value;
      if (!val.startsWith("user-")) return;
      const idx = Number(val.replace("user-", ""));
      config.customCities.splice(idx, 1);
      saveConfig();
      populateCityDropdown();
      el("inpCityPreset").value = "custom";
      updateDeleteCityButton();
    });

    el("btnUseGPS").addEventListener("click", () => {
      if (!navigator.geolocation) return;
      navigator.geolocation.getCurrentPosition((pos) => {
        el("inpLat").value = pos.coords.latitude.toFixed(4);
        el("inpLng").value = pos.coords.longitude.toFixed(4);
        if (!el("inpCityName").value.trim()) el("inpCityName").value = "Lokasi GPS Saya";
      });
    });

    el("settingsForm").addEventListener("submit", (e) => {
      e.preventDefault();
      config.mosqueName = el("inpMosqueName").value.trim() || DEFAULT_CONFIG.mosqueName;
      config.mosqueAddress = el("inpMosqueAddress").value.trim();
      config.mosquePhone = el("inpMosquePhone").value.trim();
      config.timeFormat = el("inpTimeFormat").value;
      const urlVal = el("inpBgUrl").value.trim();
      config.bgImage = urlVal || pendingBgImage || "";
      config.bgDim = parseInt(el("inpBgDim").value, 10) || 0;
      config.cityLabel = el("inpCityName").value.trim() || config.cityLabel || "Wilayah Kustom";
      config.lat = parseFloat(el("inpLat").value) || DEFAULT_CONFIG.lat;
      config.lng = parseFloat(el("inpLng").value) || DEFAULT_CONFIG.lng;
      config.tz = parseInt(el("inpTimezone").value, 10) || 7;
      config.hijriOffset = parseInt(el("inpHijriOffset").value, 10) || 0;
      config.prayerOffsets = {
        subuh: parseInt(el("adjSubuh").value, 10) || 0,
        terbit: parseInt(el("adjTerbit").value, 10) || 0,
        dzuhur: parseInt(el("adjDzuhur").value, 10) || 0,
        ashar: parseInt(el("adjAshar").value, 10) || 0,
        maghrib: parseInt(el("adjMaghrib").value, 10) || 0,
        isya: parseInt(el("adjIsya").value, 10) || 0
      };
      config.soundEnabled = el("inpSoundEnabled").checked;
      config.ticker = el("inpTicker").value.trim() || DEFAULT_CONFIG.ticker;
      config.customEvent = el("inpCustomEvent").value.trim();
      config.iqamahMinutes = {
        subuh: parseInt(el("iqSubuh").value, 10) || 10,
        dzuhur: parseInt(el("iqDzuhur").value, 10) || 10,
        ashar: parseInt(el("iqAshar").value, 10) || 10,
        maghrib: parseInt(el("iqMaghrib").value, 10) || 7,
        isya: parseInt(el("iqIsya").value, 10) || 10
      };
      lastDateKey = "";
      saveConfig();
      applyVisualConfig();
      updateClockAndPrayers();
      closeSettings();
    });

    el("btnTestIqamah").addEventListener("click", () => {
      closeSettings();
      startIqamah("Dzuhur (Uji Coba)", 1);
    });

    el("btnResetConfig").addEventListener("click", () => {
      config = structuredClone(DEFAULT_CONFIG);
      saveConfig();
      lastDateKey = "";
      applyVisualConfig();
      updateClockAndPrayers();
      closeSettings();
    });

    document.addEventListener("keydown", (e) => {
      const modalOpen = !el("settingsModal").classList.contains("hidden");
      if (e.key === "Escape" || e.key === "Backspace") {
        if (iqamahState.active) dismissIqamah();
        else if (modalOpen && e.key === "Escape") closeSettings();
      } else if (!modalOpen && (e.key === "s" || e.key === "S")) openSettings();
      else if (!modalOpen && (e.key === "f" || e.key === "F")) toggleFullscreen();
    });
  }

  populateCityDropdown();
  applyVisualConfig();
  initEvents();
  updateClockAndPrayers();
  setInterval(updateClockAndPrayers, 1000);
})();
`;
}
