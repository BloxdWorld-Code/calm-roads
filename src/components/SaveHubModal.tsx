import React, { useEffect, useState } from 'react';
import {
  X,
  Globe,
  Car,
  Image as ImageIcon,
  Sliders,
  Trash2,
  Plus,
  Share2,
  Download,
  Check,
} from 'lucide-react';
import {
  AudioMix,
  GaragePreset,
  SavedPhoto,
  WorldSave,
  deleteGaragePreset,
  deletePhoto,
  deleteWorld,
  getAllGaragePresets,
  getAllPhotos,
  getAllWorlds,
  normalizeSlug,
  saveGaragePreset,
} from '../utils/db';
import { VehicleType } from '../utils/procedural';

interface SaveHubModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeWorld: WorldSave;
  onLoadWorld: (world: WorldSave) => void;
  onCreateOrSaveWorld: (slug: string, name: string) => Promise<void>;
  onApplyGaragePreset: (vehicle: VehicleType, paintColor: string) => void;
  onUpdateAudioMix: (mix: AudioMix) => void;
}

export const SaveHubModal: React.FC<SaveHubModalProps> = ({
  isOpen,
  onClose,
  activeWorld,
  onLoadWorld,
  onCreateOrSaveWorld,
  onApplyGaragePreset,
  onUpdateAudioMix,
}) => {
  const [tab, setTab] = useState<'worlds' | 'garage' | 'photos' | 'audio'>('worlds');
  const [worlds, setWorlds] = useState<Array<WorldSave>>([]);
  const [presets, setPresets] = useState<Array<GaragePreset>>([]);
  const [photos, setPhotos] = useState<Array<SavedPhoto>>([]);
  const [newWorldName, setNewWorldName] = useState('');
  const [newBuildName, setNewBuildName] = useState('');
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  const refreshAll = async () => {
    const [w, g, p] = await Promise.all([
      getAllWorlds(),
      getAllGaragePresets(),
      getAllPhotos(),
    ]);
    setWorlds(w);
    setPresets(g);
    setPhotos(p);
  };

  useEffect(() => {
    if (isOpen) refreshAll();
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCreateWorld = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWorldName.trim()) return;
    const slug = normalizeSlug(newWorldName);
    await onCreateOrSaveWorld(slug, newWorldName.trim());
    setNewWorldName('');
    await refreshAll();
  };

  const handleSaveBuild = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBuildName.trim()) return;
    await saveGaragePreset({
      id: `build-${Date.now()}`,
      name: newBuildName.trim(),
      vehicle: activeWorld.vehicle,
      paintColor: activeWorld.paintColor,
      createdAt: Date.now(),
    });
    setNewBuildName('');
    await refreshAll();
  };

  const handleCopyShareLink = (slug: string) => {
    const url = `${window.location.origin}/play/?game=${encodeURIComponent(slug)}`;
    navigator.clipboard?.writeText(url);
    setCopiedSlug(slug);
    setTimeout(() => setCopiedSlug(null), 1800);
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 backdrop-blur-md p-4 text-white">
      <div className="w-full max-w-2xl bg-slate-900/90 border border-white/15 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="text-lg font-light tracking-widest uppercase">Calm Roads Cloud</h2>
            <p className="text-xs text-white/60">
              Active World: <span className="text-amber-300 font-medium">{activeWorld.slug}</span> •{' '}
              {activeWorld.distance.toFixed(1)} km driven
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-white/10 transition"
            title="Close"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex gap-1.5 px-6 pt-3 border-b border-white/10 bg-black/20">
          {[
            { id: 'worlds', label: 'Worlds (@slug)', icon: Globe },
            { id: 'garage', label: 'Garage', icon: Car },
            { id: 'photos', label: 'Photos', icon: ImageIcon },
            { id: 'audio', label: 'Audio Mix', icon: Sliders },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id as typeof tab)}
              className={`flex items-center gap-2 px-4 py-2.5 text-xs tracking-wider uppercase rounded-t-xl border-b-2 transition ${
                tab === id
                  ? 'border-amber-300 text-white bg-white/10'
                  : 'border-transparent text-white/60 hover:text-white'
              }`}
            >
              <Icon size={14} />
              <span>{label}</span>
            </button>
          ))}
        </div>
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {tab === 'worlds' && (
            <>
              <form onSubmit={handleCreateWorld} className="flex gap-2">
                <input
                  type="text"
                  value={newWorldName}
                  onChange={(e) => setNewWorldName(e.target.value)}
                  placeholder="New world name (e.g. alpine-sunset)..."
                  className="flex-1 bg-black/40 border border-white/15 rounded-xl px-3.5 py-2.5 text-sm placeholder:text-white/40 focus:outline-none focus:border-amber-300/60"
                />
                <button
                  type="submit"
                  className="flex items-center gap-1.5 bg-white text-slate-950 hover:bg-amber-100 px-4 py-2.5 rounded-xl text-xs font-medium uppercase tracking-wider transition"
                >
                  <Plus size={15} />
                  <span>Save World</span>
                </button>
              </form>

              <div className="space-y-2">
                {worlds.map((w) => (
                  <div
                    key={w.slug}
                    className={`flex items-center justify-between p-3.5 rounded-2xl border transition ${
                      w.slug === activeWorld.slug
                        ? 'bg-amber-400/15 border-amber-300/40'
                        : 'bg-white/5 border-white/10 hover:bg-white/10'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-amber-200">{w.slug}</span>
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-white/10 capitalize">
                          {w.biome}
                        </span>
                        <span className="text-[11px] text-white/50">{w.distance.toFixed(1)} km</span>
                      </div>
                      <p className="text-xs text-white/60 mt-0.5 capitalize">
                        {w.vehicle} • {w.timeOfDay} • {w.weather} • Traffic: {w.traffic}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleCopyShareLink(w.slug)}
                        className="p-2 rounded-xl hover:bg-white/15 text-white/80 transition"
                        title="Copy Shareable URL"
                      >
                        {copiedSlug === w.slug ? <Check size={15} className="text-emerald-400" /> : <Share2 size={15} />}
                      </button>
                      {w.slug !== activeWorld.slug && (
                        <>
                          <button
                            onClick={() => {
                              onLoadWorld(w);
                              onClose();
                            }}
                            className="px-3 py-1.5 rounded-xl bg-white text-slate-950 text-xs font-medium hover:bg-amber-100 transition"
                          >
                            Load
                          </button>
                          <button
                            onClick={async () => {
                              await deleteWorld(w.slug);
                              await refreshAll();
                            }}
                            className="p-2 rounded-xl hover:bg-rose-500/25 text-rose-300 transition"
                            title="Delete World"
                          >
                            <Trash2 size={15} />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
          {tab === 'garage' && (
            <>
              <form onSubmit={handleSaveBuild} className="flex gap-2">
                <input
                  type="text"
                  value={newBuildName}
                  onChange={(e) => setNewBuildName(e.target.value)}
                  placeholder={`Save current ${activeWorld.vehicle} build as...`}
                  className="flex-1 bg-black/40 border border-white/15 rounded-xl px-3.5 py-2.5 text-sm placeholder:text-white/40 focus:outline-none focus:border-amber-300/60"
                />
                <button
                  type="submit"
                  className="flex items-center gap-1.5 bg-white text-slate-950 hover:bg-amber-100 px-4 py-2.5 rounded-xl text-xs font-medium uppercase tracking-wider transition"
                >
                  <Plus size={15} />
                  <span>Save Car</span>
                </button>
              </form>

              {presets.length === 0 ? (
                <p className="text-xs text-white/50 text-center py-8">
                  No saved garage builds yet. Pick a car &amp; paint color and save it above!
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {presets.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between p-3.5 rounded-2xl bg-white/5 border border-white/10"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className="w-6 h-6 rounded-full border border-white/30"
                          style={{ backgroundColor: p.paintColor }}
                        />
                        <div>
                          <p className="text-sm font-medium">{p.name}</p>
                          <p className="text-xs text-white/50 capitalize">{p.vehicle}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => {
                            onApplyGaragePreset(p.vehicle, p.paintColor);
                            onClose();
                          }}
                          className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white hover:text-slate-950 text-xs transition"
                        >
                          Equip
                        </button>
                        <button
                          onClick={async () => {
                            await deleteGaragePreset(p.id);
                            await refreshAll();
                          }}
                          className="p-2 rounded-xl hover:bg-rose-500/25 text-rose-300 transition"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {tab === 'photos' && (
            <>
              {photos.length === 0 ? (
                <p className="text-xs text-white/50 text-center py-8">
                  No snapshots saved yet. Enter Photo Mode (P) and click Snap Photo to save shots offline!
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {photos.map((photo) => (
                    <div
                      key={photo.id}
                      className="rounded-2xl overflow-hidden bg-black/40 border border-white/10 flex flex-col"
                    >
                      <img src={photo.dataUrl} alt={photo.worldSlug} className="w-full h-36 object-cover" />
                      <div className="flex items-center justify-between px-3 py-2 text-xs">
                        <span className="text-amber-200">{photo.worldSlug}</span>
                        <div className="flex items-center gap-1">
                          <a
                            href={photo.dataUrl}
                            download={`calm-roads-${photo.worldSlug.replace('@', '')}.png`}
                            className="p-1.5 rounded-lg hover:bg-white/15 transition"
                            title="Download PNG"
                          >
                            <Download size={14} />
                          </a>
                          <button
                            onClick={async () => {
                              await deletePhoto(photo.id);
                              await refreshAll();
                            }}
                            className="p-1.5 rounded-lg hover:bg-rose-500/25 text-rose-300 transition"
                            title="Delete Photo"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {tab === 'audio' && (
            <div className="space-y-4 py-2">
              {[
                { key: 'master' as const, label: 'Master Volume' },
                { key: 'engine' as const, label: 'Engine & Exhaust Hum' },
                { key: 'rain' as const, label: 'Rain & Weather Ambience' },
              ].map(({ key, label }) => (
                <div key={key} className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-white/80">{label}</span>
                    <span className="text-amber-300 font-mono">
                      {Math.round(activeWorld.audio[key] * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={activeWorld.audio[key]}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      onUpdateAudioMix({ ...activeWorld.audio, [key]: val });
                    }}
                    className="w-full accent-amber-300 cursor-pointer"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
