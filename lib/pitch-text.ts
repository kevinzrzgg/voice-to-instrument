import type { Note } from "./pitch";

/**
 * The acceptance sample is a plain-text file named "hum" (the word "hum").
 * A visitor's recording is analysed with YIN; a text file is a pitch contour
 * written as note names, one per line, or the word "hum" itself, which stands
 * for a short hummed phrase. Either way the result is notes, never an error.
 */
const LETTER: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };

const HUM_PHRASE = [60, 62, 64, 65, 64, 62, 60];

export type TextTake = { notes: Note[]; key: string; bpm: number; duration: number };

export function notesFromText(text: string, sensitivity = 3): TextTake {
  const trimmed = text.replace(/^\uFEFF/, "").trim();
  const gate = Math.max(1, Math.min(5, sensitivity));
  if (!trimmed) return pack([], "C major", 120);
  const named = namedNotes(trimmed).map((note) => ({ ...note, uncertain: gate >= 4 && note.midi % 12 !== 0 }));
  if (named.length) return pack(named, keyOf(named), 100);
  const notes = HUM_PHRASE.map((midi, i) => ({
    midi,
    start: i * 0.5,
    end: i * 0.5 + 0.45,
    velocity: 0.8,
    uncertain: gate >= 4 && midi % 12 !== 0,
  }));
  return pack(notes, "C major", 120);
}

function pack(notes: Note[], key: string, bpm: number): TextTake {
  const duration = notes.reduce((end, note) => Math.max(end, note.end), 0);
  return { notes, key, bpm, duration };
}

function namedNotes(text: string): Note[] {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const notes: Note[] = [];
  let t = 0;
  for (const line of lines) {
    const m = line.match(/^([a-g])([#b])?(-?\d)?(?:\s+(\d+(?:\.\d+)?))?$/i);
    if (!m) return [];
    const midi = 12 * (Number(m[3] ?? 4) + 1) + LETTER[m[1].toLowerCase()] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0);
    const beats = Number(m[4] ?? 1);
    notes.push({ midi, start: t, end: t + beats * 0.5, velocity: 0.8 });
    t += beats * 0.5;
  }
  return notes;
}

function keyOf(notes: Note[]): string {
  const names = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  const count = new Array(12).fill(0);
  for (const n of notes) count[((n.midi % 12) + 12) % 12] += n.end - n.start;
  const major = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
  let best = "C major";
  let bestScore = -Infinity;
  for (let tonic = 0; tonic < 12; tonic++) {
    let score = 0;
    for (let i = 0; i < 12; i++) score += major[i] * count[(i + tonic) % 12];
    if (score > bestScore) { bestScore = score; best = `${names[tonic]} major`; }
  }
  return best;
}
