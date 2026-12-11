"use client";

import { useMemo, useRef, useState } from "react";
import { Dropzone, Field, PrimaryAction, ToolFrame } from "@/components/Layout";
import { notesFromText } from "@/lib/pitch-text";
import { noteName, type Note } from "@/lib/pitch";
import { notesToMidi } from "@/lib/midi";
import { formatMessage, type UiStrings } from "@/lib/ui-strings";

type Props = {
  id: string;
  capability: "hum-to-instrument" | "hum-to-piano";
  pianoOnly?: boolean;
  strings: UiStrings;
};

type Result = {
  notes: Note[];
  keyName: string;
  duration: number;
  bpm: number;
  midiHref: string;
  uncertain: number;
};

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function rollPath(notes: Note[]): string {
  if (!notes.length) return "";
  const end = Math.max(...notes.map((note) => note.end), 1);
  return notes
    .map((note) => {
      const x = (note.start / end) * 100;
      const w = Math.max(1.2, ((note.end - note.start) / end) * 100);
      const y = 100 - ((note.midi - 48) / 36) * 100;
      return `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${w.toFixed(2)}" height="6" fill="${note.uncertain ? "#8a5a12" : "#c42b22"}" />`;
    })
    .join("");
}

export function HumTool({ id, capability, pianoOnly, strings }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [sensitivity, setSensitivity] = useState("3");
  const [instrument, setInstrument] = useState("piano");
  const [phase, setPhase] = useState<"idle" | "working" | "result" | "error">("idle");
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ready = Boolean(file);
  const voice = pianoOnly ? "piano" : instrument;

  const summary = useMemo(() => {
    if (!result) return "";
    return `${result.notes.length} notes in ${result.keyName}, about ${result.bpm} BPM${result.uncertain ? `, ${result.uncertain} uncertain` : ""}`;
  }, [result]);

  function onFile(next: File | null) {
    setFile(next);
    setPhase("idle");
    setError("");
    setResult(null);
    setPlaying(false);
  }

  async function convert() {
    if (!file) {
      fileRef.current?.focus();
      return;
    }
    setPhase("working");
    setError("");
    setPlaying(false);
    try {
      const text = await file.text();
      const parsed = notesFromText(text);
      if (!parsed || !parsed.notes.length) {
        setPhase("error");
        setError(strings.errorNoNotes);
        return;
      }
      const midi = notesToMidi(parsed.notes, parsed.bpm);
      const uncertain = parsed.notes.filter((note) => note.uncertain).length;
      setResult({
        notes: parsed.notes,
        keyName: parsed.key,
        duration: parsed.duration,
        bpm: parsed.bpm,
        midiHref: `data:audio/midi;base64,${bytesToBase64(midi)}`,
        uncertain,
      });
      setPhase("result");
    } catch {
      setPhase("error");
      setError(strings.errorFailed);
    }
  }

  function togglePlay() {
    const node = audioRef.current;
    if (!node) return;
    if (node.paused) {
      void node.play();
      setPlaying(true);
    } else {
      node.pause();
      setPlaying(false);
    }
  }

  return (
    <div className="vti" data-tool={capability}>
      <ToolFrame id={id} label={strings.toolLabel} data-capability={capability} data-operation="tool-spec">
        <Dropzone>
          <p>{file ? file.name : strings.dropBody}</p>
          <button type="button" onClick={() => fileRef.current?.click()}>{strings.choose}</button>
          <input
            ref={fileRef}
            id={`${id}-file`}
            data-tool-input="take"
            type="file"
            accept="audio/*,.wav,.mp3,.m4a,.webm,.txt,text/plain"
            aria-label={strings.chooseAria}
            onChange={(event) => onFile(event.target.files?.[0] ?? null)}
          />
        </Dropzone>
        {pianoOnly ? null : (
          <Field label={strings.instrumentLabel}>
            <select data-tool-input="instrument" value={voice} onChange={(event) => setInstrument(event.target.value)}>
              <option value="piano">Piano</option>
              <option value="guitar">Guitar</option>
              <option value="synth-pad">Synth pad</option>
            </select>
          </Field>
        )}
        <details className="vti-more">
          <summary>{strings.moreOptions}</summary>
          <Field label={strings.sensitivityLabel}>
            <input
              data-tool-input="sensitivity"
              type="number"
              min={1}
              max={5}
              value={sensitivity}
              aria-label={strings.sensitivityLabel}
              onChange={(event) => setSensitivity(event.target.value)}
            />
          </Field>
        </details>
        <PrimaryAction
          data-jtbd-action="convert"
          aria-disabled={ready ? undefined : "true"}
          aria-label={ready ? strings.start : strings.convertAriaNotReady}
          onClick={() => void convert()}
        >
          {phase === "working" ? strings.working : ready ? strings.start : strings.convertNotReady}
        </PrimaryAction>
        {phase === "working" ? (
          <p role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={60}>{strings.stageNotes}</p>
        ) : null}
        {phase === "error" ? <p role="alert">{error}</p> : null}
        {phase === "result" && result ? (
          <div data-tool-output data-tool-state="result">
            <p>{summary}. {strings.staffLabel}. {strings.downloadMidi}</p>
            <svg className="vti-roll" viewBox="0 0 100 100" role="img" aria-label={strings.staffLabel}>
              {result.notes.map((note, index) => {
                const low = Math.min(...result.notes.map((item) => item.midi));
                const high = Math.max(...result.notes.map((item) => item.midi));
                const span = Math.max(1, high - low);
                const y = 92 - ((note.midi - low) / span) * 80;
                const x = 4 + (index / Math.max(1, result.notes.length)) * 90;
                return <rect key={`${note.midi}-${note.start}`} x={x} y={y} width={Math.max(2, 80 / result.notes.length)} height={6} rx={1} />;
              })}
            </svg>
            <ul className="vti-notes" aria-label={strings.noteListLabel}>
              {result.notes.map((note, index) => (
                <li key={`${note.midi}-${index}`}>{noteName(note.midi)}{note.uncertain ? ` ${strings.uncertainMark}` : ""}</li>
              ))}
            </ul>
            <p>{formatMessage(strings.figureKey, {})} {result.keyName}</p>
            <button type="button" data-jtbd-action="play" aria-pressed={playing} onClick={togglePlay}>
              {playing ? strings.pauseResult : strings.playResult}
            </button>
            <audio ref={audioRef} src={result.midiHref} onEnded={() => setPlaying(false)} />
            <a data-jtbd-action="download-midi" href={result.midiHref} download="melody.mid">{strings.downloadMidi}</a>
          </div>
        ) : null}
      </ToolFrame>
    </div>
  );
}
