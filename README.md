<div align="center"><img src="public/favicon.svg" width="150" height="150"></div>

# Calm Roads

**An endless procedural 3D zen driving experience built with React, Three.js, and Web Audio.**

Drive freely along an infinite winding highway through rolling alpine meadows, red rock canyons, snowy tundras, and glowing cityscapes. No timers, no checkpoints—just open roads, dynamic weather, and synthesized ambient soundscapes.

🌐 **Play Live:** [calmroads.localplayer.dev](https://calmroads.localplayer.dev)

---

## ✨ Features (v0.2.2)

- **Infinite Procedural World:** Deterministic Simplex Noise terrain and winding spline highways with seamless chunk streaming.
- **4 Distinct Biomes + Endless Journey Mode:**
  - **Alpine Forest:** Sunlit grass-blade meadows and pine forests.
  - **Red Canyon:** Wind-rippled sandstone dunes and desert cacti.
  - **Snowy Tundra:** Crisp snowdrifts and frost-covered peaks.
  - **Metro City:** Glowing night skyscraper windows, roadside streetlamps, and overhead traffic signal gantries.
- **3 Drivable Vehicles & Custom Paint:** Switch on the fly between the **Grand Coupe**, **Camper Van**, and **Classic Pickup**, with 6 metallic paint finishes.
- **Dynamic Time & Weather:** Cycle between **Morning**, **Sunset**, and **Night** alongside **Clear**, **Foggy**, and **Rain** weather—complete with wet asphalt reflections and hood-view windshield rain streaks.
- **Optional AI Road Traffic:** Toggle between **Off**, **Light**, and **Busy** traffic with elastic collision bounce-back physics.
- **100% Synthesized Web Audio:** Procedural multi-gear engine hum, speed-reactive tire/wind noise, rain patter, turn-signal relay clicks, and collision thuds—zero external audio files.
- **Flexible Controls & Zen Tools:** Play with **Keyboard (`WASD`/Arrows)** or **On-Screen Pedals & Rotary Steering Wheel**, toggle the live road-curve **Mini-Map**, or freeze time in **Zen Photo Mode (`P`)**.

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
| **`P`** | Toggle Zen Photo Mode (Free Orbit Camera) |
| **`R`** | Reset Vehicle onto Road |

---

## 🛠️ Tech Stack

- **Framework:** React 19 + TypeScript + Vite
- **3D Rendering:** Three.js + React Three Fiber (`@react-three/fiber`) + `@react-three/drei`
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

- **v0.2.x:** Stability & bug-fix polish
- **v1.0.0:** Installable Offline PWA support + Interactive Forest Ponds & Water Physics
