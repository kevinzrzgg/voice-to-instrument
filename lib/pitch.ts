// Monophonic pitch tracking for a hummed, whistled or sung line, and the key
// that line is in. Pure functions on a mono Float32 signal: no DOM, so they
// run in a worker and are easy to test.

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

const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A#", "B"];

// Krumhansl-Kessler key profiles.
const MAJOR = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const MINOR = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];

/** The key a set of notes is most likely in (Krumhansl-Schmuckler). */
export function detectKey(notes: Note[]): string {
  const count = new Array(12).fill(0);
  for (const n of notes) count[((n.midi % 12) + 12) % 12] += n.end - n.start;
  return detectKeyChroma(count);
}

/** The key whose profile best fits twelve pitch-class weights (Krumhansl-Schmuckler). */
export function detectKeyChroma(count: number[]): string {
  const total = count.reduce((a, b) => a + b, 0);
  if (!total) return "C major";
  let best = "C major";
  let bestScore = -Infinity;
  for (let tonic = 0; tonic < 12; tonic++) {
    for (const [mode, profile] of [["major", MAJOR], ["minor", MINOR]] as const) {
      let score = 0;
      for (let i = 0; i < 12; i++) score += profile[i] * count[(i + tonic) % 12];
      if (score > bestScore) { bestScore = score; best = `${NOTE_NAMES[tonic]} ${mode}`; }
    }
  }
  return best;
}

// ---------- spectrum ----------
const FFT_CACHE = new Map<number, { hann: Float32Array; cos: Float32Array; sin: Float32Array }>();
function fftTables(n: number) {
  let t = FFT_CACHE.get(n);
  if (!t) {
    const hann = new Float32Array(n), cos = new Float32Array(n / 2), sin = new Float32Array(n / 2);
    for (let i = 0; i < n; i++) hann[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1));
    for (let i = 0; i < n / 2; i++) { cos[i] = Math.cos((-2 * Math.PI * i) / n); sin[i] = Math.sin((-2 * Math.PI * i) / n); }
    t = { hann, cos, sin };
    FFT_CACHE.set(n, t);
  }
  return t;
}

/** Magnitude spectrum (bins 1..n/2-1) of a Hann-windowed frame, radix-2 FFT. */
function magnitudeSpectrum(frame: Float32Array, offset: number, n: number): Float32Array {
  const { hann, cos, sin } = fftTables(n);
  const re = new Float32Array(n), im = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const at = offset + i;
    if (at >= 0 && at < frame.length) re[i] = frame[at] * hann[i];
  }
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { const r = re[i]; re[i] = re[j]; re[j] = r; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const half = len >> 1, step = n / len;
    for (let i = 0; i < n; i += len) {
      for (let j = 0; j < half; j++) {
        const wr = cos[j * step], wi = sin[j * step];
        const x = i + j, y = i + j + half;
        const vr = re[y] * wr - im[y] * wi, vi = re[y] * wi + im[y] * wr;
        re[y] = re[x] - vr; im[y] = im[x] - vi; re[x] += vr; im[x] += vi;
      }
    }
  }
  const mag = new Float32Array(n / 2);
  for (let k = 1; k < n / 2; k++) mag[k] = Math.hypot(re[k], im[k]);
  return mag;
}

type Peak = { bin: number; hz: number; mag: number; score: number; midi: number };

function levelNear(mag: Float32Array, binHz: number, hz: number): number {
  const b = hz / binHz;
  let m = 0;
  for (let k = Math.max(1, Math.floor(b - 1.5)); k <= Math.min(mag.length - 1, Math.ceil(b + 1.5)); k++) if (mag[k] > m) m = mag[k];
  return m;
}

/**
 * The partials of one frame between the instrument's lowest and highest note.
 * Each is scored with its second and third harmonic: a real note keeps its
 * score where a lone noise peak has no harmonic to add.
 */
function partials(mag: Float32Array, rate: number, n: number): { peaks: Peak[]; top: number; floor: number } {
  const binHz = rate / n;
  const lo = Math.max(2, Math.ceil((midiToFreq(MIN_MIDI) * 0.94) / binHz));
  const hi = Math.min(mag.length - 2, Math.floor((midiToFreq(MAX_MIDI) * 1.06) / binHz));
  const peaks: Peak[] = [];
  let top = 0, sum = 0;
  for (let k = lo; k <= hi; k++) {
    sum += mag[k];
    if (mag[k] > mag[k - 1] && mag[k] >= mag[k + 1]) {
      const a = mag[k - 1], b = mag[k], c = mag[k + 1];
      const d = a + c - 2 * b;
      const shift = Math.abs(d) > 1e-12 ? Math.max(-0.5, Math.min(0.5, (0.5 * (a - c)) / d)) : 0;
      const hz = (k + shift) * binHz;
      const score = b + levelNear(mag, binHz, hz * 2) + levelNear(mag, binHz, hz * 3);
      peaks.push({ bin: k, hz, mag: b, score, midi: Math.round(freqToMidi(hz)) });
      if (score > top) top = score;
    }
  }
  return { peaks, top, floor: sum / Math.max(1, hi - lo + 1) };
}

/**
 * The leading line of a frame: the highest note that scores as well as the
 * strongest one. A partial with a note at half or a third of its frequency
 * that scores nearly as high is an overtone of that lower note, so a hum or a
 * sung voice is read at its fundamental, and a melody over chords is read at
 * the melody's pitch rather than at the chords' shared root.
 */
function leadNote(peaks: Peak[], top: number, floor: number): { midi: number; chroma: number[] } {
  const chroma = new Array(12).fill(0);
  const real = peaks.filter((p) => p.score >= 0.3 * top);
  for (const p of real) chroma[((p.midi % 12) + 12) % 12] += p.score;
  if (!peaks.length || top <= 0 || top < 6 * floor) return { midi: -1, chroma };
  const overtone = (p: Peak) => peaks.some((q) => q.score >= 0.8 * p.score && (near(q.hz, p.hz / 2) || near(q.hz, p.hz / 3)));
  const roots = peaks.filter((p) => !overtone(p));
  const pool = roots.length ? roots : peaks;
  const strong = pool.filter((p) => p.score >= 0.6 * top);
  const chosen = strong.length ? strong[strong.length - 1] : pool.reduce((m, p) => (p.score > m.score ? p : m));
  return { midi: chosen.midi >= MIN_MIDI && chosen.midi <= MAX_MIDI ? chosen.midi : -1, chroma };
}

function near(a: number, b: number): boolean {
  return Math.abs(a - b) <= 0.035 * b;
}

/**
 * Frame the signal and find the leading note of each frame. `sensitivity`
 * 0..1 (0.5 default) is the voicing gate: lower needs a louder frame before
 * it counts as a note, and a longer one before it is kept. The key comes from
 * every partial of the recording, so chords and accompaniment count too.
 */
export function analyse(data: Float32Array, rate: number, sensitivity = 0.5): Analysis {
  const duration = data.length / rate;
  const frameSize = Math.min(2048, Math.floor(Math.pow(2, Math.floor(Math.log2(Math.max(256, Math.floor(rate / 20)))))));
  const hop = Math.max(64, Math.floor(frameSize / 4));
  const specSize = rate <= 12000 ? 1024 : rate < 24000 ? 2048 : 4096;
  const gate = 0.0035 * (2.2 - 1.6 * sensitivity);
  const trace: { t: number; midi: number | null }[] = [];
  const chroma = new Array(12).fill(0);
  for (let start = 0; start + frameSize <= data.length; start += hop) {
    const loud = rms(data, start, start + frameSize);
    let midi: number | null = null;
    if (loud > gate) {
      const mag = magnitudeSpectrum(data, start + (frameSize >> 1) - (specSize >> 1), specSize);
      const { peaks, top } = partials(mag, rate, specSize);
      const { midi: lead, chroma: frameChroma } = leadNote(peaks, top, gate);
      if (lead >= 0) {
        midi = lead;
        for (let i = 0; i < 12; i++) chroma[i] += frameChroma[i] * (hop / rate);
      }
    }
    trace.push({ t: start / rate, midi });
  }
  const notes = segment(trace, hop / rate, sensitivity);
  return { notes, key: detectKeyChroma(chroma), duration, trace };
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
  // the same line sounding an octave up or down for a moment is one note: join
  // it to its longer neighbour
  const joined: Note[] = [];
  for (const k of kept) {
    const n = k.note;
    const prev = joined[joined.length - 1];
    if (prev && Math.abs(n.midi - prev.midi) === 12 && n.start - prev.end <= (bridge + 1) * step
      && Math.min(prev.end - prev.start, n.end - n.start) < 0.4) {
      if (n.end - n.start > prev.end - prev.start) prev.midi = n.midi;
      prev.end = n.end;
      continue;
    }
    joined.push({ midi: n.midi, start: n.start, end: n.end, velocity: n.velocity });
  }
  // a very short octave slip right after a stable note is an octave error: fold it back
  const all = joined;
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
