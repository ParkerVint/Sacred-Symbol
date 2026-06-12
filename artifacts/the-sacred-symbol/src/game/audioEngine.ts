// Atmospheric audio engine for The Sacred Symbol
// Web Audio API — no external dependencies

let _ctx: AudioContext | null = null;
let _masterGain: GainNode | null = null;
let _ambientGain: GainNode | null = null;
let _ambientRunning = false;

function getCtx(): AudioContext {
  if (!_ctx) {
    _ctx = new AudioContext();
    _masterGain = _ctx.createGain();
    _masterGain.gain.setValueAtTime(0.9, _ctx.currentTime);
    _masterGain.connect(_ctx.destination);
  }
  return _ctx;
}

function getMaster(): GainNode {
  getCtx();
  return _masterGain!;
}

/** Call on first user gesture to unlock AudioContext */
export function initAudio(): void {
  try {
    const ac = getCtx();
    if (ac.state === 'suspended') ac.resume().catch(() => {});
  } catch { /* ignore in unsupported browsers */ }
}

/** Start the atmospheric drone. Safe to call multiple times — won't restart. */
export function startAmbient(): void {
  let ac: AudioContext;
  try { ac = getCtx(); } catch { return; }
  if (_ambientRunning) return;
  _ambientRunning = true;

  _ambientGain = ac.createGain();
  _ambientGain.gain.setValueAtTime(0, ac.currentTime);
  _ambientGain.gain.linearRampToValueAtTime(0.09, ac.currentTime + 5);
  _ambientGain.connect(getMaster());

  // Sub-bass drone: A1 + slight detunes for beating effect
  const drones: [number, number, number][] = [
    [55.00, 0.50, 0.04],
    [55.35, 0.25, 0.07],
    [82.41, 0.30, 0.05],  // E2 — fifth
    [110.00, 0.18, 0.03], // A2 — octave
  ];

  drones.forEach(([freq, vol, lfoRate], i) => {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    g.gain.setValueAtTime(vol, ac.currentTime);
    osc.connect(g);
    g.connect(_ambientGain!);

    // Slow frequency drift — makes the drone feel alive
    const lfo = ac.createOscillator();
    const lfoG = ac.createGain();
    lfo.frequency.setValueAtTime(lfoRate + i * 0.008, ac.currentTime);
    lfoG.gain.setValueAtTime(0.25, ac.currentTime);
    lfo.connect(lfoG);
    lfoG.connect(osc.frequency);
    lfo.start();
    osc.start();
  });

  // High shimmer: sawtooth through lowpass — gives a subtle timbral texture
  const shimmer = ac.createOscillator();
  const shimFilter = ac.createBiquadFilter();
  const shimGain = ac.createGain();
  shimmer.type = 'sawtooth';
  shimmer.frequency.setValueAtTime(330, ac.currentTime);
  shimFilter.type = 'lowpass';
  shimFilter.frequency.setValueAtTime(550, ac.currentTime);
  shimFilter.Q.setValueAtTime(2, ac.currentTime);
  shimGain.gain.setValueAtTime(0.018, ac.currentTime);
  shimmer.connect(shimFilter);
  shimFilter.connect(shimGain);
  shimGain.connect(_ambientGain!);

  // Breathing amplitude on shimmer
  const breathLFO = ac.createOscillator();
  const breathG = ac.createGain();
  breathLFO.frequency.setValueAtTime(0.09, ac.currentTime);
  breathG.gain.setValueAtTime(0.01, ac.currentTime);
  breathLFO.connect(breathG);
  breathG.connect(shimGain.gain);
  breathLFO.start();
  shimmer.start();

  // Very sparse high ping — occasional presence tone (every ~30s)
  const schedulePing = () => {
    if (!_ambientRunning) return;
    const delay = 18 + Math.random() * 24;
    setTimeout(() => {
      if (!_ambientRunning || !_ambientGain) return;
      try {
        const ac2 = getCtx();
        const pingOsc = ac2.createOscillator();
        const pingGain = ac2.createGain();
        const freq = [880, 1108, 1318][Math.floor(Math.random() * 3)];
        pingOsc.type = 'sine';
        pingOsc.frequency.setValueAtTime(freq, ac2.currentTime);
        pingGain.gain.setValueAtTime(0, ac2.currentTime);
        pingGain.gain.linearRampToValueAtTime(0.04, ac2.currentTime + 0.05);
        pingGain.gain.exponentialRampToValueAtTime(0.001, ac2.currentTime + 3.5);
        pingOsc.connect(pingGain);
        pingGain.connect(_ambientGain!);
        pingOsc.start(ac2.currentTime);
        pingOsc.stop(ac2.currentTime + 3.6);
      } catch { /* ignore */ }
      schedulePing();
    }, delay * 1000);
  };
  schedulePing();
}

/** Fade out and stop the ambient drone */
export function stopAmbient(): void {
  if (!_ambientGain || !_ctx) return;
  _ambientGain.gain.linearRampToValueAtTime(0, _ctx.currentTime + 1.5);
  _ambientRunning = false;
  setTimeout(() => { _ambientGain = null; }, 2000);
}

export type SFXType = 'page' | 'interact' | 'collect' | 'layer' | 'insight' | 'door_open';

/** Play a one-shot sound effect — fully safe, never throws */
export function playSFX(type: SFXType): void {
  try {
  let ac: AudioContext;
  try { ac = getCtx(); } catch { return; }
  if (ac.state === 'suspended') { ac.resume().catch(() => {}); return; }

  const now = ac.currentTime;
  const m = getMaster();

  const oneShot = (freq: number, type2: OscillatorType, vol: number, dur: number) => {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type2;
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g); g.connect(m);
    osc.start(now); osc.stop(now + dur + 0.05);
  };

  switch (type) {
    case 'page': {
      // Soft high tick — page turning
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(900, now);
      osc.frequency.exponentialRampToValueAtTime(550, now + 0.07);
      g.gain.setValueAtTime(0.07, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(g); g.connect(m);
      osc.start(now); osc.stop(now + 0.13);
      break;
    }
    case 'interact': {
      // Soft chime — opening an object
      const osc = ac.createOscillator();
      const filter = ac.createBiquadFilter();
      const g = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(700, now);
      osc.frequency.exponentialRampToValueAtTime(440, now + 0.2);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2000, now);
      g.gain.setValueAtTime(0.09, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      osc.connect(filter); filter.connect(g); g.connect(m);
      osc.start(now); osc.stop(now + 0.45);
      break;
    }
    case 'collect': {
      // Warm tone — note read/voice heard
      oneShot(523, 'sine', 0.07, 0.6);
      break;
    }
    case 'layer': {
      // Filter whoosh — perceptual layer shift
      const osc = ac.createOscillator();
      const filter = ac.createBiquadFilter();
      const g = ac.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(120, now);
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(250, now);
      filter.frequency.exponentialRampToValueAtTime(1600, now + 0.45);
      filter.Q.setValueAtTime(6, now);
      g.gain.setValueAtTime(0.09, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      osc.connect(filter); filter.connect(g); g.connect(m);
      osc.start(now); osc.stop(now + 0.6);
      break;
    }
    case 'insight': {
      // Ascending bell arpeggio — A major scale
      const noteFreqs = [440, 554.4, 659.3, 880, 1108.7];
      noteFreqs.forEach((f, i) => {
        const t = now + i * 0.13;
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.13 - i * 0.015, t + 0.025);
        g.gain.exponentialRampToValueAtTime(0.001, t + 1.0);
        osc.connect(g); g.connect(m);
        osc.start(t); osc.stop(t + 1.05);
      });
      break;
    }
    case 'door_open': {
      // Low ritual rumble with rising sweep + resolving bell
      [65, 98, 130].forEach((f, i) => {
        const t = now + i * 0.07;
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, t);
        osc.frequency.exponentialRampToValueAtTime(f * 1.6, t + 1.8);
        g.gain.setValueAtTime(0.06, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 2.2);
        osc.connect(g); g.connect(m);
        osc.start(t); osc.stop(t + 2.3);
      });
      // Resolving bell after rumble
      setTimeout(() => {
        try {
          const ac2 = getCtx();
          const t2 = ac2.currentTime;
          [440, 659].forEach((f, i) => {
            const osc2 = ac2.createOscillator();
            const g2 = ac2.createGain();
            osc2.type = 'triangle';
            osc2.frequency.setValueAtTime(f, t2 + i * 0.08);
            g2.gain.setValueAtTime(0, t2 + i * 0.08);
            g2.gain.linearRampToValueAtTime(0.18, t2 + i * 0.08 + 0.03);
            g2.gain.exponentialRampToValueAtTime(0.001, t2 + i * 0.08 + 2.0);
            osc2.connect(g2); g2.connect(getMaster());
            osc2.start(t2 + i * 0.08); osc2.stop(t2 + i * 0.08 + 2.1);
          });
        } catch { /* ignore */ }
      }, 1400);
      break;
    }
  }
  } catch { /* ignore all audio errors — never break game logic */ }
}
