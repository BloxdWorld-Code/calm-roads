import React, { useEffect, useState } from 'react';
import { X, Wrench, Plus, Trash2, Check } from 'lucide-react';
import {
  CarCustomization,
  GaragePreset,
  deleteGaragePreset,
  getAllGaragePresets,
  saveGaragePreset,
} from '../utils/db';
import { VehicleType } from '../utils/procedural';

interface GarageProps {
  isOpen: boolean;
  onClose: () => void;
  vehicleType: VehicleType;
  customization: CarCustomization;
  onChangeVehicle: (v: VehicleType) => void;
  onChangeCustomization: (next: CarCustomization) => void;
}

const RIM_COLORS = [
  { name: 'Silver Alloy', hex: '#cbd5e1' },
  { name: 'Championship Gold', hex: '#eab308' },
  { name: 'Stealth Matte', hex: '#1e293b' },
  { name: 'Bronze', hex: '#b45309' },
  { name: 'Pure White', hex: '#ffffff' },
];

const LIGHT_COLORS = [
  { name: 'Warm Halogen', hex: '#fef08a' },
  { name: 'Ice Xenon', hex: '#bae6fd' },
  { name: 'Golden Fog', hex: '#f59e0b' },
  { name: 'Cyber Pink', hex: '#f472b6' },
];

const UNDERGLOW_COLORS = [
  { name: 'Off', hex: 'none' },
  { name: 'Cyan', hex: '#22d3ee' },
  { name: 'Amber', hex: '#fbbf24' },
  { name: 'Emerald', hex: '#34d399' },
  { name: 'Violet', hex: '#a78bfa' },
];

export const Garage: React.FC<GarageProps> = ({
  isOpen,
  onClose,
  vehicleType,
  customization,
  onChangeVehicle,
  onChangeCustomization,
}) => {
  const [presets, setPresets] = useState<Array<GaragePreset>>([]);
  const [buildName, setBuildName] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  const loadPresets = async () => {
    const list = await getAllGaragePresets();
    setPresets(list);
  };

  useEffect(() => {
    if (isOpen) loadPresets();
  }, [isOpen]);

  if (!isOpen) return null;

  const update = (patch: Partial<CarCustomization>) => {
    onChangeCustomization({ ...customization, ...patch });
  };

  const handleSaveBuild = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!buildName.trim()) return;
    await saveGaragePreset({
      id: `build-${Date.now()}`,
      name: buildName.trim(),
      vehicle: vehicleType,
      paintColor: customization.paintColor,
      customization,
      createdAt: Date.now(),
    });
    setBuildName('');
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1600);
    await loadPresets();
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 backdrop-blur-md p-4 text-white">
      <div className="w-full max-w-2xl bg-slate-900/95 border border-white/15 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <Wrench size={18} className="text-amber-300" />
            <h2 className="text-lg font-light tracking-widest uppercase">Tuning Garage</h2>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-white/10 transition">
            <X size={18} />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          <div>
            <label className="block text-[11px] uppercase tracking-widest text-white/60 mb-2">
              Chassis Model
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['coupe', 'van', 'pickup'] as Array<VehicleType>).map((v) => (
                <button
                  key={v}
                  onClick={() => onChangeVehicle(v)}
                  className={`py-2.5 rounded-xl text-xs uppercase tracking-wider border transition ${
                    vehicleType === v
                      ? 'bg-white text-slate-950 font-medium border-white'
                      : 'bg-white/5 border-white/10 hover:bg-white/15'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white/5 p-4 rounded-2xl border border-white/10">
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-1.5">
                Primary Body Paint
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={customization.paintColor}
                  onChange={(e) => update({ paintColor: e.target.value })}
                  className="w-9 h-9 rounded-lg bg-transparent border-0 cursor-pointer"
                />
                <span className="text-xs font-mono text-white/80 uppercase">{customization.paintColor}</span>
              </div>
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-1.5">
                Roof &amp; Trim Accent
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={customization.accentColor}
                  onChange={(e) => update({ accentColor: e.target.value })}
                  className="w-9 h-9 rounded-lg bg-transparent border-0 cursor-pointer"
                />
                <span className="text-xs font-mono text-white/80 uppercase">{customization.accentColor}</span>
              </div>
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-1.5">
                Clear-Coat Finish
              </label>
              <div className="flex gap-1">
                {(['gloss', 'matte', 'chrome'] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => update({ finish: f })}
                    className={`flex-1 py-2 rounded-lg text-[11px] capitalize transition ${
                      customization.finish === f ? 'bg-amber-300 text-slate-950 font-medium' : 'bg-black/40 hover:bg-white/10'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white/5 p-4 rounded-2xl border border-white/10">
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-2">
                Alloy Rim Finish
              </label>
              <div className="flex gap-2">
                {RIM_COLORS.map((r) => (
                  <button
                    key={r.hex}
                    onClick={() => update({ rimColor: r.hex })}
                    className={`w-7 h-7 rounded-full border-2 transition ${
                      customization.rimColor === r.hex ? 'border-amber-300 scale-115' : 'border-white/30'
                    }`}
                    style={{ backgroundColor: r.hex }}
                    title={r.name}
                  />
                ))}
              </div>

              <div className="mt-3">
                <div className="flex justify-between text-[11px] text-white/70 mb-1">
                  <span>Tire Profile Size</span>
                  <span className="font-mono text-amber-300">{Math.round(customization.tireScale * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.9}
                  max={1.16}
                  step={0.02}
                  value={customization.tireScale}
                  onChange={(e) => update({ tireScale: parseFloat(e.target.value) })}
                  className="w-full accent-amber-300 cursor-pointer"
                />
              </div>
            </div>

            <div className="flex flex-col justify-between">
              <div>
                <div className="flex justify-between text-[11px] text-white/70 mb-1">
                  <span>Coilover Ride Height</span>
                  <span className="font-mono text-amber-300">
                    {customization.rideHeight > 0
                      ? `+${Math.round(customization.rideHeight * 100)}mm Lifted`
                      : customization.rideHeight < 0
                        ? `${Math.round(customization.rideHeight * 100)}mm Slammed`
                        : 'Stock'}
                  </span>
                </div>
                <input
                  type="range"
                  min={-0.07}
                  max={0.14}
                  step={0.01}
                  value={customization.rideHeight}
                  onChange={(e) => update({ rideHeight: parseFloat(e.target.value) })}
                  className="w-full accent-amber-300 cursor-pointer"
                />
              </div>

              <div className="mt-3">
                <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-1">
                  Rear Vanity License Plate
                </label>
                <input
                  type="text"
                  maxLength={8}
                  value={customization.plateText}
                  onChange={(e) => update({ plateText: e.target.value.toUpperCase() })}
                  placeholder="CALM 01"
                  className="w-full bg-black/45 border border-white/15 rounded-xl px-3 py-1.5 text-sm font-mono tracking-widest uppercase focus:outline-none focus:border-amber-300"
                />
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white/5 p-4 rounded-2xl border border-white/10">
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-2">
                Headlight Beam Tint
              </label>
              <div className="flex flex-wrap gap-1.5">
                {LIGHT_COLORS.map((l) => (
                  <button
                    key={l.hex}
                    onClick={() => update({ headlightColor: l.hex })}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] border transition ${
                      customization.headlightColor === l.hex
                        ? 'border-amber-300 bg-white/15'
                        : 'border-white/10 bg-black/30'
                    }`}
                  >
                    <span
                      className="inline-block w-2.5 h-2.5 rounded-full mr-1.5"
                      style={{ backgroundColor: l.hex }}
                    />
                    {l.name.split(' ')[0]}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-2">
                Chassis Underglow
              </label>
              <div className="flex flex-wrap gap-1.5">
                {UNDERGLOW_COLORS.map((u) => (
                  <button
                    key={u.hex}
                    onClick={() => update({ underglowColor: u.hex })}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] border transition ${
                      customization.underglowColor === u.hex
                        ? 'border-amber-300 bg-white/15'
                        : 'border-white/10 bg-black/30'
                    }`}
                  >
                    {u.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <form onSubmit={handleSaveBuild} className="flex gap-2">
            <input
              type="text"
              value={buildName}
              onChange={(e) => setBuildName(e.target.value)}
              placeholder="Name this custom build to save in Garage..."
              className="flex-1 bg-black/40 border border-white/15 rounded-xl px-3.5 py-2.5 text-sm placeholder:text-white/40 focus:outline-none focus:border-amber-300/60"
            />
            <button
              type="submit"
              className="flex items-center gap-1.5 bg-white text-slate-950 hover:bg-amber-100 px-4 py-2.5 rounded-xl text-xs font-medium uppercase tracking-wider transition"
            >
              {savedNotice ? <Check size={15} /> : <Plus size={15} />}
              <span>{savedNotice ? 'Saved!' : 'Save Build'}</span>
            </button>
          </form>

          {presets.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {presets.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between p-3 rounded-2xl bg-white/5 border border-white/10"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="w-5 h-5 rounded-full border border-white/30"
                      style={{ backgroundColor: p.customization?.paintColor || p.paintColor }}
                    />
                    <div>
                      <p className="text-xs font-medium">{p.name}</p>
                      <p className="text-[11px] text-white/50 capitalize">
                        {p.vehicle} • {p.customization?.plateText || 'CALM 01'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        onChangeVehicle(p.vehicle);
                        if (p.customization) {
                          onChangeCustomization(p.customization);
                        } else {
                          update({ paintColor: p.paintColor });
                        }
                      }}
                      className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white hover:text-slate-950 text-[11px] transition"
                    >
                      Equip
                    </button>
                    <button
                      onClick={async () => {
                        await deleteGaragePreset(p.id);
                        await loadPresets();
                      }}
                      className="p-1.5 rounded-lg hover:bg-rose-500/25 text-rose-300 transition"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
