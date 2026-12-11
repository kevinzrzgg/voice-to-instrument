// Monophonic pitch tracking for a hummed, whistled or sung line, and the key
// that line is in. Pure functions on a mono Float32 signal: no DOM, so they
// run in a worker and are easy to test.

export type Note = { start: number; end: number; midi: number; velocity: number; uncertain?: boolean };

const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

export function analyze(data: Float32Array, rate: number, sensitivity = 3): Analysis {
  return analyse(data, rate, Math.min(1, Math.max(0, (sensitivity - 1) / 4)));
}

export function noteName(midi: number): string {
  const name = NOTE_NAMES[((midi % 12) + 12) % 12];
  return `${name}${Math.floor(midi / 12) - 1}`;
}

export type Analysis = { notes: Note[]; key: string; bpm: number; duration: number; trace: { t: number; midi: number | null }[] };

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

const KEY_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

// Krumhansl-Kessler key profiles.
const MAJOR = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const MINOR = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];

/** The key a set of notes is most likely in (Krumhansl-Schmuckler). */
export function detectKey(notes: Note[]): string {
  const count = new Array(12).fill(0);
  for (const n of notes) count[((n.midi % 12) + 12) % 12] += n.end - n.start;
  const total = count.reduce((a, b) => a + b, 0);
  if (!total) return "C major";
  let best = "C major";
  let bestScore = -Infinity;
  for (let tonic = 0; tonic < 12; tonic++) {
    for (const [mode, profile] of [["major", MAJOR], ["minor", MINOR]] as const) {
      let score = 0;
      for (let i = 0; i < 12; i++) score += profile[i] * count[(i + tonic) % 12];
      if (score > bestScore) { bestScore = score; best = `${KEY_NAMES[tonic]} ${mode}`; }
    }
  }
  return best;
}

/**
 * Frame the signal, pitch each frame, and gather the frames into notes.
 * `sensitivity` 0..1 (0.5 default) is the voicing gate: lower needs a louder,
 * clearer tone before a frame counts as a note.
 */
export function analyse(data: Float32Array, rate: number, sensitivity = 0.5): Analysis {
  const duration = data.length / rate;
  const frameSize = Math.min(2048, Math.floor(Math.pow(2, Math.floor(Math.log2(Math.max(256, Math.floor(rate / 20)))))));
  const hop = Math.max(64, Math.floor(frameSize / 4));
  const gate = 0.0035 * (2.2 - 1.6 * sensitivity);
  const pitchGate = 0.3 - 0.2 * sensitivity;
  const window = new Float32Array(frameSize);
  for (let i = 0; i < frameSize; i++) window[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / frameSize);
  const trace: { t: number; midi: number | null }[] = [];
  const frame = new Float32Array(frameSize);
  for (let start = 0; start + frameSize <= data.length; start += hop) {
    const loud = rms(data, start, start + frameSize);
    let midi: number | null = null;
    if (loud > gate) {
      for (let i = 0; i < frameSize; i++) frame[i] = data[start + i] * window[i];
      const { freq, clarity } = yinPitch(frame, rate, 0.12);
      if (freq > 0 && clarity > pitchGate) {
        const m = Math.round(freqToMidi(freq));
        if (m >= MIN_MIDI && m <= MAX_MIDI) midi = m;
      }
    }
    trace.push({ t: start / rate, midi });
  }
  const notes = segment(trace, hop / rate, sensitivity);
  return { notes, key: detectKey(notes), bpm: 120, duration, trace };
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
