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

/**
 * Mystical atmospheric ambient — 5 layers:
 *  1. Phrygian drone (A + Bb flat-2nd = dark/ancient colour, beating oscillators)
 *  2. Filtered noise  (stone wind, presence texture)
 *  3. Floating whisper notes (Phrygian Dominant scale, random, slow envelopes)
 *  4. Inharmonic bell resonances (gong/Tibetan bowl partials, long decay)
 *  5. Rare sub-bass ritual pulse
 * All layers share a procedurally generated reverb for cathedral spaciousness.
 */
export function startAmbient(): void {
  let ac: AudioContext;
  try { ac = getCtx(); } catch { return; }
  if (_ambientRunning) return;
  _ambientRunning = true;

  const now = ac.currentTime;

  // Master ambient bus — slow fade-in over 8 s
  _ambientGain = ac.createGain();
  _ambientGain.gain.setValueAtTime(0, now);
  _ambientGain.gain.linearRampToValueAtTime(0.30, now + 8);
  _ambientGain.connect(getMaster());
  const ag = _ambientGain; // local ref for closures

  // ── Reverb: procedural impulse response (3.6 s exponential noise decay) ──
  const irLen = Math.floor(ac.sampleRate * 3.6);
  const ir = ac.createBuffer(2, irLen, ac.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    for (let i = 0; i < irLen; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / irLen, 1.9)
             * (ch === 1 ? 0.85 + Math.random() * 0.3 : 1); // L/R decorrelation
    }
  }
  const reverb = ac.createConvolver();
  reverb.buffer = ir;
  const rvbGain = ac.createGain();
  rvbGain.gain.setValueAtTime(0.48, now);
  reverb.connect(rvbGain);
  rvbGain.connect(ag);

  // Helper: connect a gain node to both dry bus and reverb send
  const wire = (g: GainNode, dry: number, wet: number) => {
    const dG = ac.createGain(); dG.gain.setValueAtTime(dry, now);
    const wG = ac.createGain(); wG.gain.setValueAtTime(wet, now);
    g.connect(dG); dG.connect(ag);
    g.connect(wG); wG.connect(reverb);
  };

  // ── Layer 1: Phrygian tonal drones ────────────────────────────────────
  // [freq Hz, amplitude, pitchLFO rate, ampLFO rate]
  // A1=55 (root), Bb1=58.27 (b2 — Phrygian darkness), E2=82.41 (fifth)
  const DRONES: [number, number, number, number][] = [
    [55.00,  0.38, 0.038, 0.022], // A1  root — heavy
    [55.26,  0.15, 0.072, 0.031], // A1 +9¢   beating with root
    [58.27,  0.14, 0.055, 0.018], // Bb1 b2   Phrygian dark colour
    [82.41,  0.20, 0.047, 0.027], // E2  5th
    [110.00, 0.11, 0.029, 0.041], // A2  octave
    [174.61, 0.05, 0.088, 0.035], // F3  m6    cold upper shimmer
  ];

  DRONES.forEach(([freq, vol, pRate, aRate], i) => {
    const osc = ac.createOscillator();
    const g   = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(vol, now);

    // Amplitude breathe — each drone breathes at a different rate
    const aLFO = ac.createOscillator();
    const aLFOG = ac.createGain();
    aLFO.frequency.setValueAtTime(aRate, now);
    aLFOG.gain.setValueAtTime(vol * 0.38, now);
    aLFO.connect(aLFOG); aLFOG.connect(g.gain);

    // Pitch drift — slow microtonality
    const pLFO = ac.createOscillator();
    const pLFOG = ac.createGain();
    pLFO.frequency.setValueAtTime(pRate + i * 0.009, now);
    pLFOG.gain.setValueAtTime(0.28, now);
    pLFO.connect(pLFOG); pLFOG.connect(osc.frequency);

    osc.connect(g);
    wire(g, 0.65, 0.35); // mostly dry — drones carry the room
    aLFO.start(now); pLFO.start(now); osc.start(now);
  });

  // ── Layer 2: Filtered noise — "wind through ancient stone" ────────────
  const nBuf = ac.createBuffer(1, ac.sampleRate * 8, ac.sampleRate);
  const nd   = nBuf.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

  const nSrc = ac.createBufferSource();
  nSrc.buffer = nBuf;
  nSrc.loop   = true;

  const nHP = ac.createBiquadFilter(); nHP.type = 'highpass';  nHP.frequency.setValueAtTime(650, now);
  const nLP = ac.createBiquadFilter(); nLP.type = 'lowpass';   nLP.frequency.setValueAtTime(2100, now); nLP.Q.setValueAtTime(0.7, now);
  const nG  = ac.createGain();         nG.gain.setValueAtTime(0.020, now);

  // Slow shimmer on noise amplitude
  const nLFO = ac.createOscillator();
  const nLFOG = ac.createGain();
  nLFO.frequency.setValueAtTime(0.052, now);
  nLFOG.gain.setValueAtTime(0.008, now);
  nLFO.connect(nLFOG); nLFOG.connect(nG.gain);

  nSrc.connect(nHP); nHP.connect(nLP); nLP.connect(nG);
  wire(nG, 0.4, 0.6); // more reverb — noise sounds diffuse
  nLFO.start(now); nSrc.start(now);

  // ── Layer 3: Mystical floating notes (A Phrygian Dominant scale) ──────
  // Scale degrees: 1, b2, 3, 4, 5, b6, b7  (A, Bb, C#, D, E, F, G)
  const WHISPER_NOTES = [220.0, 233.08, 277.18, 293.66, 329.63, 349.23, 415.30,
                          440.0, 466.16, 554.37, 587.33, 659.26];

  const scheduleWhisper = () => {
    if (!_ambientRunning) return;
    const delay = 5 + Math.random() * 12; // every 5–17 s
    setTimeout(() => {
      if (!_ambientRunning) return;
      try {
        const a2 = getCtx();
        const t  = a2.currentTime;
        const count = Math.random() < 0.22 ? 2 : 1; // occasionally two notes
        for (let n = 0; n < count; n++) {
          const freq = WHISPER_NOTES[Math.floor(Math.random() * WHISPER_NOTES.length)];
          const atk  = 0.8 + Math.random() * 1.0;
          const hold = 0.7 + Math.random() * 2.0;
          const rel  = 3.0 + Math.random() * 4.0;
          const vol  = 0.016 + Math.random() * 0.018;
          const t0   = t + n * 0.5;

          const osc = a2.createOscillator();
          const g   = a2.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq * (0.997 + Math.random() * 0.006), t0);
          g.gain.setValueAtTime(0.0001, t0);
          g.gain.linearRampToValueAtTime(vol, t0 + atk);
          g.gain.setValueAtTime(vol * 0.75, t0 + atk + hold);
          g.gain.exponentialRampToValueAtTime(0.0001, t0 + atk + hold + rel);
          osc.connect(g);

          // Whispers are mostly wet — they float in from the reverb space
          const dG = a2.createGain(); dG.gain.setValueAtTime(0.08, t0);
          const wG = a2.createGain(); wG.gain.setValueAtTime(0.92, t0);
          g.connect(dG); dG.connect(ag);
          g.connect(wG); wG.connect(reverb);

          osc.start(t0); osc.stop(t0 + atk + hold + rel + 0.2);
        }
      } catch { /* ignore */ }
      scheduleWhisper();
    }, delay * 1000);
  };
  // First whisper note at 4 s to establish mystery early
  setTimeout(() => scheduleWhisper(), 4000);

  // ── Layer 4: Inharmonic bell resonances (gong / Tibetan bowl) ─────────
  // Inharmonic partial ratios: classic gong spectrum
  const BELL_ROOTS    = [110, 130.81, 146.83, 164.81, 196.0, 220];
  const BELL_PARTIALS = [1.0, 2.756, 5.404, 8.933]; // inharmonic gong partials

  const scheduleBell = (initialDelay = 0) => {
    if (!_ambientRunning) return;
    const delay = initialDelay || (15 + Math.random() * 25);
    setTimeout(() => {
      if (!_ambientRunning) return;
      try {
        const a2   = getCtx();
        const t    = a2.currentTime;
        const root = BELL_ROOTS[Math.floor(Math.random() * BELL_ROOTS.length)];

        BELL_PARTIALS.forEach((ratio, i) => {
          if (i === 3 && Math.random() < 0.45) return; // 4th partial optional
          const freq = root * ratio;
          if (freq > 2200) return;
          const vols = [0.10, 0.052, 0.024, 0.011];
          const durs = [9.5,  6.5,   4.2,   2.8];

          const osc = a2.createOscillator();
          const g   = a2.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, t);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(vols[i], t + 0.014);
          g.gain.exponentialRampToValueAtTime(0.0001, t + durs[i]);
          osc.connect(g);

          // Bells: heavily reverbed (they ring inside the space)
          const dG = a2.createGain(); dG.gain.setValueAtTime(0.18, t);
          const wG = a2.createGain(); wG.gain.setValueAtTime(0.82, t);
          g.connect(dG); dG.connect(ag);
          g.connect(wG); wG.connect(reverb);

          osc.start(t); osc.stop(t + durs[i] + 0.1);
        });
      } catch { /* ignore */ }
      scheduleBell(); // recurse with normal delay
    }, delay * 1000);
  };
  scheduleBell(3); // first bell at 3 s — establishes atmosphere immediately

  // ── Layer 5: Rare sub-bass ritual pulse ───────────────────────────────
  const schedulePulse = () => {
    if (!_ambientRunning) return;
    const delay = 42 + Math.random() * 58; // every 42–100 s
    setTimeout(() => {
      if (!_ambientRunning) return;
      try {
        const a2 = getCtx();
        const t  = a2.currentTime;
        const osc = a2.createOscillator();
        const g   = a2.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(55, t);
        osc.frequency.exponentialRampToValueAtTime(27, t + 1.0);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.42, t + 0.05);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
        osc.connect(g); g.connect(ag);
        osc.start(t); osc.stop(t + 2.3);
      } catch { /* ignore */ }
      schedulePulse();
    }, delay * 1000);
  };
  schedulePulse();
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
