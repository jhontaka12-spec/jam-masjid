import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { CITY_PRESETS } from '../lib/praytimes';
import {
  compressImageFile,
  DEFAULT_BG_SVG,
  DEFAULT_CONFIG,
  type MosqueConfig,
} from '../lib/mosqueConfig';

interface SettingsModalProps {
  open: boolean;
  config: MosqueConfig;
  onClose: () => void;
  onSave: (nextConfig: MosqueConfig) => void;
  onTestIqamah: () => void;
  onReset: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  config,
  onClose,
  onSave,
  onTestIqamah,
  onReset,
}) => {
  const [draft, setDraft] = useState<MosqueConfig>(() => structuredClone(config));
  const [selectedPreset, setSelectedPreset] = useState<string>('custom');
  const [bgUrlInput, setBgUrlInput] = useState<string>('');
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [importText, setImportText] = useState<string>('');
  const [showImportBox, setShowImportBox] = useState<boolean>(false);

  useEffect(() => {
    if (open) {
      setDraft(structuredClone(config));
      setSelectedPreset('custom');
      setBgUrlInput(config.bgImage && !config.bgImage.startsWith('data:') ? config.bgImage : '');
      setStatusMessage('');
      setShowImportBox(false);
    }
  }, [open, config]);

  if (!open) return null;

  const handlePresetChange = (val: string) => {
    setSelectedPreset(val);
    if (val.startsWith('preset-')) {
      const c = CITY_PRESETS[Number(val.replace('preset-', ''))];
      if (c) {
        setDraft((prev) => ({
          ...prev,
          cityLabel: c.name,
          lat: c.lat,
          lng: c.lng,
          tz: c.tz,
        }));
      }
    } else if (val.startsWith('user-')) {
      const c = draft.customCities[Number(val.replace('user-', ''))];
      if (c) {
        setDraft((prev) => ({
          ...prev,
          cityLabel: c.name,
          lat: c.lat,
          lng: c.lng,
          tz: c.tz,
        }));
      }
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file);
      setBgUrlInput('');
      setDraft((prev) => ({ ...prev, bgImage: dataUrl }));
      setStatusMessage('Gambar latar berhasil dimuat.');
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Gagal memuat gambar.');
    }
  };

  const handleUseGPS = () => {
    if (!navigator.geolocation) {
      setStatusMessage('Browser atau perangkat ini tidak mendukung GPS.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setDraft((prev) => ({
          ...prev,
          lat: Number(pos.coords.latitude.toFixed(4)),
          lng: Number(pos.coords.longitude.toFixed(4)),
          cityLabel: prev.cityLabel.trim() || 'Lokasi GPS Saya',
        }));
        setStatusMessage('Koordinat GPS berhasil didapatkan.');
      },
      () => setStatusMessage('Gagal mengambil lokasi GPS. Pastikan izin lokasi aktif.')
    );
  };

  const handleAddCity = () => {
    const name = draft.cityLabel.trim();
    if (!name || Number.isNaN(draft.lat) || Number.isNaN(draft.lng)) {
      setStatusMessage('Isi Nama Wilayah, Latitude, dan Longitude yang valid.');
      return;
    }
    const existingIdx = draft.customCities.findIndex(
      (c) => c.name.toLowerCase() === name.toLowerCase()
    );
    const entry = { name, lat: Number(draft.lat), lng: Number(draft.lng), tz: Number(draft.tz) };
    const nextCities = [...draft.customCities];
    if (existingIdx >= 0) {
      nextCities[existingIdx] = entry;
    } else {
      nextCities.push(entry);
    }
    const savedIdx = nextCities.findIndex((c) => c.name === name);
    setDraft((prev) => ({ ...prev, customCities: nextCities }));
    setSelectedPreset(`user-${savedIdx}`);
    setStatusMessage(`Wilayah "${name}" ditambahkan ke daftar.`);
  };

  const handleDeleteCity = () => {
    if (!selectedPreset.startsWith('user-')) return;
    const idx = Number(selectedPreset.replace('user-', ''));
    const nextCities = [...draft.customCities];
    const removed = nextCities.splice(idx, 1);
    setDraft((prev) => ({ ...prev, customCities: nextCities }));
    setSelectedPreset('custom');
    if (removed[0]) {
      setStatusMessage(`Wilayah "${removed[0].name}" dihapus.`);
    }
  };

  const handleStepOffset = (key: keyof MosqueConfig['prayerOffsets'], delta: number) => {
    setDraft((prev) => ({
      ...prev,
      prayerOffsets: {
        ...prev.prayerOffsets,
        [key]: Math.max(-30, Math.min(30, (prev.prayerOffsets[key] || 0) + delta)),
      },
    }));
  };

  const handleExport = async () => {
    const json = JSON.stringify(draft);
    try {
      await navigator.clipboard.writeText(json);
      setStatusMessage('Pengaturan JSON disalin ke clipboard.');
    } catch {
      setImportText(json);
      setShowImportBox(true);
      setStatusMessage('Salin JSON dari kotak teks di bawah.');
    }
  };

  const handleImportSubmit = () => {
    try {
      const parsed = JSON.parse(importText);
      const merged: MosqueConfig = {
        ...DEFAULT_CONFIG,
        ...parsed,
        customCities: Array.isArray(parsed.customCities) ? parsed.customCities : [],
        prayerOffsets: { ...DEFAULT_CONFIG.prayerOffsets, ...(parsed.prayerOffsets || {}) },
        iqamahMinutes: { ...DEFAULT_CONFIG.iqamahMinutes, ...(parsed.iqamahMinutes || {}) },
      };
      onSave(merged);
      onClose();
    } catch {
      setStatusMessage('Format JSON tidak valid.');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalBg = bgUrlInput.trim() || draft.bgImage || '';
    onSave({
      ...draft,
      mosqueName: draft.mosqueName.trim() || DEFAULT_CONFIG.mosqueName,
      ticker: draft.ticker.trim() || DEFAULT_CONFIG.ticker,
      bgImage: finalBg,
    });
    onClose();
  };

  const previewBg = bgUrlInput.trim() || draft.bgImage || DEFAULT_BG_SVG;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settingsHeading"
    >
      <div className="w-full max-w-4xl max-h-[92vh] bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-100">
        <div className="flex items-center justify-between px-5 py-4 bg-slate-800/90 border-b border-slate-700">
          <h2 id="settingsHeading" className="text-lg font-bold text-white">
            Pengaturan Jam Masjid
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Pengaturan"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-slate-700/80 hover:bg-slate-600 text-white transition-colors focus-visible:outline-2 focus-visible:outline-amber-400"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-6">
          {statusMessage && (
            <div className="px-4 py-2.5 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-200 text-sm">
              {statusMessage}
            </div>
          )}

          <section className="space-y-3">
            <h3 className="text-xs font-bold tracking-wider uppercase text-amber-400">
              Identitas Masjid
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex flex-col gap-1.5 text-sm text-slate-300">
                <span>Nama Masjid</span>
                <input
                  type="text"
                  required
                  value={draft.mosqueName}
                  onChange={(e) => setDraft({ ...draft, mosqueName: e.target.value })}
                  className="px-3 py-2.5 rounded-lg bg-slate-800 border border-slate-700 text-white focus:border-amber-400 focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-sm text-slate-300">
                <span>Alamat Masjid</span>
                <input
                  type="text"
                  value={draft.mosqueAddress}
                  onChange={(e) => setDraft({ ...draft, mosqueAddress: e.target.value })}
                  className="px-3 py-2.5 rounded-lg bg-slate-800 border border-slate-700 text-white focus:border-amber-400 focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-sm text-slate-300">
                <span>No. HP / Pengurus</span>
                <input
                  type="text"
                  placeholder="HP: 0812-3456-7890"
                  value={draft.mosquePhone}
                  onChange={(e) => setDraft({ ...draft, mosquePhone: e.target.value })}
                  className="px-3 py-2.5 rounded-lg bg-slate-800 border border-slate-700 text-white focus:border-amber-400 focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-sm text-slate-300">
                <span>Format Jam</span>
                <select
                  value={draft.timeFormat}
                  onChange={(e) =>
                    setDraft({ ...draft, timeFormat: e.target.value as '24' | '12' })
                  }
                  className="px-3 py-2.5 rounded-lg bg-slate-800 border border-slate-700 text-white focus:border-amber-400 focus:outline-none"
                >
                  <option value="24">24 Jam (13:45)</option>
                  <option value="12">12 Jam (01:45 PM)</option>
                </select>
              </label>
            </div>
          </section>

          <section className="space-y-3">
            <h3 className="text-xs font-bold tracking-wider uppercase text-amber-400">
              Latar Belakang (Wallpaper Masjid)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex flex-col gap-1.5 text-sm text-slate-300">
                <span>Pilih Gambar dari HP / TV / PC</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-200 text-xs file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:bg-slate-700 file:text-white"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-sm text-slate-300">
                <span>Atau Tempel URL Gambar</span>
                <input
                  type="text"
                  placeholder="https://contoh.com/masjid.jpg"
                  value={bgUrlInput}
                  onChange={(e) => setBgUrlInput(e.target.value)}
                  className="px-3 py-2.5 rounded-lg bg-slate-800 border border-slate-700 text-white focus:border-amber-400 focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-sm text-slate-300">
                <span>Kegelapan Lapisan ({draft.bgDim}%)</span>
                <input
                  type="range"
                  min={0}
                  max={85}
                  value={draft.bgDim}
                  onChange={(e) => setDraft({ ...draft, bgDim: Number(e.target.value) })}
                  className="accent-amber-400"
                />
              </label>
              <div className="flex items-end">
                <button
                  type="button"
                  onClick={() => {
                    setBgUrlInput('');
                    setDraft({ ...draft, bgImage: '' });
                  }}
                  className="min-h-[44px] px-4 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-sm font-semibold text-white whitespace-nowrap shrink-0"
                >
                  Pakai Latar Bawaan
                </button>
              </div>
            </div>
            <div
              className="h-24 rounded-xl border border-slate-700 bg-cover bg-center flex items-center justify-center text-xs font-semibold text-white shadow-inner"
              style={{
                backgroundImage: `linear-gradient(rgba(8,15,32,${draft.bgDim / 100}), rgba(8,15,32,${draft.bgDim / 100})), url("${previewBg.replace(/"/g, '\\"')}")`,
              }}
            >
              {bgUrlInput.trim() || draft.bgImage
                ? 'Pratinjau Latar Belakang Kustom'
                : 'Latar Bawaan (Masjid Senja)'}
            </div>
          </section>

          <section className="space-y-3">
            <h3 className="text-xs font-bold tracking-wider uppercase text-amber-400">
              Lokasi &amp; Jadwal Sholat
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex flex-col gap-1.5 text-sm text-slate-300">
                <span>Pilih Wilayah / Kota</span>
                <select
                  value={selectedPreset}
                  onChange={(e) => handlePresetChange(e.target.value)}
                  className="px-3 py-2.5 rounded-lg bg-slate-800 border border-slate-700 text-white focus:border-amber-400 focus:outline-none"
                >
                  <option value="custom">-- Pilih Wilayah / Isi Sendiri --</option>
                  {draft.customCities.length > 0 && (
                    <optgroup label="Wilayah Buatan Sendiri">
                      {draft.customCities.map((c, idx) => (
                        <option key={`u-${c.name}`} value={`user-${idx}`}>
                          {c.name}
                        </option>
                      ))}
                    </optgroup>
                  )}
                  <optgroup label="Kota Indonesia">
                    {CITY_PRESETS.map((c, idx) => (
                      <option key={`p-${c.name}`} value={`preset-${idx}`}>
                        {c.name}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </label>
              <label className="flex flex-col gap-1.5 text-sm text-slate-300">
                <span>Nama Wilayah (Isi / Tambah Sendiri)</span>
                <input
                  type="text"
                  value={draft.cityLabel}
                  onChange={(e) => setDraft({ ...draft, cityLabel: e.target.value })}
                  placeholder="Contoh: Kec. Mlati, Yogyakarta"
                  className="px-3 py-2.5 rounded-lg bg-slate-800 border border-slate-700 text-white focus:border-amber-400 focus:outline-none"
                />
              </label>
              <div className="sm:col-span-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleUseGPS}
                  className="min-h-[44px] px-4 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-sm font-semibold text-white whitespace-nowrap shrink-0"
                >
                  Ambil GPS
                </button>
                <button
                  type="button"
                  onClick={handleAddCity}
                  className="min-h-[44px] px-4 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-sm font-semibold text-white whitespace-nowrap shrink-0"
                >
                  + Simpan ke Daftar
                </button>
                {selectedPreset.startsWith('user-') && (
                  <button
                    type="button"
                    onClick={handleDeleteCity}
                    className="min-h-[44px] px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-sm font-semibold text-white whitespace-nowrap shrink-0"
                  >
                    Hapus Wilayah
                  </button>
                )}
              </div>
              <label className="flex flex-col gap-1.5 text-sm text-slate-300">
                <span>Latitude</span>
                <input
                  type="number"
                  step="0.0001"
                  required
                  value={draft.lat}
                  onChange={(e) => setDraft({ ...draft, lat: parseFloat(e.target.value) || 0 })}
                  className="px-3 py-2.5 rounded-lg bg-slate-800 border border-slate-700 text-white font-mono tabular-nums focus:border-amber-400 focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-sm text-slate-300">
                <span>Longitude</span>
                <input
                  type="number"
                  step="0.0001"
                  required
                  value={draft.lng}
                  onChange={(e) => setDraft({ ...draft, lng: parseFloat(e.target.value) || 0 })}
                  className="px-3 py-2.5 rounded-lg bg-slate-800 border border-slate-700 text-white font-mono tabular-nums focus:border-amber-400 focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-sm text-slate-300">
                <span>Zona Waktu (UTC+)</span>
                <select
                  value={String(draft.tz)}
                  onChange={(e) => setDraft({ ...draft, tz: Number(e.target.value) })}
                  className="px-3 py-2.5 rounded-lg bg-slate-800 border border-slate-700 text-white focus:border-amber-400 focus:outline-none"
                >
                  <option value="7">WIB (UTC+7)</option>
                  <option value="8">WITA (UTC+8)</option>
                  <option value="9">WIT (UTC+9)</option>
                </select>
              </label>
              <label className="flex flex-col gap-1.5 text-sm text-slate-300">
                <span>Koreksi Hijriah (Hari)</span>
                <input
                  type="number"
                  min={-2}
                  max={2}
                  value={draft.hijriOffset}
                  onChange={(e) =>
                    setDraft({ ...draft, hijriOffset: parseInt(e.target.value, 10) || 0 })
                  }
                  className="px-3 py-2.5 rounded-lg bg-slate-800 border border-slate-700 text-white font-mono tabular-nums focus:border-amber-400 focus:outline-none"
                />
              </label>
            </div>
          </section>

          <section className="space-y-3">
            <h3 className="text-xs font-bold tracking-wider uppercase text-amber-400">
              Koreksi Jadwal Sholat (- / + Menit)
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {(
                [
                  ['subuh', 'Shubuh'],
                  ['terbit', 'Syuruq'],
                  ['dzuhur', 'Dzuhur'],
                  ['ashar', 'Ashar'],
                  ['maghrib', 'Maghrib'],
                  ['isya', 'Isya'],
                ] as const
              ).map(([key, label]) => (
                <div
                  key={key}
                  className="p-3 rounded-xl bg-slate-800 border border-slate-700/80 space-y-2"
                >
                  <span className="text-xs font-semibold text-slate-300">{label}</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleStepOffset(key, -1)}
                      aria-label={`Kurangi ${label}`}
                      className="min-h-[40px] min-w-[40px] rounded-lg bg-slate-700 hover:bg-slate-600 font-bold text-white"
                    >
                      −
                    </button>
                    <input
                      type="number"
                      min={-30}
                      max={30}
                      value={draft.prayerOffsets[key]}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          prayerOffsets: {
                            ...draft.prayerOffsets,
                            [key]: parseInt(e.target.value, 10) || 0,
                          },
                        })
                      }
                      className="w-full text-center py-2 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() => handleStepOffset(key, 1)}
                      aria-label={`Tambah ${label}`}
                      className="min-h-[40px] min-w-[40px] rounded-lg bg-slate-700 hover:bg-slate-600 font-bold text-white"
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-3">
            <h3 className="text-xs font-bold tracking-wider uppercase text-amber-400">
              Durasi Iqamah (Menit) &amp; Audio
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {(
                [
                  ['subuh', 'Subuh'],
                  ['dzuhur', 'Dzuhur'],
                  ['ashar', 'Ashar'],
                  ['maghrib', 'Maghrib'],
                  ['isya', 'Isya'],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="flex flex-col gap-1.5 text-sm text-slate-300">
                  <span>{label}</span>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    value={draft.iqamahMinutes[key]}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        iqamahMinutes: {
                          ...draft.iqamahMinutes,
                          [key]: parseInt(e.target.value, 10) || 0,
                        },
                      })
                    }
                    className="px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white font-mono tabular-nums"
                  />
                </label>
              ))}
            </div>
            <label className="flex items-center gap-3 pt-1 text-sm text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.soundEnabled}
                onChange={(e) => setDraft({ ...draft, soundEnabled: e.target.checked })}
                className="w-5 h-5 accent-amber-400"
              />
              <span>Bunyikan nada pengingat saat masuk waktu sholat &amp; selesai Iqamah</span>
            </label>
          </section>

          <section className="space-y-3">
            <h3 className="text-xs font-bold tracking-wider uppercase text-amber-400">
              Teks Berjalan (Bawah) &amp; Info Kanan
            </h3>
            <label className="flex flex-col gap-1.5 text-sm text-slate-300">
              <span>Teks Berjalan (pisahkan antar pesan dengan tanda • )</span>
              <textarea
                rows={2}
                value={draft.ticker}
                onChange={(e) => setDraft({ ...draft, ticker: e.target.value })}
                className="px-3 py-2.5 rounded-lg bg-slate-800 border border-slate-700 text-white focus:border-amber-400 focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm text-slate-300">
              <span>Keterangan Kanan (kosongkan untuk hitung mundur hari besar Islam otomatis)</span>
              <input
                type="text"
                placeholder="Contoh: Kajian Ba'da Maghrib Bersama Ustadz..."
                value={draft.customEvent}
                onChange={(e) => setDraft({ ...draft, customEvent: e.target.value })}
                className="px-3 py-2.5 rounded-lg bg-slate-800 border border-slate-700 text-white focus:border-amber-400 focus:outline-none"
              />
            </label>
          </section>

          <section className="space-y-3">
            <h3 className="text-xs font-bold tracking-wider uppercase text-amber-400">
              Sinkronisasi TV &amp; HP (Ekspor / Impor)
            </h3>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleExport}
                className="min-h-[44px] px-4 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-sm font-semibold text-white whitespace-nowrap shrink-0"
              >
                Ekspor Pengaturan (Salin JSON)
              </button>
              <button
                type="button"
                onClick={() => setShowImportBox((v) => !v)}
                className="min-h-[44px] px-4 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-sm font-semibold text-white whitespace-nowrap shrink-0"
              >
                Impor Pengaturan
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onTestIqamah();
                }}
                className="min-h-[44px] px-4 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-sm font-semibold text-white whitespace-nowrap shrink-0"
              >
                Uji Layar Iqamah
              </button>
              <button
                type="button"
                onClick={() => {
                  onReset();
                  onClose();
                }}
                className="min-h-[44px] px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-sm font-semibold text-white whitespace-nowrap shrink-0"
              >
                Reset Default
              </button>
            </div>
            {showImportBox && (
              <div className="space-y-2 pt-2">
                <textarea
                  rows={3}
                  placeholder="Tempel teks JSON pengaturan di sini..."
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white font-mono text-xs"
                />
                <button
                  type="button"
                  onClick={handleImportSubmit}
                  className="min-h-[40px] px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm"
                >
                  Terapkan JSON Impor
                </button>
              </div>
            )}
          </section>

          <div className="flex justify-end gap-3 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-sm whitespace-nowrap shrink-0"
            >
              Batal
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-6 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm whitespace-nowrap shrink-0"
            >
              Simpan Pengaturan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
