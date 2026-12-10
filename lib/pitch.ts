// Pitch tracking for a hummed, whistled or sung line, and the key the
// recording is in. Pure functions on a mono Float32 signal: no DOM, so they
// run in a worker and are easy to test.
//
// Each frame is read two ways. A harmonic (FFT) analysis lists every pitch
// sounding in it, chords under a melody included; the highest clear voice is
// taken as the lead line, and everything that sounds feeds the key. A YIN
// tracker follows a single clean voice (a hum, a whistle) and wins there when
// it is steady.

export type Note = { start: number; end: number; midi: number; velocity: number };

export type Analysis = { notes: Note[]; key: string; duration: number; trace: { t: number; midi: number | null }[] };

export const MAX_SECONDS = 60;
export const MIN_MIDI = 36; // C2
export const MAX_MIDI = 96; // C7

/** Average the channels into one mono signal at the given rate. */
export function toMono(channels: Float32Array[], from: number, to: number, rate: number): { data: Float32Array; rate: number } {
  const start = Math.floor(from * rate);
  const end = Math.min(channels[0].length, Math.floor(to * rate));
  const n = Math.max(0, end - start);
  const data = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let sum = 0;
    for (const ch of channels) sum += ch[start + i];
    data[i] = sum / channels.length;
  }
  return { data, rate };
}

/** Root mean square of a frame. */
function rms(data: Float32Array, a: number, b: number): number {
  let sum = 0;
  let n = 0;
  for (let i = a; i < b; i++) { sum += data[i] * data[i]; n++; }
  return n ? Math.sqrt(sum / n) : 0;
}

/**
 * YIN pitch of one frame (de Cheveigné & Kawahara 2002): the lag whose
 * difference function is smallest, refined parabolically. Returns the
 * frequency in Hz, or 0 when the frame is unvoiced.
 */
export function yinPitch(frame: Float32Array, rate: number, threshold = 0.15): { freq: number; clarity: number } {
  const n = frame.length;
  const maxLag = Math.min(Math.floor(rate / (midiToFreq(MIN_MIDI) * 0.94)), Math.floor(n / 2));
  const minLag = Math.max(2, Math.floor(rate / (midiToFreq(MAX_MIDI) * 1.06)));
  if (maxLag <= minLag) return { freq: 0, clarity: 0 };
  const half = n - maxLag;
  const diff = new Float32Array(maxLag + 1);
  for (let lag = 0; lag <= maxLag; lag++) {
    let sum = 0;
    for (let i = 0; i < half; i++) { const d = frame[i] - frame[i + lag]; sum += d * d; }
    diff[lag] = sum;
  }
  // cumulative mean normalised difference
  const cmnd = new Float32Array(maxLag + 1);
  cmnd[0] = 1;
  let running = 0;
  for (let lag = 1; lag <= maxLag; lag++) { running += diff[lag]; cmnd[lag] = running > 0 ? (diff[lag] * lag) / running : 1; }
  let tau = 0;
  for (let lag = minLag; lag <= maxLag; lag++) {
    if (cmnd[lag] < threshold) {
      while (lag + 1 <= maxLag && cmnd[lag + 1] < cmnd[lag]) lag++;
      tau = lag;
      break;
    }
  }
  if (!tau) {
    // no dip under the threshold: take the best dip if it is still clear
    let best = minLag;
    for (let lag = minLag; lag <= maxLag; lag++) if (cmnd[lag] < cmnd[best]) best = lag;
    if (cmnd[best] > 0.35) return { freq: 0, clarity: 0 };
    tau = best;
  }
  // parabolic refinement
  let better = tau;
  if (tau > 0 && tau < maxLag) {
    const a = cmnd[tau - 1], b = cmnd[tau], c = cmnd[tau + 1];
    const denom = a + c - 2 * b;
    if (Math.abs(denom) > 1e-9) better = tau + (a - c) / (2 * denom);
  }
  return { freq: rate / better, clarity: 1 - cmnd[tau] };
}

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function freqToMidi(freq: number): number {
  return 69 + 12 * Math.log2(freq / 440);
}

const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

// Krumhansl-Kessler key profiles.
const MAJOR = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const MINOR = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];

/** The key a set of notes is most likely in (Krumhansl-Schmuckler). */
export function detectKey(notes: Note[]): string {
  const chroma = new Array(12).fill(0);
  for (const n of notes) chroma[((n.midi % 12) + 12) % 12] += n.end - n.start;
  return keyFromChroma(chroma);
}

/** The key whose profile best correlates with a 12-bin pitch-class weight. */
export function keyFromChroma(chroma: number[]): string {
  if (chroma.reduce((a, b) => a + b, 0) <= 0) return "C major";
  let best = "C major";
  let bestScore = -Infinity;
  for (let tonic = 0; tonic < 12; tonic++) {
    for (const [mode, profile] of [["major", MAJOR], ["minor", MINOR]] as const) {
      // correlation, so loudness and tuning colour do not outweigh the shape
      let dot = 0, ps = 0, cs = 0, p = 0, c = 0;
      for (let i = 0; i < 12; i++) {
        const pv = profile[i];
        const cv = 1 + Math.log1p(chroma[(i + tonic) % 12]);
        dot += pv * cv; ps += pv * pv; cs += cv * cv; p += pv; c += cv;
      }
      const score = (12 * dot - p * c) / Math.sqrt((12 * ps - p * p) * (12 * cs - c * c) + 1e-9);
      if (score > bestScore) { bestScore = score; best = `${NOTE_NAMES[tonic]} ${mode}`; }
    }
  }
  return best;
}

// ---- harmonic analysis -------------------------------------------------------------

/** In-place iterative radix-2 FFT on real/imaginary pairs. */
function fft(re: Float32Array, im: Float32Array): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { const t = re[i]; re[i] = re[j]; re[j] = t; const u = im[i]; im[i] = im[j]; im[j] = u; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wlR = Math.cos(ang), wlI = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let wR = 1, wI = 0;
      for (let k = 0; k < len / 2; k++) {
        const a = i + k, b = a + len / 2;
        const uR = re[a], uI = im[a];
        const vR = re[b] * wR - im[b] * wI, vI = re[b] * wI + im[b] * wR;
        re[a] = uR + vR; im[a] = uI + vI;
        re[b] = uR - vR; im[b] = uI - vI;
        const nR = wR * wlR - wI * wlI;
        wI = wR * wlI + wI * wlR; wR = nR;
      }
    }
  }
}

const HARMONICS = [1, 0.6, 0.4, 0.28, 0.2, 0.14, 0.1, 0.08];
const CANDIDATES = 4;

type Voice = { midi: number; strength: number };

/**
 * The pitches sounding in one windowed frame, strongest first: a harmonic
 * sum over the spectrum, the found voice's partials taken out before the next
 * is looked for, so a chord reads as its notes and not as each other's overtones.
 */
function spectralVoices(re: Float32Array, im: Float32Array, rate: number): { voices: Voice[]; chroma: number[]; peak: number } {
  const bins = re.length / 2;
  const mag = new Float32Array(bins);
  let peak = 0;
  for (let i = 1; i < bins; i++) { mag[i] = Math.hypot(re[i], im[i]); if (mag[i] > peak) peak = mag[i]; }
  const voices: Voice[] = [];
  const chroma = new Array(12).fill(0);
  if (!peak) return { voices, chroma, peak };
  const binHz = rate / re.length;
  const hzOf = (i: number) => i * binHz;
  const semitoneCents = 100;
  for (let v = 0; v < CANDIDATES; v++) {
    let bestMidi = -1, bestScore = 0, bestEnergy = 0;
    for (let midi = MIN_MIDI; midi <= MAX_MIDI; midi++) {
      const f0 = midiToFreq(midi);
      if (f0 * HARMONICS[0] > hzOf(bins - 2)) break;
      let score = 0, energy = 0;
      for (let h = 0; h < HARMONICS.length; h++) {
        const f = f0 * (h + 1);
        if (f > hzOf(bins - 2)) break;
        // the loudest bin within a third of a semitone of the partial
        const lo = Math.max(1, Math.round((f * Math.pow(2, -semitoneCents / 2400)) / binHz));
        const hi = Math.min(bins - 1, Math.round((f * Math.pow(2, semitoneCents / 2400)) / binHz));
        let m = 0;
        for (let i = lo; i <= hi; i++) if (mag[i] > m) m = mag[i];
        score += HARMONICS[h] * m;
        energy += m;
      }
      // a fundamental with nothing under it beats a ghost an octave or a fifth up
      if (score > bestScore) { bestScore = score; bestMidi = midi; bestEnergy = energy; }
    }
    if (bestMidi < 0 || bestScore < 0.02 * peak) break;
    voices.push({ midi: bestMidi, strength: bestScore });
    chroma[((bestMidi % 12) + 12) % 12] += bestScore;
    // take this voice's partials out of the spectrum
    const f0 = midiToFreq(bestMidi);
    for (let h = 0; h < HARMONICS.length; h++) {
      const f = f0 * (h + 1);
      const lo = Math.max(1, Math.round((f * Math.pow(2, -semitoneCents / 2400)) / binHz));
      const hi = Math.min(bins - 1, Math.round((f * Math.pow(2, semitoneCents / 2400)) / binHz));
      for (let i = Math.max(1, lo - 1); i <= Math.min(bins - 1, hi + 1); i++) mag[i] *= 0.25;
    }
  }
  return { voices, chroma, peak };
}

/**
 * Frame the signal and gather the frames into notes. `sensitivity` 0..1
 * (0.5 default) is the voicing gate: lower needs a louder, clearer tone
 * before a frame counts as a note.
 */
export function analyse(data: Float32Array, rate: number, sensitivity = 0.5): Analysis {
  const duration = data.length / rate;
  const frameSize = Math.min(4096, Math.floor(Math.pow(2, Math.floor(Math.log2(Math.max(256, Math.floor(rate / 20)))))));
  const hop = Math.max(64, Math.floor(frameSize / 4));
  const gate = 0.0035 * (2.2 - 1.6 * sensitivity);
  const pitchGate = 0.3 - 0.2 * sensitivity;
  const window = new Float32Array(frameSize);
  for (let i = 0; i < frameSize; i++) window[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / frameSize);
  const yinSize = Math.min(frameSize, Math.floor(Math.pow(2, Math.floor(Math.log2(rate / 30)))));
  const trace: { t: number; midi: number | null }[] = [];
  const spectral: { t: number; midi: number | null }[] = [];
  const yin: { t: number; midi: number | null }[] = [];
  const chroma = new Array(12).fill(0);
  const frame = new Float32Array(frameSize);
  const re = new Float32Array(frameSize), im = new Float32Array(frameSize);
  for (let start = 0; start + frameSize <= data.length; start += hop) {
    const t = start / rate;
    const loud = rms(data, start, start + frameSize);
    let specMidi: number | null = null, yinMidi: number | null = null;
    if (loud > gate) {
      for (let i = 0; i < frameSize; i++) { frame[i] = data[start + i] * window[i]; re[i] = frame[i]; im[i] = 0; }
      fft(re, im);
      const { voices, chroma: c } = spectralVoices(re, im, rate);
      if (voices.length) {
        for (let i = 0; i < 12; i++) chroma[i] += c[i];
        // the lead line is the highest clear voice, within half the strongest
        const top = voices[0].strength;
        let lead = voices[0];
        for (const v of voices) if (v.strength >= 0.5 * top && v.midi > lead.midi) lead = v;
        specMidi = lead.midi;
      }
      // YIN on the lower part of the frame follows a single clean voice
      const yFrame = new Float32Array(yinSize);
      for (let i = 0; i < yinSize; i++) yFrame[i] = data[start + i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / yinSize));
      const { freq, clarity } = yinPitch(yFrame, rate, 0.12);
      if (freq > 0 && clarity > pitchGate) {
        const m = Math.round(freqToMidi(freq));
        if (m >= MIN_MIDI && m <= MAX_MIDI) yinMidi = m;
      }
    }
    spectral.push({ t, midi: specMidi });
    yin.push({ t, midi: yinMidi });
    trace.push({ t, midi: specMidi });
  }
  // A hum or whistle is one voice: where YIN agrees with the spectrum or is
  // steadier than it, it is the note (it also places the octave better).
  let agree = 0, both = 0, yinRun = 0, specRun = 0, lastY: number | null = null, lastS: number | null = null;
  for (let i = 0; i < trace.length; i++) {
    const y = yin[i].midi, s = spectral[i].midi;
    if (y !== null && s !== null) { both++; if (Math.abs(y - s) <= 1 || Math.abs(y - s) === 12) agree++; }
    if (y !== null) { if (y === lastY) yinRun++; lastY = y; }
    if (s !== null) { if (s === lastS) specRun++; lastS = s; }
  }
  const single = both > 0 && agree / both >= 0.5 && yinRun >= specRun * 0.8;
  const use = single ? yin : spectral;
  for (let i = 0; i < trace.length; i++) trace[i].midi = use[i].midi;
  const notes = segment(trace, hop / rate, sensitivity);
  return { notes, key: keyFromChroma(chroma), duration, trace };
}

/** Join pitched frames into notes; a 60 ms slip inside a note is bridged. */
function segment(trace: { t: number; midi: number | null }[], step: number, sensitivity: number): Note[] {
  const minNotes = Math.max(1, Math.round((0.09 - 0.05 * sensitivity) / step));
  const bridge = Math.max(1, Math.round((0.06 + 0.06 * sensitivity) / step));
  const notes: { note: Note; count: number }[] = [];
  let current: { midi: number; start: number; end: number; count: number } | null = null;
  let gap = 0;
  for (const p of trace) {
    if (p.midi === null) {
      gap++;
      if (current && gap > bridge) { notes.push({ note: close(current), count: current.count }); current = null; }
      continue;
    }
    if (current && p.midi === current.midi && gap <= bridge) {
      current.end = p.t + step;
      current.count++;
    } else {
      if (current) notes.push({ note: close(current), count: current.count });
      current = { midi: p.midi, start: p.t, end: p.t + step, count: 1 };
    }
    gap = 0;
  }
  if (current) notes.push({ note: close(current), count: current.count });
  const kept = notes.filter((n) => n.count >= minNotes || n.note.end - n.note.start >= 0.08);
  // a very short octave slip right after a stable note is an octave error: fold it back
  const all = kept.map((k) => k.note);
  return all.filter((n, i) => {
    const prev = all[i - 1];
    const next = all[i + 1];
    if (prev && next && n.end - n.start < 0.1 && Math.abs(n.midi - prev.midi) === 12 && prev.midi === next.midi) return false;
    return true;
  });
  function close(n: { midi: number; start: number; end: number; count: number }): Note {
    return { midi: n.midi, start: n.start, end: n.end, velocity: 0.8 };
  }
}
