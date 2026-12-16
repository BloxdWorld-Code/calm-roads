class CalmSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;

  // Engine oscillators
  private subOsc: OscillatorNode | null = null;
  private purrOsc: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;

  // Tire & Wind noise
  private roadFilter: BiquadFilterNode | null = null;
  private roadGain: GainNode | null = null;

  // Rain ambience
  private rainFilter: BiquadFilterNode | null = null;
  private rainGain: GainNode | null = null;

  private isMuted = false;
   private masterVol = 0.45;
  private engineVol = 1.0;
  private rainVol = 1.0;

  private isInitialized = false;

  public init() {
    if (this.isInitialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      return;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.isMuted ? 0 : 0.45;
    this.masterGain.connect(this.ctx.destination);

    // 1. Warm Engine Hum
    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 110;
    this.engineFilter.Q.value = 2.2;

    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0.22;

    this.subOsc = this.ctx.createOscillator();
    this.subOsc.type = 'triangle';
    this.subOsc.frequency.value = 42;

    this.purrOsc = this.ctx.createOscillator();
    this.purrOsc.type = 'sawtooth';
    this.purrOsc.frequency.value = 84.5;

    this.subOsc.connect(this.engineFilter);
    this.purrOsc.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.masterGain);

    this.subOsc.start();
    this.purrOsc.start();

    // 2. Shared Pink/Brown Noise Buffer for Tires, Wind & Rain
    const bufferSize = this.ctx.sampleRate * 3;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.04 * white) / 1.04;
      lastOut = data[i];
      data[i] *= 2.8;
    }

    // Road / Tire + Wind Rush
    const roadSource = this.ctx.createBufferSource();
    roadSource.buffer = noiseBuffer;
    roadSource.loop = true;

    this.roadFilter = this.ctx.createBiquadFilter();
    this.roadFilter.type = 'bandpass';
    this.roadFilter.frequency.value = 240;
    this.roadFilter.Q.value = 0.7;

    this.roadGain = this.ctx.createGain();
    this.roadGain.gain.value = 0.0;

    roadSource.connect(this.roadFilter);
    this.roadFilter.connect(this.roadGain);
    this.roadGain.connect(this.masterGain);
    roadSource.start();

    // Rain Ambience
    const rainSource = this.ctx.createBufferSource();
    rainSource.buffer = noiseBuffer;
    rainSource.loop = true;

    this.rainFilter = this.ctx.createBiquadFilter();
    this.rainFilter.type = 'highpass';
    this.rainFilter.frequency.value = 1100;

    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0.0;

    rainSource.connect(this.rainFilter);
    this.rainFilter.connect(this.rainGain);
    this.rainGain.connect(this.masterGain);
    rainSource.start();

    this.isInitialized = true;
  }

  public update(speedKmh: number, isRaining: boolean) {
    if (
      !this.isInitialized ||
      !this.ctx ||
      !this.subOsc ||
      !this.purrOsc ||
      !this.engineFilter ||
      !this.engineGain ||
      !this.roadFilter ||
      !this.roadGain ||
      !this.rainGain
    ) {
      return;
    }

    const now = this.ctx.currentTime;
    const speedRatio = Math.min(speedKmh / 120, 1);

    // Simulated smooth 4-gear shift curve
    const gearMod = (speedRatio * 3.2) % 1;
    const baseFreq = 38 + speedRatio * 48 + gearMod * 16;

    this.subOsc.frequency.setTargetAtTime(baseFreq, now, 0.08);
    this.purrOsc.frequency.setTargetAtTime(baseFreq * 2.01, now, 0.08);
    this.engineFilter.frequency.setTargetAtTime(95 + speedRatio * 260 + gearMod * 70, now, 0.08);
    this.engineGain.gain.setTargetAtTime(0.18 + speedRatio * 0.16, now, 0.1);

    // Tire & wind noise scales smoothly with speed
    this.roadFilter.frequency.setTargetAtTime(180 + speedRatio * 520, now, 0.1);
    this.roadGain.gain.setTargetAtTime(speedRatio * 0.38, now, 0.12);

    // Soft rain patter when rain weather is active
    this.rainGain.gain.setTargetAtTime(isRaining ? 0.22 : 0.0, now, 0.35);
  }

  public playBlinkerTick(isTickOn: boolean) {
    if (!this.isInitialized || !this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isTickOn ? 920 : 680, now);

    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.04);
  }
  public playCollisionBump(intensity: number) {
    if (!this.isInitialized || !this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    const vol = Math.min(Math.max(intensity, 0.15), 0.7);

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.18);

    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.24);
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (!this.isInitialized) this.init();
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.45, this.ctx.currentTime, 0.05);
    }
  }
}

export const soundEngine = new CalmSoundEngine();
