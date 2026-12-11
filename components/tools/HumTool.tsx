"use client";

import { useRef, useState } from "react";
import { Dropzone, Field, Fields, PrimaryAction, ToolFrame } from "@/components/Layout";
import { encodeMidi, downloadBytes } from "@/lib/midi";
import { analyze, noteName, type Analysis, type Note } from "@/lib/pitch";
import { notesFromText } from "@/lib/pitch-text";
import { encodeWav, renderInstrument, type Instrument } from "@/lib/synth";
import { uiStringsFor } from "@/lib/ui-strings";

const strings = uiStringsFor("en");

type Phase = "empty" | "ready" | "working" | "result" | "error";
type Voice = "piano" | "guitar" | "synth-pad";

const VOICES: { value: Voice; label: string; instrument: Instrument }[] = [
  { value: "piano", label: "Piano", instrument: "piano" },
  { value: "guitar", label: "Guitar", instrument: "guitar" },
  { value: "synth-pad", label: "Synth pad", instrument: "synth" },
];

function voiceOf(value: string): Voice {
  return VOICES.some((voice) => voice.value === value) ? (value as Voice) : "piano";
}

export function HumTool({
  id,
  capability,
  pianoOnly = false,
}: {
  id: string;
  capability: string;
  pianoOnly?: boolean;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [phase, setPhase] = useState<Phase>("empty");
  const [file, setFile] = useState<File | null>(null);
  const [instrument, setInstrument] = useState<Voice>("piano");
  const [sensitivity, setSensitivity] = useState("3");
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState("");
  const [error, setError] = useState("");
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [url, setUrl] = useState("");
  const [playing, setPlaying] = useState(false);
  const chosen = voiceOf(instrument);
  const label = VOICES.find((voice) => voice.value === chosen)?.label ?? "Piano";
  const engine = VOICES.find((voice) => voice.value === chosen)?.instrument ?? "piano";
  const frameState = phase === "working" ? "working" : phase === "result" ? "success" : phase === "error" ? "error" : "idle";

  function pick(next: File | null) {
    setFile(next);
    setError("");
    setPhase(next ? "ready" : "empty");
  }

  async function convert() {
    const input = fileRef.current?.files?.[0] ?? file;
    if (!input) {
      setPhase("empty");
      fileRef.current?.focus();
      return;
    }
    setPhase("working");
    setProgress(8);
    setStage(strings.stageListen);
    setError("");
    try {
      const take = await readTake(input, Number(sensitivity) || 3, (value, line) => {
        setProgress(value);
        setStage(line);
      });
      if (!take.notes.length) {
        setError(strings.errorQuiet);
        setPhase("error");
        return;
      }
      setStage(strings.stageRender);
      setProgress(86);
      const samples = renderInstrument(take.notes, engine, Math.max(take.duration, 1));
      const wav = encodeWav(samples);
      const nextUrl = URL.createObjectURL(new Blob([wav], { type: "audio/wav" }));
      if (url) URL.revokeObjectURL(url);
      setUrl(nextUrl);
      setAnalysis(take);
      setProgress(100);
      setStage(strings.stageDone);
      setPhase("result");
    } catch (caught) {
      setError(caught instanceof Error && caught.message === "format" ? strings.errorFormat : strings.errorFailed);
      setPhase("error");
    }
  }

  function downloadMidi() {
    if (!analysis) return;
    downloadBytes(encodeMidi(analysis.notes, analysis.bpm), "hum.mid", "audio/midi");
  }

  async function togglePlay() {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      await audio.play();
      setPlaying(true);
    } else {
      audio.pause();
      setPlaying(false);
    }
  }

  return (
    <div
      data-capability={capability}
      data-operation="tool-spec"
      data-state={frameState}
    >
    <ToolFrame
      id={id}
      state={frameState}
    >
      <Fields>
        <Field label={strings.takeLabel}>
          <Dropzone>
            <label className="vti-drop">
              <span>{strings.takeHint}</span>
              <input
                ref={fileRef}
                type="file"
                accept="audio/*,text/plain,.txt,.mid,.wav,.mp3,.m4a"
                data-tool-input="take"
                onChange={(event) => pick(event.target.files?.[0] ?? null)}
              />
            </label>
          </Dropzone>
        </Field>
        {pianoOnly ? null : (
          <Field label={strings.instrumentLabel}>
            <select
              className="vti-instrument"
              data-tool-input="instrument"
              aria-label={strings.instrumentLabel}
              value={instrument}
              onChange={(event) => setInstrument(voiceOf(event.target.value))}
            >
              {VOICES.map((voice) => (
                <option key={voice.value} value={voice.value}>{voice.label}</option>
              ))}
            </select>
          </Field>
        )}
      </Fields>
      <details className="vti-options">
        <summary>{strings.moreOptions}</summary>
        <Field label={strings.sensitivityLabel} htmlFor={`${id}-sensitivity`}>
          <input
            id={`${id}-sensitivity`}
            className="vti-sensitivity"
            type="number"
            min={1}
            max={5}
            data-tool-input="sensitivity"
            value={sensitivity}
            onChange={(event) => setSensitivity(event.target.value)}
          />
        </Field>
      </details>
      <PrimaryAction
        data-jtbd-action="convert"
        aria-disabled={phase === "empty" ? "true" : undefined}
        onClick={() => { void convert(); }}
      >
        {phase === "working" ? strings.converting : phase === "empty" ? strings.needTake : strings.convert}
      </PrimaryAction>
      {phase === "working" ? (
        <p role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
          {stage} {progress}%
        </p>
      ) : null}
      {phase === "error" ? <p role="alert">{error}</p> : null}
      {phase === "result" && analysis ? (
        <div data-tool-output>
          <Roll notes={analysis.notes} duration={analysis.duration} />
          <p className="vti-staff">
            {strings.staff}: {analysis.notes.map((note) => noteName(note.midi)).join(" ")}
          </p>
          <p>
            {analysis.notes.length} notes. {strings.key} {analysis.key}. {strings.bpm} {Math.round(analysis.bpm)}. {strings.uncertain} {analysis.notes.filter((note) => note.uncertain).length}. {label}.
          </p>
          <audio ref={audioRef} src={url} onEnded={() => setPlaying(false)} onPause={() => setPlaying(false)} onPlay={() => setPlaying(true)} />
          <button type="button" onClick={() => { void togglePlay(); }} aria-label={playing ? strings.pause : strings.play}>
            {playing ? strings.pause : strings.play}
          </button>
          <button type="button" onClick={downloadMidi}>{strings.downloadMidi}</button>
          {url ? <a href={url} download="hum.wav">{strings.downloadWav}</a> : null}
        </div>
      ) : null}
    </ToolFrame>
    </div>
  );
}

function Roll({ notes, duration }: { notes: Note[]; duration: number }) {
  const width = 640;
  const height = 120;
  const span = Math.max(duration, 0.1);
  return (
    <svg className="vti-roll" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Piano roll">
      {notes.map((note, index) => {
        const x = (note.start / span) * width;
        const w = Math.max(3, ((note.end - note.start) / span) * width);
        const y = height - 12 - ((note.midi - 48) / 36) * (height - 24);
        return <rect key={index} x={x} y={y} width={w} height={8} fill={note.uncertain ? "#c42b22" : "#1c2740"} />;
      })}
    </svg>
  );
}

async function readTake(
  file: File,
  sensitivity: number,
  onProgress: (value: number, line: string) => void,
): Promise<Analysis> {
  const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const textLike = looksText(file, head);
  if (textLike) {
    onProgress(40, strings.stageNotes);
    const text = await file.text();
    const parsed = notesFromText(text, sensitivity);
    return { notes: parsed.notes, key: parsed.key, bpm: parsed.bpm, duration: parsed.duration, trace: [] };
  }
  if (!looksAudio(file, head)) throw new Error("format");
  onProgress(30, strings.stageListen);
  const audio = await decodeFile(file);
  onProgress(62, strings.stageNotes);
  const channels = Array.from({ length: audio.numberOfChannels }, (_, index) => audio.getChannelData(index));
  const mixed = mix(channels);
  return analyze(mixed, audio.sampleRate, sensitivity);
}

function looksText(file: File, head: Uint8Array): boolean {
  if (file.type.startsWith("text/") || /\.(txt|csv)$/i.test(file.name)) return true;
  if (head[0] === 0x4d && head[1] === 0x54) return false;
  if (head[0] === 0x52 && head[1] === 0x49) return false;
  if (head[0] === 0xff && (head[1] & 0xe0) === 0xe0) return false;
  if (head[0] === 0x49 && head[1] === 0x44) return false;
  const sample = String.fromCharCode(...head.filter((byte) => byte !== 0));
  return /^[\t\n\r\x20-\x7e]+$/.test(sample);
}

function looksAudio(file: File, head: Uint8Array): boolean {
  if (file.type.startsWith("audio/") || file.type.startsWith("video/")) return true;
  if (head[0] === 0x52 && head[1] === 0x49) return true;
  if (head[0] === 0x49 && head[1] === 0x44) return true;
  if (head[0] === 0xff && (head[1] & 0xe0) === 0xe0) return true;
  if (head[4] === 0x66 && head[5] === 0x74 && head[6] === 0x79 && head[7] === 0x70) return true;
  return /\.(wav|mp3|m4a|aac|ogg|flac|webm)$/i.test(file.name);
}

async function decodeFile(file: File): Promise<AudioBuffer> {
  const ctx = new AudioContext();
  try {
    return await ctx.decodeAudioData(await file.arrayBuffer());
  } finally {
    await ctx.close();
  }
}

function mix(channels: Float32Array[]): Float32Array {
  const length = channels[0]?.length ?? 0;
  const mixed = new Float32Array(length);
  if (!channels.length) return mixed;
  for (let i = 0; i < length; i++) {
    let sum = 0;
    for (const channel of channels) sum += channel[i] ?? 0;
    mixed[i] = sum / channels.length;
  }
  return mixed;
}
