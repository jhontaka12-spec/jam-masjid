export interface PrayerMinutes {
  subuh: number;
  terbit: number;
  dzuhur: number;
  ashar: number;
  maghrib: number;
  isya: number;
}

export interface CityPreset {
  name: string;
  lat: number;
  lng: number;
  tz: number;
}

export const CITY_PRESETS: CityPreset[] = [
  { name: 'Jakarta Pusat (WIB)', lat: -6.1751, lng: 106.865, tz: 7 },
  { name: 'Bandung (WIB)', lat: -6.9175, lng: 107.6191, tz: 7 },
  { name: 'Semarang (WIB)', lat: -6.9667, lng: 110.4167, tz: 7 },
  { name: 'Yogyakarta (WIB)', lat: -7.7956, lng: 110.3695, tz: 7 },
  { name: 'Surabaya (WIB)', lat: -7.2575, lng: 112.7521, tz: 7 },
  { name: 'Medan (WIB)', lat: 3.5952, lng: 98.6722, tz: 7 },
  { name: 'Banda Aceh (WIB)', lat: 5.5483, lng: 95.3238, tz: 7 },
  { name: 'Padang (WIB)', lat: -0.9471, lng: 100.4172, tz: 7 },
  { name: 'Pekanbaru (WIB)', lat: 0.5071, lng: 101.4478, tz: 7 },
  { name: 'Palembang (WIB)', lat: -2.9761, lng: 104.7754, tz: 7 },
  { name: 'Pontianak (WIB)', lat: -0.0263, lng: 109.3425, tz: 7 },
  { name: 'Banjarmasin (WITA)', lat: -3.3186, lng: 114.5944, tz: 8 },
  { name: 'Balikpapan (WITA)', lat: -1.2379, lng: 116.8529, tz: 8 },
  { name: 'Samarinda (WITA)', lat: -0.5022, lng: 117.1536, tz: 8 },
  { name: 'Denpasar (WITA)', lat: -8.6705, lng: 115.2126, tz: 8 },
  { name: 'Mataram (WITA)', lat: -8.5833, lng: 116.1167, tz: 8 },
  { name: 'Makassar (WITA)', lat: -5.1477, lng: 119.4327, tz: 8 },
  { name: 'Manado (WITA)', lat: 1.4748, lng: 124.8421, tz: 8 },
  { name: 'Ambon (WIT)', lat: -3.6954, lng: 128.1814, tz: 9 },
  { name: 'Jayapura (WIT)', lat: -2.5916, lng: 140.669, tz: 9 },
];

const D2R = Math.PI / 180;
const R2D = 180 / Math.PI;

function fixAngle(a: number): number {
  let res = a - 360 * Math.floor(a / 360);
  if (res < 0) res += 360;
  return res;
}

function julianDate(year: number, month: number, day: number): number {
  if (month <= 2) {
    year -= 1;
    month += 12;
  }
  const A = Math.floor(year / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (year + 4716)) + Math.floor(30.6001 * (month + 1)) + day + B - 1524.5;
}

function sunPosition(jd: number): { decl: number; eqTime: number } {
  const D = jd - 2451545.0;
  const g = fixAngle(357.529 + 0.98560028 * D);
  const q = fixAngle(280.459 + 0.98564736 * D);
  const L = fixAngle(q + 1.915 * Math.sin(g * D2R) + 0.02 * Math.sin(2 * g * D2R));
  const e = 23.439 - 0.00000036 * D;
  const ra = Math.atan2(Math.cos(e * D2R) * Math.sin(L * D2R), Math.cos(L * D2R)) * R2D / 15;
  const decl = Math.asin(Math.sin(e * D2R) * Math.sin(L * D2R)) * R2D;
  let eqTime = q / 15 - ra;
  if (eqTime > 12) eqTime -= 24;
  if (eqTime < -12) eqTime += 24;
  return { decl, eqTime };
}

function hourAngle(lat: number, decl: number, angle: number): number {
  const cosH =
    (Math.sin(angle * D2R) - Math.sin(lat * D2R) * Math.sin(decl * D2R)) /
    (Math.cos(lat * D2R) * Math.cos(decl * D2R));
  const clamped = Math.max(-1, Math.min(1, cosH));
  return (Math.acos(clamped) * R2D) / 15;
}

export function calculatePrayerTimes(date: Date, lat: number, lng: number, tz: number): PrayerMinutes {
  const jd = julianDate(date.getFullYear(), date.getMonth() + 1, date.getDate()) - lng / (15 * 24);
  const { decl, eqTime } = sunPosition(jd + 0.5);
  const midday = 12 + tz - lng / 15 - eqTime;

  const fajrHA = hourAngle(lat, decl, -20);
  const sunriseHA = hourAngle(lat, decl, -0.833);
  const asrAngle = Math.atan(1 / (1 + Math.tan(Math.abs(lat - decl) * D2R))) * R2D;
  const asrHA = hourAngle(lat, decl, asrAngle);
  const sunsetHA = hourAngle(lat, decl, -0.833);
  const ishaHA = hourAngle(lat, decl, -18);

  const toMin = (hours: number, ihtiyat: number) => {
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
    isya: toMin(midday + ishaHA, 2),
  };
}

export function formatMinutes(totalMinutes: number, use12 = false): string {
  let m = Math.round(totalMinutes) % 1440;
  if (m < 0) m += 1440;
  const h24 = Math.floor(m / 60);
  const min = m % 60;
  if (!use12) {
    return `${String(h24).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
  }
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 || 12;
  return `${String(h12).padStart(2, '0')}:${String(min).padStart(2, '0')} ${period}`;
}

const HIJRI_MONTHS = [
  'Muharram',
  'Safar',
  'Rabiul Awal',
  'Rabiul Akhir',
  'Jumadil Awal',
  'Jumadil Akhir',
  'Rajab',
  'Syaban',
  'Ramadhan',
  'Syawal',
  'Dzulqadah',
  'Dzulhijjah',
];

export function getHijriParts(date: Date, offsetDays = 0): { day: number; month: number; year: number } {
  const shifted = new Date(date.getTime() + offsetDays * 86400000);
  const jd = Math.floor(
    julianDate(shifted.getFullYear(), shifted.getMonth() + 1, shifted.getDate()) + 0.5
  );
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
  return { day, month, year };
}

export function getHijriDateString(date: Date, offsetDays = 0): string {
  const { day, month, year } = getHijriParts(date, offsetDays);
  const monthName = HIJRI_MONTHS[(month - 1 + 12) % 12] || 'Muharram';
  return `${day} ${monthName} ${year} H`;
}

export function getIslamicEventLabel(date: Date, offsetDays = 0, customEvent = ''): string {
  if (customEvent && customEvent.trim()) {
    return customEvent.trim();
  }
  const { day, month } = getHijriParts(date, offsetDays);
  const dayOfHijriYear = (month - 1) * 29.53 + day;
  const events = [
    { name: 'Tahun Baru Hijriah', dayOfYear: 1 },
    { name: 'Maulid Nabi', dayOfYear: 2 * 29.53 + 12 },
    { name: "Isra Mi'raj", dayOfYear: 6 * 29.53 + 27 },
    { name: 'Awal Ramadhan', dayOfYear: 8 * 29.53 + 1 },
    { name: 'Idul Fitri', dayOfYear: 9 * 29.53 + 1 },
    { name: 'Idul Adha', dayOfYear: 11 * 29.53 + 10 },
  ];
  let best: { name: string; diff: number } | null = null;
  for (const ev of events) {
    let diff = Math.round(ev.dayOfYear - dayOfHijriYear);
    if (diff < 0) diff += 354;
    if (!best || diff < best.diff) {
      best = { name: ev.name, diff };
    }
  }
  if (!best) return 'Ramadhan';
  if (best.diff === 0) return `Hari ini: ${best.name}`;
  return `${best.name} ${best.diff} hari lagi`;
}
