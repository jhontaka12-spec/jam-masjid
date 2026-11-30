(() => {
  const STORAGE_KEY = "jam_masjid_config_v2";

  // Latar belakang bawaan bergaya masjid tepi air saat senja (SVG ringan, 100% offline)
  const DEFAULT_BG_SVG = "data:image/svg+xml;utf8," + encodeURIComponent(`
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
      <!-- Horizon & distant city -->
      <rect y="542" width="1600" height="22" fill="#2a3a52"/>
      <!-- Mosque silhouette & golden dome -->
      <g transform="translate(820, 270)">
        <rect x="40" y="180" width="280" height="110" fill="#e6ecf5"/>
        <rect x="65" y="210" width="32" height="54" rx="16" fill="#3a527a"/>
        <rect x="115" y="210" width="32" height="54" rx="16" fill="#3a527a"/>
        <rect x="165" y="210" width="32" height="54" rx="16" fill="#3a527a"/>
        <rect x="215" y="210" width="32" height="54" rx="16" fill="#3a527a"/>
        <rect x="265" y="210" width="32" height="54" rx="16" fill="#3a527a"/>
        <!-- Main Dome -->
        <path d="M110 180 C110 110, 155 75, 180 55 C205 75, 250 110, 250 180 Z" fill="#f3c64f"/>
        <rect x="177" y="24" width="6" height="34" fill="#f3c64f"/>
        <!-- Side Domes -->
        <path d="M48 180 C48 145, 72 128, 82 118 C92 128, 116 145, 116 180 Z" fill="#d8e1f0"/>
        <path d="M244 180 C244 145, 268 128, 278 118 C288 128, 312 145, 312 180 Z" fill="#d8e1f0"/>
        <!-- Minaret -->
        <rect x="330" y="65" width="24" height="225" fill="#e6ecf5"/>
        <path d="M326 65 L342 35 L358 65 Z" fill="#f3c64f"/>
      </g>
      <!-- Water reflection -->
      <g opacity="0.28" transform="translate(820, 850) scale(1, -0.75)">
        <rect x="40" y="180" width="280" height="110" fill="#f3c64f"/>
        <path d="M110 180 C110 110, 155 75, 180 55 C205 75, 250 110, 250 180 Z" fill="#f3c64f"/>
        <rect x="330" y="65" width="24" height="225" fill="#e6ecf5"/>
      </g>
      <!-- Soft clouds -->
      <ellipse cx="320" cy="240" rx="150" ry="42" fill="#ffffff" opacity="0.35"/>
      <ellipse cx="390" cy="225" rx="95" ry="34" fill="#ffffff" opacity="0.4"/>
    </svg>
  `);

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

  const DEFAULT_CONFIG = {
    mosqueName: "Masjid Al-Ikhlas",
    mosqueAddress: "Jl. Raya Harmoni No. 12, Indonesia",
    mosquePhone: "HP: 0812-3456-7890",
    timeFormat: "24",
    bgImage: "",
    bgDim: 15,
    cityLabel: "Jakarta Pusat (WIB)",
    customCities: [],
    lat: -6.1751,
    lng: 106.8650,
    tz: 7,
    hijriOffset: 0,
    soundEnabled: true,
    prayerOffsets: {
      subuh: 0,
      terbit: 0,
      dzuhur: 0,
      ashar: 0,
      maghrib: 0,
      isya: 0
    },
    iqamahMinutes: {
      subuh: 12,
      dzuhur: 10,
      ashar: 10,
      maghrib: 7,
      isya: 10
    },
    ticker: "Janganlah engkau marah, niscaya bagimu sorga • Luruskan dan rapatkan shaf sebelum sholat dimulai • Mohon senyapkan HP selama di dalam masjid",
    customEvent: ""
  };

  // 6 kolom utama sesuai tampilan TV (Shubuh, Syuruq, Dzuhur, Ashar, Maghrib, Isya)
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
  let wakeLock = null;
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
    } catch {
      // Ignore audio restriction if browser hasn't had user interaction
    }
  }

  function getIslamicEventLabel(date, offsetDays = 0) {
    if (config.customEvent && config.customEvent.trim()) {
      return config.customEvent.trim();
    }
    const shifted = new Date(date.getTime() + offsetDays * 86400000);
    // Estimasi hari besar Islam menggunakan kalender Hijriah algoritmik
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
      if (!best || diff < best.diff) {
        best = { name: ev.name, diff };
      }
    }
    if (best.diff === 0) return `Hari ini: ${best.name}`;
    return `${best.name} ${best.diff} hari lagi`;
  }

  function applyVisualConfig() {
    const customBg = config.bgImage && config.bgImage.trim();
    const bgSrc = customBg || DEFAULT_BG_SVG;
    el("bgImage").style.backgroundImage = `url("${bgSrc.replace(/"/g, '\\"')}")`;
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
    preview.style.backgroundImage = `url("${effective.replace(/"/g, '\\"')}")`;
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
    iqamahState = {
      active: true,
      prayerLabel,
      endTimeMs: Date.now() + minutes * 60 * 1000
    };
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
    const dateKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;

    if (dateKey !== lastDateKey || !currentTimes) {
      lastDateKey = dateKey;
      const rawTimes = window.MosqueClockEngine.calculatePrayerTimes(
        now,
        Number(config.lat),
        Number(config.lng),
        Number(config.tz)
      );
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
      el("gregorianDate").textContent = new Intl.DateTimeFormat("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric"
      }).format(now);
      el("hijriDate").textContent = window.MosqueClockEngine.getHijriDateString(now, Number(config.hijriOffset) || 0);
      el("eventLabel").textContent = getIslamicEventLabel(now, Number(config.hijriOffset) || 0);
    }

    // Format clock
    const h24 = now.getHours();
    const m = now.getMinutes();
    const s = now.getSeconds();
    if (config.timeFormat === "12") {
      const h12 = h24 % 12 || 12;
      el("clockHM").textContent = `${String(h12).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
      el("clockAmPm").textContent = h24 >= 12 ? "PM" : "AM";
    } else {
      el("clockHM").textContent = `${String(h24).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
      el("clockAmPm").textContent = getTzLabel(config.tz);
    }
    el("clockSec").textContent = String(s).padStart(2, "0");

    // Determine next prayer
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
    el("nextPrayerCountdown").textContent = `${String(dh).padStart(2, "0")}:${String(dm).padStart(2, "0")}:${String(ds).padStart(2, "0")}`;

    // Trigger Iqamah if exact prayer minute arrives
    const currentMin = h24 * 60 + m;
    for (const item of PRAYER_ORDER) {
      if (item.hasIqamah && currentTimes[item.key] === currentMin && s === 0) {
        const triggerId = `${dateKey}-${item.key}`;
        if (triggeredPrayerKey !== triggerId) {
          triggeredPrayerKey = triggerId;
          const iqMin = Number(config.iqamahMinutes[item.key] || 10);
          startIqamah(item.label, iqMin);
        }
      }
    }

    // Update Iqamah overlay timer if active
    if (iqamahState.active) {
      const remSec = Math.max(0, Math.ceil((iqamahState.endTimeMs - Date.now()) / 1000));
      const rm = Math.floor(remSec / 60);
      const rs = remSec % 60;
      el("overlayTimer").textContent = `${String(rm).padStart(2, "0")}:${String(rs).padStart(2, "0")}`;
      if (remSec === 0) {
        el("overlayBadge").textContent = "IQAMAH";
        el("overlaySub").textContent = "Luruskan & Rapatkan Shaf • Sholat akan segera dimulai";
        playChime("iqamah");
        setTimeout(() => {
          if (iqamahState.active && Date.now() >= iqamahState.endTimeMs) {
            dismissIqamah();
          }
        }, 12000);
      }
    }

    // Render 6-Column Colored Prayer Cards
    const grid = el("prayerGrid");
    const use12 = config.timeFormat === "12";
    grid.innerHTML = PRAYER_ORDER.map((item) => {
      const isNext = item.key === nextPrayer.key;
      const timeStr = window.MosqueClockEngine.formatMinutes(currentTimes[item.key], use12).replace(/ (AM|PM)/, "");
      return `
        <div class="prayer-card${isNext ? " active" : ""}" data-prayer="${item.key}">
          <div class="prayer-head">${item.label}</div>
          <div class="prayer-body">${timeStr}</div>
        </div>
      `;
    }).join("");
  }

  function populateCityDropdown() {
    const select = el("inpCityPreset");
    const customList = Array.isArray(config.customCities) ? config.customCities : [];
    const customOpts = customList.length
      ? `<optgroup label="Wilayah Buatan Sendiri">` +
        customList.map((c, idx) => `<option value="user-${idx}">${c.name}</option>`).join("") +
        `</optgroup>`
      : "";
    const presetOpts = `<optgroup label="Kota Indonesia">` +
      CITY_PRESETS.map((c, idx) => `<option value="preset-${idx}">${c.name}</option>`).join("") +
      `</optgroup>`;
    select.innerHTML = `<option value="custom">-- Pilih Wilayah / Isi Sendiri --</option>` + customOpts + presetOpts;
  }

  function updateDeleteCityButton() {
    const val = el("inpCityPreset").value;
    if (val.startsWith("user-")) {
      el("btnDeleteCity").classList.remove("hidden");
    } else {
      el("btnDeleteCity").classList.add("hidden");
    }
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
    el("inpMosqueName").focus();
  }

  function closeSettings() {
    el("settingsModal").classList.add("hidden");
  }

  async function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore if not supported
    }
  }

  async function requestWakeLock() {
    if ("wakeLock" in navigator) {
      try {
        wakeLock = await navigator.wakeLock.request("screen");
      } catch {
        // Ignore if battery saver blocks wake lock
      }
    }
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
        const nextVal = Math.max(-30, Math.min(30, (parseInt(target.value, 10) || 0) + delta));
        target.value = String(nextVal);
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

    el("inpBgDim").addEventListener("input", (e) => {
      el("bgDimVal").textContent = e.target.value;
    });

    el("btnClearBg").addEventListener("click", () => {
      pendingBgImage = "";
      el("inpBgFile").value = "";
      el("inpBgUrl").value = "";
      updateBgPreview("");
    });

    el("inpCityPreset").addEventListener("change", (e) => {
      const val = e.target.value;
      updateDeleteCityButton();
      if (val.startsWith("preset-")) {
        const c = CITY_PRESETS[Number(val.replace("preset-", ""))];
        if (c) {
          el("inpCityName").value = c.name;
          el("inpLat").value = c.lat;
          el("inpLng").value = c.lng;
          el("inpTimezone").value = String(c.tz);
        }
      } else if (val.startsWith("user-")) {
        const c = (config.customCities || [])[Number(val.replace("user-", ""))];
        if (c) {
          el("inpCityName").value = c.name;
          el("inpLat").value = c.lat;
          el("inpLng").value = c.lng;
          el("inpTimezone").value = String(c.tz);
        }
      }
    });

    el("btnAddCity").addEventListener("click", () => {
      const name = el("inpCityName").value.trim();
      const lat = parseFloat(el("inpLat").value);
      const lng = parseFloat(el("inpLng").value);
      const tz = parseInt(el("inpTimezone").value, 10) || 7;
      if (!name) {
        alert("Isi dulu Nama Wilayah yang ingin ditambahkan.");
        el("inpCityName").focus();
        return;
      }
      if (Number.isNaN(lat) || Number.isNaN(lng)) {
        alert("Latitude dan Longitude harus berupa angka yang valid.");
        return;
      }
      config.customCities = Array.isArray(config.customCities) ? config.customCities : [];
      const existingIdx = config.customCities.findIndex((c) => c.name.toLowerCase() === name.toLowerCase());
      const entry = { name, lat, lng, tz };
      if (existingIdx >= 0) {
        config.customCities[existingIdx] = entry;
      } else {
        config.customCities.push(entry);
      }
      saveConfig();
      populateCityDropdown();
      const savedIdx = config.customCities.findIndex((c) => c.name === name);
      el("inpCityPreset").value = `user-${savedIdx}`;
      updateDeleteCityButton();
      alert(`Wilayah "${name}" berhasil ditambahkan ke daftar!`);
    });

    el("btnDeleteCity").addEventListener("click", () => {
      const val = el("inpCityPreset").value;
      if (!val.startsWith("user-")) return;
      const idx = Number(val.replace("user-", ""));
      const target = config.customCities[idx];
      if (!target) return;
      if (confirm(`Hapus wilayah "${target.name}" dari daftar?`)) {
        config.customCities.splice(idx, 1);
        saveConfig();
        populateCityDropdown();
        el("inpCityPreset").value = "custom";
        updateDeleteCityButton();
      }
    });

    el("btnUseGPS").addEventListener("click", () => {
      if (!navigator.geolocation) {
        alert("Browser/perangkat ini tidak mendukung GPS.");
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          el("inpLat").value = pos.coords.latitude.toFixed(4);
          el("inpLng").value = pos.coords.longitude.toFixed(4);
          if (!el("inpCityName").value.trim()) {
            el("inpCityName").value = "Lokasi GPS Saya";
          }
          alert("Koordinat GPS berhasil didapatkan! Klik '+ Simpan ke Daftar' jika ingin menyimpannya.");
        },
        () => alert("Gagal mengambil lokasi GPS. Pastikan izin lokasi aktif.")
      );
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

    el("btnExportConfig").addEventListener("click", async () => {
      const json = JSON.stringify(config);
      try {
        await navigator.clipboard.writeText(json);
        alert("Pengaturan berhasil disalin ke clipboard!");
      } catch {
        prompt("Salin teks pengaturan JSON di bawah ini:", json);
      }
    });

    el("btnImportConfig").addEventListener("click", () => {
      const json = prompt("Tempel teks JSON pengaturan dari HP/TV lain:");
      if (!json) return;
      try {
        const parsed = JSON.parse(json);
        config = { ...DEFAULT_CONFIG, ...parsed };
        saveConfig();
        lastDateKey = "";
        applyVisualConfig();
        updateClockAndPrayers();
        closeSettings();
        alert("Pengaturan berhasil diimpor!");
      } catch {
        alert("Format JSON tidak valid.");
      }
    });

    el("btnResetConfig").addEventListener("click", () => {
      if (confirm("Kembalikan semua pengaturan ke awal?")) {
        config = structuredClone(DEFAULT_CONFIG);
        saveConfig();
        lastDateKey = "";
        applyVisualConfig();
        updateClockAndPrayers();
        closeSettings();
      }
    });

    document.addEventListener("keydown", (e) => {
      const modalOpen = !el("settingsModal").classList.contains("hidden");
      if (e.key === "Escape" || e.key === "Backspace") {
        if (iqamahState.active) {
          dismissIqamah();
        } else if (modalOpen && e.key === "Escape") {
          closeSettings();
        }
      } else if (!modalOpen && (e.key === "s" || e.key === "S")) {
        openSettings();
      } else if (!modalOpen && (e.key === "f" || e.key === "F")) {
        toggleFullscreen();
      }
    });

    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") {
        requestWakeLock();
      }
    });
  }

  function registerSW() {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }
  }

  // Boot
  populateCityDropdown();
  applyVisualConfig();
  initEvents();
  updateClockAndPrayers();
  requestWakeLock();
  registerSW();

  setInterval(updateClockAndPrayers, 1000);
})();
