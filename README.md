<div align="center"><img src="public/favicon.svg" width="150" height="150"></div>

# Calm Roads

**An endless procedural 3D zen driving experience built with React, Three.js, IndexedDB, and Web Audio.**

Drive freely along an infinite winding highway through rolling alpine meadows, red rock canyons, snowy tundras, and glowing cityscapes. Customize your car in the Tuning Garage, save named `@worldname` road trips offline, and capture snapshots in Photo Mode.

🌐 **Play Live:** [calmroads.localplayer.dev](https://calmroads.localplayer.dev)

---

## ✨ Features (v0.2.3)

- **Infinite Procedural World:** Deterministic Simplex Noise terrain and winding spline highways with seamless chunk streaming and 4-wheel bilinear terrain suspension.
- **4 Distinct Biomes + Endless Journey Mode:**
  - **Alpine Forest:** Sunlit grass-blade meadows and pine forests.
  - **Red Canyon:** Wind-rippled sandstone dunes and desert cacti.
  - **Snowy Tundra:** Crisp snowdrifts and frost-covered peaks.
  - **Metro City:** Glowing night skyscraper windows, roadside streetlamps, and overhead traffic signal gantries.
- **Tuning Garage & Deep Car Customization:**
  - Switch between the **Grand Coupe**, **Camper Van**, and **Classic Pickup**.
  - Custom two-tone body & roof paint pickers with **Gloss**, **Matte**, and **Chrome** clear-coat finishes.
  - Custom **5-spoke alloy rim finishes**, adjustable **tire profile scale**, and **coilover ride height** (slammed to lifted off-road).
  - Stamped **rear vanity license plates** (`CALM 01`), **LED headlight beam tints**, and **chassis underglow**.
- **IndexedDB Cloud & Shareable `@worldname` URLs:**
  - Save and resume named worlds (`/play/?game=@your-world`) at the exact road coordinates where you parked.
  - Save unlimited custom Garage builds, browse/download offline **Zen Photo Mode** snapshots, and customize per-world audio mixes.
- **Dynamic Time & Weather:** Cycle between **Morning**, **Sunset**, and **Night** alongside **Clear**, **Foggy**, and **Rain** weather—complete with wet asphalt reflections and hood-view windshield rain streaks.
- **100% Synthesized Web Audio & Mobile Touch Support:** Native Web Audio engine/tire/rain synthesizer plus responsive on-screen pedals and rotary steering wheel.

---

## 🎮 Controls

| Key / Input | Action |
| :--- | :--- |
| **`W` / `Up Arrow`** | Accelerate |
| **`S` / `Down Arrow`** | Brake / Reverse |
| **`A` / `D` or `Left` / `Right`** | Steer |
| **`Space`** | Handbrake |
| **`L`** | Toggle Headlights |
| **`Q` / `E`** | Left / Right Turn Signal Blinkers |
| **`P`** | Toggle Zen Photo Mode (Snap Offline PNGs + Free Orbit Camera) |
| **`R`** | Reset Vehicle onto Road |

---

## 🛠️ Tech Stack

- **Framework:** React 19 + TypeScript + Vite
- **3D Rendering:** Three.js + React Three Fiber (`@react-three/fiber`) + `@react-three/drei`
- **Persistence:** Native Browser IndexedDB (`worlds`, `garage`, and `photos` stores)
- **Procedural Generation:** `simplex-noise` + HTML5 Canvas PBR textures
- **Audio:** Native Web Audio API synthesizer
- **Styling & Icons:** Tailwind CSS v4 + Lucide React

---

## 🚀 Running Locally

```bash
# Install dependencies
npm install

# Start the development server
npm run dev

# Build for production
npm run build
```

---

## 🗺️ Roadmap to v1.0

- **v0.2.x:** Stability, mobile polish & community feedback
- **v1.0.0:** Installable Offline PWA support + Interactive Forest Ponds & Water Physics
