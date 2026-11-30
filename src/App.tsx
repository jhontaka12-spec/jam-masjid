/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download, Maximize2, Minimize2, Package, Settings } from 'lucide-react';
import { ApkBuilderModal } from './components/ApkBuilderModal';
import { SettingsModal } from './components/SettingsModal';
import { usePWAInstall } from './hooks/usePWAInstall';
import {
  DEFAULT_BG_SVG,
  DEFAULT_CONFIG,
  loadConfig,
  playChime,
  PRAYER_ORDER,
  saveConfig,
  type MosqueConfig,
} from './lib/mosqueConfig';
import {
  calculatePrayerTimes,
  formatMinutes,
  getHijriDateString,
  getIslamicEventLabel,
  type PrayerMinutes,
} from './lib/praytimes';

interface IqamahState {
  active: boolean;
  prayerLabel: string;
  endTimeMs: number;
}

function getTzLabel(tz: number): string {
  if (Number(tz) === 8) return 'WITA';
  if (Number(tz) === 9) return 'WIT';
  return 'WIB';
}

export default function App() {
  const [config, setConfig] = useState<MosqueConfig>(() => loadConfig());
  const [now, setNow] = useState<Date>(() => new Date());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [apkModalOpen, setApkModalOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [iqamahState, setIqamahState] = useState<IqamahState>({
    active: false,
    prayerLabel: '',
    endTimeMs: 0,
  });

  const triggeredPrayerRef = useRef<string>('');
  const iqamahChimePlayedRef = useRef<boolean>(false);

  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const startIqamah = useCallback(
    (prayerLabel: string, minutes: number) => {
      if (!minutes || minutes <= 0) return;
      iqamahChimePlayedRef.current = false;
      setIqamahState({
        active: true,
        prayerLabel,
        endTimeMs: Date.now() + minutes * 60 * 1000,
      });
      playChime('adzan', config.soundEnabled);
    },
    [config.soundEnabled]
  );

  const dismissIqamah = useCallback(() => {
    setIqamahState({ active: false, prayerLabel: '', endTimeMs: 0 });
  }, []);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // Ignore fullscreen denial
    }
  }, []);

  // Clock tick
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Online/offline & fullscreen listeners
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      document.removeEventListener('fullscreenchange', onFsChange);
    };
  }, []);

  // Wake Lock
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    const acquire = async () => {
      if ('wakeLock' in navigator && document.visibilityState === 'visible') {
        try {
          lock = await navigator.wakeLock.request('screen');
        } catch {
          // Ignore wakeLock restriction
        }
      }
    };
    void acquire();
    document.addEventListener('visibilitychange', acquire);
    return () => {
      document.removeEventListener('visibilitychange', acquire);
      if (lock) void lock.release().catch(() => {});
    };
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const anyModalOpen = settingsOpen || apkModalOpen;
      if (e.key === 'Escape' || e.key === 'Backspace') {
        if (iqamahState.active) {
          dismissIqamah();
        } else if (e.key === 'Escape' && anyModalOpen) {
          setSettingsOpen(false);
          setApkModalOpen(false);
        }
      } else if (!anyModalOpen && (e.key === 's' || e.key === 'S')) {
        setSettingsOpen(true);
      } else if (!anyModalOpen && (e.key === 'f' || e.key === 'F')) {
        void toggleFullscreen();
      } else if (!anyModalOpen && (e.key === 'a' || e.key === 'A')) {
        setApkModalOpen(true);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [settingsOpen, apkModalOpen, iqamahState.active, dismissIqamah, toggleFullscreen]);

  const dateKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;

  const adjustedTimes: PrayerMinutes = useMemo(() => {
    const raw = calculatePrayerTimes(
      now,
      Number(config.lat),
      Number(config.lng),
      Number(config.tz)
    );
    const offs = config.prayerOffsets;
    return {
      subuh: raw.subuh + (Number(offs.subuh) || 0),
      terbit: raw.terbit + (Number(offs.terbit) || 0),
      dzuhur: raw.dzuhur + (Number(offs.dzuhur) || 0),
      ashar: raw.ashar + (Number(offs.ashar) || 0),
      maghrib: raw.maghrib + (Number(offs.maghrib) || 0),
      isya: raw.isya + (Number(offs.isya) || 0),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateKey, config.lat, config.lng, config.tz, config.prayerOffsets]);

  const h24 = now.getHours();
  const min = now.getMinutes();
  const sec = now.getSeconds();
  const nowSec = h24 * 3600 + min * 60 + sec;

  let nextPrayer = { key: 'subuh' as keyof PrayerMinutes, label: 'Shubuh', diffSec: 0 };
  let foundNext = false;
  for (const item of PRAYER_ORDER) {
    const targetSec = adjustedTimes[item.key] * 60;
    if (targetSec > nowSec) {
      nextPrayer = { key: item.key, label: item.label, diffSec: targetSec - nowSec };
      foundNext = true;
      break;
    }
  }
  if (!foundNext) {
    nextPrayer = {
      key: 'subuh',
      label: 'Shubuh',
      diffSec: (adjustedTimes.subuh + 1440) * 60 - nowSec,
    };
  }

  const dh = Math.floor(nextPrayer.diffSec / 3600);
  const dm = Math.floor((nextPrayer.diffSec % 3600) / 60);
  const ds = nextPrayer.diffSec % 60;
  const countdownText = `${String(dh).padStart(2, '0')}:${String(dm).padStart(2, '0')}:${String(ds).padStart(2, '0')}`;

  // Trigger Iqamah when exact prayer minute hits
  useEffect(() => {
    const currentMin = h24 * 60 + min;
    for (const item of PRAYER_ORDER) {
      if (item.hasIqamah && adjustedTimes[item.key] === currentMin && sec === 0) {
        const triggerId = `${dateKey}-${item.key}`;
        if (triggeredPrayerRef.current !== triggerId) {
          triggeredPrayerRef.current = triggerId;
          const iqKey = item.key as keyof MosqueConfig['iqamahMinutes'];
          startIqamah(item.label, Number(config.iqamahMinutes[iqKey] || 10));
        }
      }
    }
  }, [h24, min, sec, dateKey, adjustedTimes, config.iqamahMinutes, startIqamah]);

  // Iqamah finish chime + auto-dismiss
  const iqamahRemainingSec = iqamahState.active
    ? Math.max(0, Math.ceil((iqamahState.endTimeMs - now.getTime()) / 1000))
    : 0;

  useEffect(() => {
    if (iqamahState.active && iqamahRemainingSec === 0) {
      if (!iqamahChimePlayedRef.current) {
        iqamahChimePlayedRef.current = true;
        playChime('iqamah', config.soundEnabled);
      }
      const timeout = window.setTimeout(() => {
        dismissIqamah();
      }, 12000);
      return () => window.clearTimeout(timeout);
    }
  }, [iqamahState.active, iqamahRemainingSec, config.soundEnabled, dismissIqamah]);

  const dayName = useMemo(
    () => new Intl.DateTimeFormat('id-ID', { weekday: 'long' }).format(now),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dateKey]
  );
  const gregorianDate = useMemo(
    () =>
      new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(now),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dateKey]
  );
  const hijriDate = useMemo(
    () => getHijriDateString(now, Number(config.hijriOffset) || 0),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dateKey, config.hijriOffset]
  );
  const eventLabel = useMemo(
    () => getIslamicEventLabel(now, Number(config.hijriOffset) || 0, config.customEvent),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dateKey, config.hijriOffset, config.customEvent]
  );

  const clockHM =
    config.timeFormat === '12'
      ? `${String(h24 % 12 || 12).padStart(2, '0')}:${String(min).padStart(2, '0')}`
      : `${String(h24).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
  const clockSubLabel =
    config.timeFormat === '12' ? (h24 >= 12 ? 'PM' : 'AM') : getTzLabel(config.tz);
  const clockSec = String(sec).padStart(2, '0');

  const effectiveBg = config.bgImage?.trim() || DEFAULT_BG_SVG;

  const handleSaveConfig = (nextConfig: MosqueConfig) => {
    setConfig(nextConfig);
    saveConfig(nextConfig);
  };

  const handleResetConfig = () => {
    const fresh = structuredClone(DEFAULT_CONFIG);
    setConfig(fresh);
    saveConfig(fresh);
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-slate-950 text-white select-none flex flex-col">
      {/* Background Layer */}
      <div
        className="fixed inset-0 bg-cover bg-center z-0"
        style={{ backgroundImage: `url("${effectiveBg.replace(/"/g, '\\"')}")` }}
        aria-hidden="true"
      />
      <div
        className="fixed inset-0 z-0"
        style={{ backgroundColor: `rgba(8, 15, 32, ${(config.bgDim ?? 15) / 100})` }}
        aria-hidden="true"
      />

      {/* Offline Status Banner */}
      {!isOnline && (
        <div className="fixed bottom-16 left-4 z-30 px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 text-xs font-bold shadow-lg">
          Mode Offline — Jadwal sholat dihitung lokal secara otomatis
        </div>
      )}

      {/* App Shell */}
      <div className="relative z-10 flex flex-col w-full h-full">
        {/* Top Header */}
        <header className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 py-3 sm:px-6 sm:py-3.5 bg-slate-950/75 backdrop-blur-md border-b border-white/15">
          {/* Left: Date Cluster */}
          <div className="flex flex-col items-center lg:items-start text-center lg:text-left">
            <div className="text-lg sm:text-2xl font-extrabold text-amber-300 leading-tight capitalize">
              {dayName}
            </div>
            <div className="text-xs sm:text-base font-semibold text-white">{gregorianDate}</div>
            <div className="text-xs sm:text-sm text-slate-300">{hijriDate}</div>
          </div>

          {/* Center: Mosque Identity */}
          <div className="flex items-center justify-center gap-3.5">
            <div className="shrink-0 drop-shadow-md" aria-hidden="true">
              <svg viewBox="0 0 64 72" className="w-10 h-11 sm:w-12 sm:h-14">
                <path
                  d="M8 66 L8 28 Q32 4 56 28 L56 66 Z"
                  fill="#f7d348"
                  stroke="#182b49"
                  strokeWidth="3"
                />
                <circle cx="32" cy="27" r="7" fill="#182b49" />
                <path
                  d="M21 56 L21 43 Q21 36 32 36 Q43 36 43 43 L43 56 Z"
                  fill="#182b49"
                />
                <path
                  d="M45 34 L51 30 M45 39 L52 39"
                  stroke="#182b49"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <div className="text-left min-w-0">
              <h1 className="text-lg sm:text-2xl lg:text-3xl font-extrabold leading-tight text-white truncate">
                {config.mosqueName}
              </h1>
              {config.mosqueAddress && (
                <p className="text-xs sm:text-sm text-slate-200 truncate">{config.mosqueAddress}</p>
              )}
              {config.mosquePhone && (
                <p className="text-xs sm:text-sm font-semibold text-amber-300 truncate">
                  {config.mosquePhone}
                </p>
              )}
            </div>
          </div>

          {/* Right: Digital Clock + Actions */}
          <div className="flex items-center justify-center lg:justify-end gap-3 flex-wrap">
            <div className="flex items-baseline gap-2 font-mono tabular-nums">
              <span className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white drop-shadow">
                {clockHM}
              </span>
              <span className="flex flex-col items-start leading-tight">
                <span className="text-[11px] sm:text-xs font-bold text-amber-300">
                  {clockSubLabel}
                </span>
                <span className="text-base sm:text-xl font-bold text-slate-200">{clockSec}</span>
              </span>
            </div>

            <div className="flex items-center gap-2">
              {isInstallable && !isInstalled && (
                <button
                  type="button"
                  onClick={() => void install()}
                  className="min-h-[44px] px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-white"
                >
                  <Download className="w-4 h-4" />
                  <span>Install</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setApkModalOpen(true)}
                title="Buat APK Android / Install (A)"
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-white"
              >
                <Package className="w-4 h-4" />
                <span>Buat APK</span>
              </button>

              <button
                type="button"
                onClick={() => void toggleFullscreen()}
                title="Layar Penuh (F)"
                aria-label="Layar Penuh"
                className="min-h-[44px] min-w-[44px] rounded-xl bg-slate-900/75 hover:bg-slate-800 border border-white/25 text-white flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-amber-400"
              >
                {isFullscreen ? (
                  <Minimize2 className="w-4 h-4" />
                ) : (
                  <Maximize2 className="w-4 h-4" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                title="Pengaturan (S)"
                aria-label="Pengaturan"
                className="min-h-[44px] min-w-[44px] rounded-xl bg-slate-900/75 hover:bg-slate-800 border border-white/25 text-white flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-amber-400"
              >
                <Settings className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>

        {/* Center Wallpaper Stage & Next Prayer / Event Bar */}
        <main className="flex-1 flex flex-col justify-end px-4 sm:px-6 pb-4">
          <div className="w-full flex flex-wrap items-center justify-between gap-3">
            <div className="px-4 py-2.5 rounded-xl bg-slate-950/75 backdrop-blur-md border border-white/20 shadow-lg flex items-center gap-2 text-sm sm:text-lg font-medium">
              <span className="text-slate-200">{nextPrayer.label}</span>
              <span className="text-slate-400" aria-hidden="true">
                -
              </span>
              <strong className="font-mono tabular-nums text-amber-300 font-bold">
                {countdownText}
              </strong>
            </div>

            <div className="px-4 py-2.5 rounded-xl bg-slate-950/75 backdrop-blur-md border border-white/20 shadow-lg text-sm sm:text-lg font-medium text-slate-100">
              {eventLabel}
            </div>
          </div>
        </main>

        {/* Bottom 6-Column Prayer Grid */}
        <section aria-label="Jadwal Waktu Sholat" className="px-3 sm:px-5 pb-3">
          <div className="grid grid-cols-3 md:grid-cols-6 gap-2.5">
            {PRAYER_ORDER.map((item) => {
              const isNext = item.key === nextPrayer.key;
              const timeStr = formatMinutes(
                adjustedTimes[item.key],
                config.timeFormat === '12'
              ).replace(/ (AM|PM)/, '');
              return (
                <div
                  key={item.key}
                  className={`rounded-xl overflow-hidden text-center shadow-lg border-2 transition-transform duration-200 ${
                    isNext
                      ? '-translate-y-1 border-amber-300 shadow-amber-400/25'
                      : 'border-white/15'
                  }`}
                >
                  <div
                    className="py-1.5 px-2 text-xs sm:text-sm lg:text-base font-bold uppercase tracking-wider text-white"
                    style={{ backgroundColor: item.headColor }}
                  >
                    {item.label}
                  </div>
                  <div
                    className="py-2.5 sm:py-3.5 px-2 text-xl sm:text-2xl lg:text-4xl font-extrabold font-mono tabular-nums text-white"
                    style={{ backgroundColor: item.bodyColor }}
                  >
                    {timeStr}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Bottom Running Ticker */}
        <footer
          aria-label="Teks Berjalan"
          className="bg-slate-950/95 border-t border-white/15 py-2.5 overflow-hidden"
        >
          <div className="w-full overflow-hidden">
            <div className="ticker-animate text-sm sm:text-lg font-semibold text-slate-100">
              {config.ticker}
            </div>
          </div>
        </footer>
      </div>

      {/* Adzan / Iqamah Fullscreen Overlay */}
      {iqamahState.active && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/92 backdrop-blur-md flex items-center justify-center p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="overlayTitle"
        >
          <div className="max-w-xl w-full text-center px-6 py-10 rounded-3xl bg-gradient-to-br from-blue-950 to-slate-950 border-2 border-amber-300 shadow-2xl">
            <div className="text-xs sm:text-sm font-bold tracking-widest uppercase text-amber-300">
              {iqamahRemainingSec === 0 ? 'IQAMAH' : 'WAKTU SHOLAT TELAH TIBA'}
            </div>
            <h2 id="overlayTitle" className="mt-3 text-4xl sm:text-6xl font-extrabold text-white">
              {iqamahState.prayerLabel.toUpperCase()}
            </h2>
            <div className="my-4 text-6xl sm:text-8xl font-extrabold font-mono tabular-nums text-amber-300">
              {String(Math.floor(iqamahRemainingSec / 60)).padStart(2, '0')}:
              {String(iqamahRemainingSec % 60).padStart(2, '0')}
            </div>
            <p className="mb-7 text-sm sm:text-base text-slate-300">
              {iqamahRemainingSec === 0
                ? 'Luruskan & Rapatkan Shaf • Sholat akan segera dimulai'
                : 'Menuju Iqamah • Luruskan dan rapatkan shaf'}
            </p>
            <button
              type="button"
              onClick={dismissIqamah}
              className="min-h-[44px] px-6 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm border border-slate-600"
            >
              Tutup Tampilan (Esc)
            </button>
          </div>
        </div>
      )}

      {/* Modals */}
      <SettingsModal
        open={settingsOpen}
        config={config}
        onClose={() => setSettingsOpen(false)}
        onSave={handleSaveConfig}
        onTestIqamah={() => startIqamah('Dzuhur (Uji Coba)', 1)}
        onReset={handleResetConfig}
      />

      <ApkBuilderModal
        open={apkModalOpen}
        config={config}
        pwaInstallable={isInstallable}
        pwaInstalled={isInstalled}
        isIOS={isIOS}
        onPwaInstall={install}
        onClose={() => setApkModalOpen(false)}
      />
    </div>
  );
}
