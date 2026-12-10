// Instrument voices rendered from notes, plus the WAV and MIDI writers.
// Pure functions; no DOM.

import type { Note } from "./pitch";
import { midiToFreq } from "./pitch";

export type Instrument = "piano" | "guitar" | "strings" | "flute" | "synth" | "drums";
export const INSTRUMENTS: Instrument[] = ["piano", "guitar", "strings", "flute", "synth", "drums"];

export const SAMPLE_RATE = 44100;

/** Render notes to a mono signal. Deterministic: no random state leaks. */
export function renderInstrument(notes: Note[], instrument: Instrument, duration: number, rate = SAMPLE_RATE): Float32Array {
  const total = Math.max(1, Math.ceil((duration + 0.6) * rate));
  const out = new Float32Array(total);
  for (const note of notes) {
    const start = Math.floor(note.start * rate);
    const length = Math.max(1, Math.floor((note.end - note.start) * rate));
    const voice = voiceFor(instrument, note.midi, length, rate);
    const end = Math.min(total, start + voice.length);
    for (let i = start; i < end; i++) out[i] += voice[i - start] * note.velocity;
  }
  // soft ceiling so a busy line never clips
  let peak = 0;
  for (let i = 0; i < total; i++) peak = Math.max(peak, Math.abs(out[i]));
  const gain = peak > 0.95 ? 0.95 / peak : 1;
  if (gain < 1) for (let i = 0; i < total; i++) out[i] *= gain;
  return out;
}

function voiceFor(instrument: Instrument, midi: number, length: number, rate: number): Float32Array {
  const f = midiToFreq(midi);
  const tail = instrument === "piano" || instrument === "guitar" ? Math.floor(0.5 * rate) : Math.floor(0.12 * rate);
  const n = length + tail;
  const out = new Float32Array(n);
  switch (instrument) {
    case "piano": return additive(out, n, rate, f, [[1, 1, 1.6], [2, 0.5, 2.4], [3, 0.25, 3.2], [4, 0.12, 4.5]], 0.004, 0.55);
    case "guitar": return pluck(out, n, rate, f, 0.996, 2);
    case "strings": return additive(out, n, rate, f, [[1, 1, 0.3], [2, 0.45, 0.3], [3, 0.3, 0.3], [4, 0.18, 0.3], [5, 0.1, 0.3], [6, 0.06, 0.3]], 0.06, 0.2, 0.12);
    case "flute": return additive(out, n, rate, f, [[1, 1, 0.5], [2, 0.08, 0.6], [3, 0.03, 0.8]], 0.03, 0.25, 0.03);
    case "synth": return additive(out, n, rate, f, [[1, 0.8, 0.2], [3, 0.3, 0.2], [5, 0.18, 0.2], [7, 0.1, 0.2], [2, 0.2, 0.2]], 0.01, 0.15, 0.08);
    case "drums": return drum(out, n, rate, midi);
  }
}

/** Sum of decaying harmonics with an attack and a release ramp. */
function additive(out: Float32Array, n: number, rate: number, f: number, parts: [number, number, number][], attack: number, release: number, releaseLength = 0.05): Float32Array {
  const a = Math.max(1, Math.floor(attack * rate));
  const r = Math.floor(releaseLength * rate);
  const hold = Math.max(0, n - r);
  for (let i = 0; i < n; i++) {
    const t = i / rate;
    let v = 0;
    for (const [h, amp, decay] of parts) {
      const fh = f * h;
      if (fh > rate / 2 - 100) continue;
      v += amp * Math.exp(-t * decay) * Math.sin(2 * Math.PI * fh * t);
    }
    if (i < a) v *= i / a;
    if (i >= hold) v *= 1 - (i - hold) / Math.max(1, r);
    out[i] = v * (1 - release);
  }
  return out;
}

/** Karplus-Strong plucked string, the guitar's own physics. */
function pluck(out: Float32Array, n: number, rate: number, f: number, damp: number, bright: number): Float32Array {
  const period = Math.max(2, Math.round(rate / f));
  const buf = new Float32Array(period);
  let seed = Math.floor(f * 1000) % 2147483647;
  for (let i = 0; i < period; i++) { seed = (seed * 48271) % 2147483647; buf[i] = (seed / 2147483647) * 2 - 1; }
  // brightness: average neighbours a few times to soften the burst
  for (let k = 0; k < 4 - bright; k++) for (let i = 0; i < period; i++) buf[i] = (buf[i] + buf[(i + 1) % period]) * 0.5;
  let idx = 0;
  const a = Math.max(1, Math.floor(0.003 * rate));
  for (let i = 0; i < n; i++) {
    const v = buf[idx];
    const next = (idx + 1) % period;
    buf[idx] = damp * 0.5 * (buf[idx] + buf[next]);
    idx = next;
    out[i] = i < a ? v * (i / a) : v;
  }
  return out;
}

/** Pitch picks the drum: low a kick, middle a snare, high a hat. */
function drum(out: Float32Array, n: number, rate: number, midi: number): Float32Array {
  let seed = (midi * 7919 + 13) % 2147483647;
  const rnd = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647 * 2 - 1; };
  if (midi < 50) {
    for (let i = 0; i < n; i++) { const t = i / rate; const f = 120 * Math.exp(-t * 18) + 45; out[i] = Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 7) * 0.9; }
  } else if (midi < 74) {
    for (let i = 0; i < n; i++) { const t = i / rate; out[i] = (rnd() * 0.6 + Math.sin(2 * Math.PI * 190 * t) * 0.5) * Math.exp(-t * 16); }
  } else {
    for (let i = 0; i < n; i++) { const t = i / rate; const v = rnd(); out[i] = (v - (v + (rnd() * 0.5)) * 0.5) * Math.exp(-t * 40) * 0.5; }
  }
  return out;
}

/** 16-bit PCM WAV, mono. */
export function encodeWav(samples: Float32Array, rate = SAMPLE_RATE): ArrayBuffer {
  const buf = new ArrayBuffer(44 + samples.length * 2);
  const v = new DataView(buf);
  const str = (o: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  str(0, "RIFF"); v.setUint32(4, 36 + samples.length * 2, true); str(8, "WAVE");
  str(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  str(36, "data"); v.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, samples[i])) * 32767, true);
  return buf;
}

/**
 * Standard MIDI file, format 1, 480 ticks a beat, laid out as a sequencer
 * expects: a conductor track (tempo, 4/4 time, the detected key) and one track
 * for the played line, named after the instrument, with its General MIDI bank
 * and program, and a note-on and note-off for every note.
 */
export function encodeMidi(notes: Note[], microsecondsPerBeat = 500000, instrument: Instrument = "piano", keyName = "C major"): ArrayBuffer {
  const tickOf = (s: number) => Math.round((s * 1_000_000) / microsecondsPerBeat * 480);
  const text = (kind: number, s: string) => [0xff, kind, ...varlen(s.length), ...[...s].map((c) => c.charCodeAt(0) & 127)];
  // General MIDI program and patch name of each instrument the site plays
  const program: Record<Instrument, number> = { piano: 0, guitar: 24, strings: 48, flute: 73, synth: 81, drums: 0 };
  const patch: Record<Instrument, string> = { piano: "Acoustic Grand Piano", guitar: "Nylon Guitar", strings: "String Ensemble 1", flute: "Flute", synth: "Lead 2 (sawtooth)", drums: "Standard Kit" };
  const MAJOR = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  const tonic = (keyName || "").split(" ")[0];
  const minor = /minor/i.test(keyName);
  const sf = ((minor ? MAJOR.indexOf(tonic) - 3 : MAJOR.indexOf(tonic)) + 24) % 12;
  const channel = instrument === "drums" ? 9 : 0;
  const conductor: number[] = [];
  conductor.push(0, ...text(0x03, "Voice to Instrument"), 0, ...text(0x01, "Made with Voice to Instrument"));
  conductor.push(0, 0xff, 0x51, 0x03, (microsecondsPerBeat >> 16) & 255, (microsecondsPerBeat >> 8) & 255, microsecondsPerBeat & 255);
  conductor.push(0, 0xff, 0x58, 0x04, 4, 2, 24, 8);
  conductor.push(0, 0xff, 0x59, 0x02, sf < 12 ? sf : sf - 24, minor ? 1 : 0);
  conductor.push(0, 0xff, 0x2f, 0);
  const events: { tick: number; order: number; bytes: number[] }[] = [];
  events.push({ tick: 0, order: -5, bytes: text(0x03, `${patch[instrument]}: ${instrument}`) });
  events.push({ tick: 0, order: -4, bytes: text(0x04, patch[instrument]) });
  const cc = (control: number, value: number, order: number) => events.push({ tick: 0, order, bytes: [0xb0 | channel, control, value] });
  cc(0, 0, -6); cc(32, 0, -5);
  cc(7, 100, -2); cc(10, 64, -1.5); cc(91, 60, -1.4);
  events.push({ tick: 0, order: -1, bytes: [0xc0 | channel, program[instrument]] });
  notes.forEach((n, i) => {
    const on = Math.max(1, Math.min(127, Math.round(n.velocity * 127)));
    events.push({ tick: tickOf(n.start), order: 1, bytes: [0x90 | channel, n.midi, on] });
    events.push({ tick: tickOf(n.end), order: 0, bytes: [0x80 | channel, n.midi, 64] });
  });
  events.sort((a, b) => a.tick - b.tick || a.order - b.order);
  events.push({ tick: events.length ? events[events.length - 1].tick : 0, order: 9, bytes: [0xff, 0x2f, 0] });
  const line: number[] = [];
  let last = 0;
  for (const e of events) {
    line.push(...varlen(e.tick - last));
    last = e.tick;
    line.push(...e.bytes);
  }
  const u32 = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
  const file: number[] = [0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 1, 0, 2, 0x01, 0xe0];
  file.push(0x4d, 0x54, 0x72, 0x6b, ...u32(conductor.length), ...conductor);
  file.push(0x4d, 0x54, 0x72, 0x6b, ...u32(line.length), ...line);
  return new Uint8Array(file).buffer;
}

function varlen(n: number): number[] {
  const bytes = [n & 127];
  n >>= 7;
  while (n > 0) { bytes.unshift((n & 127) | 128); n >>= 7; }
  return bytes;
}
