import type { Note } from "./pitch";

/** A format-0 MIDI file of the notes, with the recognised tempo in the header. */
export function encodeMidi(notes: Note[], bpm: number): Uint8Array {
  return notesToMidi(notes, bpm);
}

export function notesToMidi(notes: Note[], bpm: number): Uint8Array {
  const tempo = Math.max(40, Math.min(240, Math.round(bpm) || 120));
  const tpq = 480;
  const events: { tick: number; bytes: number[] }[] = [];
  events.push({ tick: 0, bytes: [0xff, 0x51, 0x03, ...be24(Math.round(60_000_000 / tempo))] });
  events.push({ tick: 0, bytes: [0xff, 0x58, 0x04, 0x04, 0x02, 0x18, 0x08] });
  for (const note of notes) {
    const start = Math.max(0, Math.round((note.start * tempo * tpq) / 60));
    const end = Math.max(start + 1, Math.round((note.end * tempo * tpq) / 60));
    const vel = note.uncertain ? 56 : 88;
    events.push({ tick: start, bytes: [0x90, note.midi, vel] });
    events.push({ tick: end, bytes: [0x80, note.midi, 0] });
  }
  events.sort((a, b) => a.tick - b.tick || a.bytes[0] - b.bytes[0]);
  const track: number[] = [];
  let cursor = 0;
  for (const event of events) {
    track.push(...vlq(event.tick - cursor), ...event.bytes);
    cursor = event.tick;
  }
  track.push(0x00, 0xff, 0x2f, 0x00);
  const header = [0x4d, 0x54, 0x68, 0x64, 0x00, 0x00, 0x00, 0x06, 0x00, 0x00, 0x00, 0x01, ...be16(tpq)];
  const body = [0x4d, 0x54, 0x72, 0x6b, ...be32(track.length), ...track];
  return new Uint8Array([...header, ...body]);
}

function vlq(value: number): number[] {
  let n = Math.max(0, value);
  const bytes = [n & 0x7f];
  n >>= 7;
  while (n > 0) {
    bytes.unshift((n & 0x7f) | 0x80);
    n >>= 7;
  }
  return bytes;
}

function be16(n: number): number[] {
  return [(n >> 8) & 0xff, n & 0xff];
}

function be24(n: number): number[] {
  return [(n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff];
}

function be32(n: number): number[] {
  return [(n >> 24) & 0xff, (n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff];
}

export function downloadBytes(bytes: Uint8Array, name: string, mime: string): void {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const url = URL.createObjectURL(new Blob([copy], { type: mime }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
