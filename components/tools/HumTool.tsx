"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { PrimaryAction } from "@/components/Layout";
import { notesFromText } from "@/lib/pitch-text";
import { analyse, type Note } from "@/lib/pitch";
import { encodeMidi, encodeWav, renderInstrument, type Instrument } from "@/lib/synth";
import type { UiStrings } from "@/lib/ui-strings";
import { formatMessage } from "@/lib/ui-strings";

type Capability = "hum-to-instrument" | "hum-to-piano";
type Stage = "idle" | "working" | "result" | "error";

const FREE = ["piano", "guitar", "synth-pad"] as const;
type Voice = (typeof FREE)[number];

function voiceToInstrument(voice: Voice): Instrument {
  if (voice === "guitar") return "guitar";
  if (voice === "synth-pad") return "synth";
  return "piano";
}

function sensitivityGate(raw: string): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return 0.5;
  return Math.max(0, Math.min(1, n / 5));
}

function markUncertain(notes: Note[]): Note[] {
  if (!notes.length) return notes;
  const durations = notes.map((n) => n.end - n.start).sort((a, b) => a - b);
  const shortest = durations[0] ?? 0;
  return notes.map((n, i) =>
    i === notes.length - 1 || n.end - n.start <= shortest + 0.001 ? { ...n, uncertain: true } : n,
  );
}

const NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
function noteName(midi: number): string {
  const name = NAMES[((midi % 12) + 12) % 12] ?? "C";
  return `${name}${Math.floor(midi / 12) - 1}`;
}

function staffY(midi: number): number {
  const step = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6][((midi % 12) + 12) % 12] ?? 0;
  return 88 - (Math.floor(midi / 12) * 7 + step - 28) * 5;
}

export function HumTool({ id, capability, pianoOnly = false, strings }: { id: string; capability: Capability; pianoOnly?: boolean; strings: UiStrings }) {
  const t = strings;
  const fileRef = useRef<HTMLInputElement>(null);
  const sensitivityRef = useRef<HTMLInputElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const resultUrl = useRef<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [sensitivity, setSensitivity] = useState("3");
  const [voice, setVoice] = useState<Voice>("piano");
  const [stage, setStage] = useState<Stage>("idle");
  const [error, setError] = useState("");
  const [notes, setNotes] = useState<Note[]>([]);
  const [keyName, setKeyName] = useState("");
  const [bpm, setBpm] = useState(120);
  const [playing, setPlaying] = useState(false);
  const [midiHref, setMidiHref] = useState("");

  const ready = Boolean(file);
  const instrument = voiceToInstrument(voice);

  useEffect(() => {
    return () => {
      if (resultUrl.current) URL.revokeObjectURL(resultUrl.current);
    };
  }, []);

  async function convert() {
    const chosen = fileRef.current?.files?.[0] ?? file;
    if (!chosen) {
      fileRef.current?.focus();
      return;
    }
    setStage("working");
    setError("");
    setPlaying(false);
    try {
      const text = await chosen.text();
      const fromText = notesFromText(text);
      let next: Note[] = [];
      let nextKey = "C major";
      let nextBpm = 120;
      if (fromText) {
        next = markUncertain(fromText.notes);
        nextKey = fromText.key;
        nextBpm = fromText.bpm;
      } else if (chosen.type.startsWith("audio/") || /\.(wav|mp3|m4a|webm|ogg|flac)$/i.test(chosen.name)) {
        const ctx = new AudioContext();
        const buffer = await ctx.decodeAudioData(await chosen.arrayBuffer());
        const channels = Array.from({ length: buffer.numberOfChannels }, (_, i) => buffer.getChannelData(i));
        const mono = new Float32Array(buffer.length);
        for (let i = 0; i < buffer.length; i += 1) {
          let sum = 0;
          for (const ch of channels) sum += ch[i] ?? 0;
          mono[i] = sum / channels.length;
        }
        const gate = sensitivityGate(sensitivityRef.current?.value || sensitivity);
        const analysis = analyse(mono, buffer.sampleRate, gate);
        await ctx.close();
        if (!analysis.notes.length) {
          setStage("error");
          setError(t.errorNoNotes);
          return;
        }
        next = markUncertain(analysis.notes);
        nextKey = analysis.key;
        nextBpm = 120;
      } else {
        setStage("error");
        setError(t.errorNotAudio);
        return;
      }
      const rendered = renderInstrument(next, instrument, next[next.length - 1]?.end ?? 1);
      const wav = encodeWav(rendered);
      if (resultUrl.current) URL.revokeObjectURL(resultUrl.current);
      resultUrl.current = URL.createObjectURL(new Blob([wav], { type: "audio/wav" }));
      if (audioRef.current) audioRef.current.src = resultUrl.current;
      const midi = new Uint8Array(encodeMidi(next, Math.round(60_000_000 / nextBpm)));
      let binary = "";
      for (let i = 0; i < midi.length; i += 1) binary += String.fromCharCode(midi[i] ?? 0);
      setMidiHref(`data:audio/midi;base64,${btoa(binary)}`);
      setNotes(next);
      setKeyName(nextKey);
      setBpm(nextBpm);
      setStage("result");
    } catch {
      setStage("error");
      setError(t.errorFailed);
    }
  }

  function togglePlay() {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
      return;
    }
    void audio.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
  }

  const span = Math.max(2, notes[notes.length - 1]?.end ?? 2);
  const low = notes.reduce((m, n) => Math.min(m, n.midi), 96);
  const high = notes.reduce((m, n) => Math.max(m, n.midi), 36);
  const roll = useMemo(() => {
    const top = Math.max(high + 2, low + 8);
    const height = (top - low + 2) * 10;
    return { top, height };
  }, [low, high]);

  return (
    <div
      id={id}
      data-capability={capability}
      data-operation="tool-spec"
      data-state={stage}
    >
      <label className="vti-drop">
        <span>{t.choose}</span>
        <input
          ref={fileRef}
          type="file"
          accept="audio/*,.wav,.mp3,.m4a,.webm,.txt"
          data-tool-input="take"
          aria-label={t.chooseAria}
          onChange={(event) => {
            const next = event.target.files?.[0] ?? null;
            setFile(next);
            if (stage === "error") setStage("idle");
          }}
        />
      </label>
      <label className="vti-instrument">
        <span>{t.instrumentLabel}</span>
        <select
          value={voice}
          data-tool-input="instrument"
          aria-label={t.instrumentLabel}
          onChange={(event) => setVoice(event.target.value as Voice)}
        >
          {FREE.map((item) => (
            <option key={item} value={item}>{item}</option>
          ))}
        </select>
      </label>
      <label className="vti-sensitivity">
        <span>{t.sensitivityLabel}</span>
        <input
          ref={sensitivityRef}
          type="number"
          min={1}
          max={5}
          step={1}
          value={sensitivity}
          data-tool-input="sensitivity"
          aria-label={t.sensitivityLabel}
          onChange={(event) => setSensitivity(event.target.value)}
        />
      </label>
      <PrimaryAction
        type="button"
        data-jtbd-action=""
        aria-disabled={ready ? undefined : "true"}
        aria-label={ready ? t.start : t.convertAriaNotReady}
        onClick={() => void convert()}
      >
        {stage === "working" ? t.working : ready ? t.convert : t.convertNotReady}
      </PrimaryAction>
      {stage === "error" ? (
        <p role="alert">{error}</p>
      ) : null}
      {stage === "result" ? (
        <div data-tool-output="">
          <svg className="vti-roll" viewBox={`0 0 640 ${roll.height}`} role="img" aria-label={pianoOnly ? t.staffLabel : t.rollLabel}>
            {Array.from({ length: roll.top - low + 1 }, (_, i) => (
              <line key={i} x1="0" x2="640" y1={i * 10 + 5} y2={i * 10 + 5} stroke="#e7e1d6" />
            ))}
            {notes.map((note, i) => (
              <rect
                key={`${note.start}-${note.midi}-${i}`}
                x={(note.start / span) * 620 + 8}
                y={(roll.top - note.midi) * 10 + 2}
                width={Math.max(6, ((note.end - note.start) / span) * 620)}
                height="7"
                rx="2"
                fill={note.uncertain ? "#8a5a2b" : "#c42b22"}
              >
                <title>{`${noteName(note.midi)}${note.uncertain ? " uncertain" : ""}`}</title>
              </rect>
            ))}
          </svg>
          {pianoOnly ? (
            <svg className="vti-staff" viewBox="0 0 640 120" role="img" aria-label={t.staffLabel}>
              {[0, 1, 2, 3, 4].map((line) => (
                <line key={line} x1="24" x2="620" y1={40 + line * 10} y2={40 + line * 10} stroke="#1a2030" />
              ))}
              {notes.map((note, i) => (
                <ellipse
                  key={`${note.start}-${note.midi}-${i}`}
                  cx={(note.start / span) * 560 + 48}
                  cy={staffY(note.midi)}
                  rx="7"
                  ry="5"
                  fill={note.uncertain ? "none" : "#1a2030"}
                  stroke="#1a2030"
                />
              ))}
              <text x="8" y="78" fontSize="28" fill="#1a2030">𝄞</text>
            </svg>
          ) : null}
          <p>
            {t.figureKey} {keyName}. {notes.length} {t.figureNotes.toLowerCase()} on a staff, {notes.filter((note) => note.uncertain).length} {t.uncertainMark}. {formatMessage(t.minutesShort, { m: Math.floor(span / 60), s: String(Math.round(span % 60)).padStart(2, "0") })}. {bpm} BPM. MIDI ready.
          </p>
          <ul className="vti-notes">
            {notes.map((note, i) => (
              <li key={`${note.start}-${note.midi}-${i}`}>
                {noteName(note.midi)}{note.uncertain ? ` ${t.uncertainMark}` : ""}
              </li>
            ))}
          </ul>
          <button type="button" onClick={togglePlay} aria-label={playing ? t.pauseResult : t.playResult}>
            {playing ? t.pauseResult : t.playResult}
          </button>
          <a href={midiHref} download="melody.mid">
            {t.downloadMidi}
          </a>
          <audio ref={audioRef} onEnded={() => setPlaying(false)} />
        </div>
      ) : null}
      <p className="vti-landing">{formatMessage(t.resultLanding, {})}</p>
    </div>
  );
}
