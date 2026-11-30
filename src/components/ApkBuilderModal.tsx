import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  MonitorSmartphone,
  Package,
  Smartphone,
  Tv,
  X,
} from 'lucide-react';
import {
  generateAndroidProjectZip,
  type ApkBuildOptions,
  type ScreenOrientationOption,
} from '../lib/androidProjectBuilder';
import type { MosqueConfig } from '../lib/mosqueConfig';

interface ApkBuilderModalProps {
  open: boolean;
  config: MosqueConfig;
  pwaInstallable: boolean;
  pwaInstalled: boolean;
  isIOS: boolean;
  onPwaInstall: () => Promise<boolean>;
  onClose: () => void;
}

export const ApkBuilderModal: React.FC<ApkBuilderModalProps> = ({
  open,
  config,
  pwaInstallable,
  pwaInstalled,
  isIOS,
  onPwaInstall,
  onClose,
}) => {
  const [options, setOptions] = useState<ApkBuildOptions>({
    appName: config.mosqueName || 'Jam Digital Masjid',
    packageId: 'com.masjid.jamdigital',
    versionName: '1.0.0',
    versionCode: 1,
    orientation: 'sensor',
    keepScreenOn: true,
    includeAndroidTvBanner: true,
    bakeCurrentConfig: true,
  });
  const [isGenerating, setIsGenerating] = useState(false);
  const [downloadResult, setDownloadResult] = useState<{
    fileName: string;
    fileCount: number;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    if (open) {
      setOptions((prev) => ({
        ...prev,
        appName: config.mosqueName ? `Jam ${config.mosqueName}` : 'Jam Digital Masjid',
      }));
      setErrorMsg('');
    }
  }, [open, config.mosqueName]);

  if (!open) return null;

  const handleDownloadZip = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsGenerating(true);
    setErrorMsg('');
    try {
      const { blob, fileName, fileCount } = await generateAndroidProjectZip(options, config);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = fileName;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);
      setDownloadResult({ fileName, fileCount });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal membuat paket proyek Android APK.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const currentUrl = typeof window !== 'undefined' ? window.location.origin : '';
  const pwabuilderUrl = `https://www.pwabuilder.com/?url=${encodeURIComponent(currentUrl)}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="apkModalHeading"
    >
      <div className="w-full max-w-4xl max-h-[92vh] bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-100">
        <div className="flex items-center justify-between px-5 py-4 bg-slate-800/90 border-b border-slate-700">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-400/15 border border-amber-400/30 flex items-center justify-center text-amber-400">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h2 id="apkModalHeading" className="text-lg font-bold text-white">
                Buat File APK &amp; Install Android
              </h2>
              <p className="text-xs text-slate-400">
                Paket Android Studio, Cloud APK Builder &amp; Install Langsung untuk HP / Android TV
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Panel APK"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-slate-700/80 hover:bg-slate-600 text-white transition-colors focus-visible:outline-2 focus-visible:outline-amber-400"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-6">
          {/* Quick Install & PWABuilder Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-slate-800/80 border border-slate-700 flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  <Smartphone className="w-4 h-4 text-amber-400" />
                  <span>Opsi Cepat: Install Langsung (PWA)</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Pasang langsung ke layar utama HP Android atau Android TV melalui browser tanpa
                  perlu kompilasi APK manual. Tetap berjalan layar penuh dan offline.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {pwaInstalled ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                    <CheckCircle2 className="w-4 h-4" />
                    Aplikasi sudah terpasang di perangkat ini
                  </span>
                ) : pwaInstallable ? (
                  <button
                    type="button"
                    onClick={() => void onPwaInstall()}
                    className="min-h-[44px] px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                  >
                    <Download className="w-4 h-4" />
                    Install Aplikasi Sekarang
                  </button>
                ) : isIOS ? (
                  <button
                    type="button"
                    onClick={() => setShowIOSGuide((v) => !v)}
                    className="min-h-[44px] px-4 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-white font-semibold text-sm whitespace-nowrap shrink-0"
                  >
                    Panduan Install di iPhone / iPad
                  </button>
                ) : (
                  <span className="text-xs text-slate-400">
                    Buka di Chrome Android lalu pilih menu <strong>Tambahkan ke Layar Utama</strong> /{' '}
                    <strong>Install App</strong>.
                  </span>
                )}
              </div>
              {showIOSGuide && (
                <div className="p-3 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-300 space-y-1">
                  <p>1. Ketuk tombol <strong>Bagikan (Share)</strong> di Safari.</p>
                  <p>2. Pilih <strong>Tambahkan ke Layar Utama (Add to Home Screen)</strong>.</p>
                </div>
              )}
            </div>

            <div className="p-4 rounded-xl bg-slate-800/80 border border-slate-700 flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  <Tv className="w-4 h-4 text-amber-400" />
                  <span>Opsi 1-Klik Online: PWABuilder APK</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Server web tidak menyertakan Android SDK, sehingga konversi ke file{' '}
                  <code className="text-amber-300">.apk</code> dapat langsung dilakukan melalui
                  layanan resmi PWABuilder atau proyek Gradle di bawah ini.
                </p>
              </div>
              <div>
                <a
                  href={pwabuilderUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-4 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-white font-semibold text-sm inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <span>Buka di PWABuilder.com</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            </div>
          </div>

          {/* Full Android Studio + Gradle + GitHub Actions ZIP Generator */}
          <form
            onSubmit={handleDownloadZip}
            className="p-5 rounded-xl bg-slate-800/60 border border-slate-700 space-y-4"
          >
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <MonitorSmartphone className="w-5 h-5 text-amber-400" />
                <h3 className="text-base font-bold text-white">
                  Generator Paket Proyek Android APK (Offline WebView + Gradle + GitHub Actions)
                </h3>
              </div>
              <span className="text-xs text-slate-400 font-mono">minSdk 24 · targetSdk 34</span>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Unduh paket ZIP proyek Android lengkap (Java MainActivity, AndroidManifest,
              Gradle, Ikon Launcher PNG, TV Banner, file offline{' '}
              <code className="text-amber-300">assets/www/</code>, serta skrip{' '}
              <code className="text-amber-300">build-apk.yml</code> untuk kompilasi APK otomatis di
              GitHub Actions tanpa perlu menginstal Android Studio).
            </p>

            {errorMsg && (
              <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs">
                {errorMsg}
              </div>
            )}

            {downloadResult && (
              <div className="p-3 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  Berhasil mengunduh <strong>{downloadResult.fileName}</strong> (
                  {downloadResult.fileCount} file proyek Android siap build).
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex flex-col gap-1.5 text-sm text-slate-300">
                <span>Nama Aplikasi Android</span>
                <input
                  type="text"
                  required
                  value={options.appName}
                  onChange={(e) => setOptions({ ...options, appName: e.target.value })}
                  className="px-3 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-white focus:border-amber-400 focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1.5 text-sm text-slate-300">
                <span>Application ID (Package Name)</span>
                <input
                  type="text"
                  required
                  value={options.packageId}
                  onChange={(e) => setOptions({ ...options, packageId: e.target.value })}
                  placeholder="com.masjid.jamdigital"
                  className="px-3 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono text-sm focus:border-amber-400 focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1.5 text-sm text-slate-300">
                <span>Orientasi Layar</span>
                <select
                  value={options.orientation}
                  onChange={(e) =>
                    setOptions({
                      ...options,
                      orientation: e.target.value as ScreenOrientationOption,
                    })
                  }
                  className="px-3 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-white focus:border-amber-400 focus:outline-none"
                >
                  <option value="sensor">Otomatis (Cocok untuk HP &amp; TV)</option>
                  <option value="sensorLandscape">Landscape Terkunci (Khusus TV Masjid)</option>
                  <option value="portrait">Portrait Terkunci (Khusus HP)</option>
                </select>
              </label>

              <div className="grid grid-cols-2 gap-2">
                <label className="flex flex-col gap-1.5 text-sm text-slate-300">
                  <span>Versi</span>
                  <input
                    type="text"
                    value={options.versionName}
                    onChange={(e) => setOptions({ ...options, versionName: e.target.value })}
                    className="px-3 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono tabular-nums"
                  />
                </label>
                <label className="flex flex-col gap-1.5 text-sm text-slate-300">
                  <span>Version Code</span>
                  <input
                    type="number"
                    min={1}
                    value={options.versionCode}
                    onChange={(e) =>
                      setOptions({ ...options, versionCode: parseInt(e.target.value, 10) || 1 })
                    }
                    className="px-3 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono tabular-nums"
                  />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <label className="flex items-center gap-2.5 text-xs text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options.keepScreenOn}
                  onChange={(e) => setOptions({ ...options, keepScreenOn: e.target.checked })}
                  className="w-4 h-4 accent-amber-400"
                />
                <span>Layar selalu menyala (Keep Screen On)</span>
              </label>
              <label className="flex items-center gap-2.5 text-xs text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options.includeAndroidTvBanner}
                  onChange={(e) =>
                    setOptions({ ...options, includeAndroidTvBanner: e.target.checked })
                  }
                  className="w-4 h-4 accent-amber-400"
                />
                <span>Dukung Launcher Android TV</span>
              </label>
              <label className="flex items-center gap-2.5 text-xs text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options.bakeCurrentConfig}
                  onChange={(e) => setOptions({ ...options, bakeCurrentConfig: e.target.checked })}
                  className="w-4 h-4 accent-amber-400"
                />
                <span>Sertakan pengaturan masjid saat ini</span>
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="text-xs text-slate-400">
                Termasuk <code className="text-slate-200">.github/workflows/build-apk.yml</code>{' '}
                untuk build APK otomatis di cloud.
              </div>
              <button
                type="submit"
                disabled={isGenerating}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 font-bold text-sm inline-flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <Download className="w-4 h-4" />
                <span>{isGenerating ? 'Menyiapkan Proyek...' : 'Download Proyek APK (.zip)'}</span>
              </button>
            </div>
          </form>

          {/* Concise build steps */}
          <div className="p-4 rounded-xl bg-slate-800/40 border border-slate-800 space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-amber-400">
              Cara Mengubah ZIP Menjadi File .APK Siap Install
            </h4>
            <ol className="text-xs text-slate-300 space-y-1.5 list-decimal list-inside leading-relaxed">
              <li>
                <strong>Tanpa PC / Android Studio (Cloud Gratis):</strong> Ekstrak ZIP lalu upload
                ke repository GitHub baru, buka tab <strong>Actions → Build Android APK → Run
                workflow</strong>, lalu unduh file <code className="text-amber-300">app-debug.apk</code>.
              </li>
              <li>
                <strong>Menggunakan Android Studio di PC:</strong> Ekstrak ZIP → buka folder di{' '}
                <strong>Android Studio</strong> → pilih menu{' '}
                <strong>Build → Build Bundle(s) / APK(s) → Build APK(s)</strong>.
              </li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
};
