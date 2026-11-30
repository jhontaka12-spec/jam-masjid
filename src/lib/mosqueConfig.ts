import type { CityPreset, PrayerMinutes } from './praytimes';

export const STORAGE_KEY = 'jam_masjid_config_v2';

export const DEFAULT_BG_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(`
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
  `);

export interface IqamahMinutes {
  subuh: number;
  dzuhur: number;
  ashar: number;
  maghrib: number;
  isya: number;
}

export interface MosqueConfig {
  mosqueName: string;
  mosqueAddress: string;
  mosquePhone: string;
  timeFormat: '24' | '12';
  bgImage: string;
  bgDim: number;
  cityLabel: string;
  customCities: CityPreset[];
  lat: number;
  lng: number;
  tz: number;
  hijriOffset: number;
  soundEnabled: boolean;
  prayerOffsets: PrayerMinutes;
  iqamahMinutes: IqamahMinutes;
  ticker: string;
  customEvent: string;
}

export const DEFAULT_CONFIG: MosqueConfig = {
  mosqueName: 'Masjid Al-Ikhlas',
  mosqueAddress: 'Jl. Raya Harmoni No. 12, Indonesia',
  mosquePhone: 'HP: 0812-3456-7890',
  timeFormat: '24',
  bgImage: '',
  bgDim: 15,
  cityLabel: 'Jakarta Pusat (WIB)',
  customCities: [],
  lat: -6.1751,
  lng: 106.865,
  tz: 7,
  hijriOffset: 0,
  soundEnabled: true,
  prayerOffsets: {
    subuh: 0,
    terbit: 0,
    dzuhur: 0,
    ashar: 0,
    maghrib: 0,
    isya: 0,
  },
  iqamahMinutes: {
    subuh: 12,
    dzuhur: 10,
    ashar: 10,
    maghrib: 7,
    isya: 10,
  },
  ticker:
    'Janganlah engkau marah, niscaya bagimu sorga • Luruskan dan rapatkan shaf sebelum sholat dimulai • Mohon senyapkan HP selama di dalam masjid',
  customEvent: '',
};

export interface PrayerItemMeta {
  key: keyof PrayerMinutes;
  label: string;
  hasIqamah: boolean;
  headColor: string;
  bodyColor: string;
}

export const PRAYER_ORDER: PrayerItemMeta[] = [
  { key: 'subuh', label: 'Shubuh', hasIqamah: true, headColor: '#0e7490', bodyColor: '#0891b2' },
  { key: 'terbit', label: 'Syuruq', hasIqamah: false, headColor: '#b45309', bodyColor: '#d97706' },
  { key: 'dzuhur', label: 'Dzuhur', hasIqamah: true, headColor: '#1d4ed8', bodyColor: '#2563eb' },
  { key: 'ashar', label: 'Ashar', hasIqamah: true, headColor: '#0f766e', bodyColor: '#0d9488' },
  { key: 'maghrib', label: 'Maghrib', hasIqamah: true, headColor: '#9f1239', bodyColor: '#be123c' },
  { key: 'isya', label: 'Isya', hasIqamah: true, headColor: '#3730a3', bodyColor: '#4338ca' },
];

export function loadConfig(): MosqueConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_CONFIG);
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_CONFIG,
      ...parsed,
      customCities: Array.isArray(parsed.customCities) ? parsed.customCities : [],
      prayerOffsets: { ...DEFAULT_CONFIG.prayerOffsets, ...(parsed.prayerOffsets || {}) },
      iqamahMinutes: { ...DEFAULT_CONFIG.iqamahMinutes, ...(parsed.iqamahMinutes || {}) },
    };
  } catch {
    return structuredClone(DEFAULT_CONFIG);
  }
}

export function saveConfig(cfg: MosqueConfig): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
}

export function playChime(type: 'adzan' | 'iqamah' = 'adzan', enabled = true): void {
  if (!enabled) return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = type === 'iqamah' ? [880, 660, 880] : [523.25, 659.25, 783.99];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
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

export function compressImageFile(file: File, maxW = 1920, maxH = 1080, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('File bukan gambar yang valid'));
      img.onload = () => {
        let { width, height } = img;
        const ratio = Math.min(1, maxW / width, maxH / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas tidak tersedia'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
