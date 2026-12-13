"use client";

import { useEffect, useRef, useState } from "react";
import { Dropzone, Field, Fields, PrimaryAction, ToolFrame } from "@/components/Layout";
import { encodeMidi, downloadBytes } from "@/lib/midi";
import { analyze, noteName, type Analysis, type Note } from "@/lib/pitch";
import { notesFromText } from "@/lib/pitch-text";
import { track } from "@/lib/shipsite-events";
import { encodeWav, renderInstrument, type Instrument } from "@/lib/synth";
import { uiStringsFor } from "@/lib/ui-strings";

const strings = uiStringsFor("en");

type Phase = "empty" | "ready" | "working" | "result" | "error";
type Voice = "piano" | "guitar" | "bass" | "synth-pad";

const VOICES: { value: Voice; label: string; instrument: Instrument }[] = [
  { value: "piano", label: "Piano", instrument: "piano" },
  { value: "guitar", label: "Guitar", instrument: "guitar" },
  { value: "bass", label: "Bass", instrument: "bass" },
  { value: "synth-pad", label: "Synth pad", instrument: "synth" },
];

function voiceOf(value: string): Voice {
  return VOICES.some((voice) => voice.value === value) ? (value as Voice) : "piano";
}

function voiceChoices(instruments?: { value: string; label: string }[]) {
  if (!instruments?.length) return VOICES;
  const chosen = instruments.flatMap((item) => {
    const voice = VOICES.find((entry) => entry.value === item.value);
    return voice ? [{ ...voice, label: item.label }] : [];
  });
  return chosen.length ? chosen : VOICES;
}

export function HumTool({
  id,
  capability,
  pianoOnly = false,
  instruments,
}: {
  id: string;
  capability: string;
  pianoOnly?: boolean;
  instruments?: { value: string; label: string }[];
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const sourceRef = useRef<HTMLAudioElement>(null);
  const heardRef = useRef<AudioContext | null>(null);
  const heardSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const heardFileRef = useRef<File | null>(null);
  const resultSamplesRef = useRef<Float32Array | null>(null);
  const sourceSamplesRef = useRef<Float32Array | null>(null);
  const playNodesRef = useRef<{ ctx: AudioContext; source: AudioBufferSourceNode; kind: "result" | "recording" } | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const [phase, setPhase] = useState<Phase>("empty");
  const [file, setFile] = useState<File | null>(null);
  const [sourceUrl, setSourceUrl] = useState("");
  const [recording, setRecording] = useState(false);
  const voices = voiceChoices(instruments);
  const [instrument, setInstrument] = useState<Voice>("piano");
  const [sensitivity, setSensitivity] = useState("3");
  const [shift, setShift] = useState(0);
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState("");
  const [error, setError] = useState("");
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [url, setUrl] = useState("");
  const [playing, setPlaying] = useState(false);
  const [playingSource, setPlayingSource] = useState(false);
  const [trimmed, setTrimmed] = useState(false);
  const chosen = voiceOf(instrument);
  const label = voices.find((voice) => voice.value === chosen)?.label ?? "Piano";
  const engine = voices.find((voice) => voice.value === chosen)?.instrument ?? "piano";
  const frameState = phase === "working" ? "working" : phase === "result" ? "success" : phase === "error" ? "error" : "idle";

  function pick(next: File | null) {
    setFile(next);
    setError("");
    setPhase(next ? "ready" : "empty");
    sourceSamplesRef.current = null;
    if (sourceUrl) URL.revokeObjectURL(sourceUrl);
    setSourceUrl(next ? URL.createObjectURL(next) : "");
  }

  async function toggleRecord() {
    if (recording) {
      recorderRef.current?.stop();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError(strings.micUnsupported);
      setPhase("error");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        setRecording(false);
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        pick(new File([blob], "hum.webm", { type: blob.type }));
      };
      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      setError("");
      window.setTimeout(() => {
        if (recorder.state === "recording") recorder.stop();
      }, 60000);
    } catch {
      setError(strings.micDenied);
      setPhase("error");
    }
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
      const shifted = shift === 0 ? take : shiftNotes(take, shift);
      const capped = capTake(shifted, 60);
      setTrimmed(capped.trimmed);
      const samples = renderInstrument(capped.notes, engine, Math.max(capped.duration, 1));
      resultSamplesRef.current = samples;
      const wav = encodeWav(samples);
      const nextUrl = URL.createObjectURL(new Blob([wav], { type: "audio/wav" }));
      if (url) URL.revokeObjectURL(url);
      setUrl(nextUrl);
      setAnalysis(capped);
      setProgress(100);
      setStage(strings.stageDone);
      setPhase("result");
    } catch (caught) {
      setError(caught instanceof Error && caught.message === "format" ? strings.errorFormat : strings.errorFailed);
      setPhase("error");
    }
  }

  function reportExport(format: "midi" | "wav") {
    // The kit's click listener only posts when a visit id already exists. A download
    // still has to land in shipsite_events, so this post carries its own sid.
    const sid = typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID().replace(/-/g, "").slice(0, 16)
      : `s${Date.now().toString(16)}`;
    const event = {
      id: `evt_${sid}`,
      name: "export",
      path: window.location.pathname,
      sid,
      occurred_at: new Date().toISOString(),
      props: { format },
    };
    try {
      void fetch("/api/_site/events", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ events: [event], sid }),
        keepalive: true,
      });
    } catch {
      /* a failed report never blocks the download */
    }
  }

  function downloadMidi() {
    if (!analysis) return;
    downloadBytes(encodeMidi(analysis.notes, analysis.bpm), "hum.mid", "audio/midi");
    reportExport("midi");
  }

  function downloadWav() {
    if (!url) return;
    const link = document.createElement("a");
    link.href = url;
    link.download = "hum.wav";
    link.click();
    reportExport("wav");
  }

  function resetTake() {
    pick(null);
    setAnalysis(null);
    setTrimmed(false);
    setPlaying(false);
    setPlayingSource(false);
    if (url) URL.revokeObjectURL(url);
    setUrl("");
    if (fileRef.current) fileRef.current.value = "";
  }

  function stopHeard() {
    const running = playNodesRef.current;
    playNodesRef.current = null;
    if (running) {
      try { running.source.stop(); } catch { /* already stopped */ }
      running.source.disconnect();
      void running.ctx.close();
    }
    sourceRef.current?.pause();
    if (sourceRef.current) sourceRef.current.currentTime = 0;
    audioRef.current?.pause();
    if (audioRef.current) audioRef.current.currentTime = 0;
    setPlaying(false);
    setPlayingSource(false);
  }

  async function toggleSource() {
    const audio = sourceRef.current;
    if (!audio || !file || !sourceUrl) return;
    if (!audio.paused && !audio.ended) {
      audio.pause();
      setPlayingSource(false);
      return;
    }
    stopHeard();
    audio.currentTime = 0;
    try {
      await audio.play();
      setPlayingSource(true);
    } catch {
      setPlayingSource(false);
    }
  }

  useEffect(() => () => stopHeard(), []);

  async function startHeard(samples: Float32Array, kind: "result" | "recording") {
    stopHeard();
    audioRef.current?.pause();
    sourceRef.current?.pause();
    const Ctx = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    if (ctx.state === "suspended") await ctx.resume();
    const buffer = ctx.createBuffer(1, samples.length, 44100);
    buffer.copyToChannel(new Float32Array(samples), 0);
    const node = ctx.createBufferSource();
    node.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.value = 1;
    node.connect(gain);
    gain.connect(ctx.destination);
    node.onended = () => {
      if (playNodesRef.current?.source === node) {
        playNodesRef.current = null;
        if (kind === "result") setPlaying(false);
        else setPlayingSource(false);
      }
    };
    playNodesRef.current = { ctx, source: node, kind };
    node.start(ctx.currentTime);
    if (kind === "result") setPlaying(true);
    else setPlayingSource(true);
  }

  async function togglePlay() {
    if (playing) {
      stopHeard();
      setPlaying(false);
      return;
    }
    const samples = resultSamplesRef.current;
    if (!samples || samples.length === 0) return;
    setPlayingSource(false);
    await startHeard(samples, "result");
  }

  async function playRecording() {
    if (playingSource) {
      stopHeard();
      setPlayingSource(false);
      return;
    }
    if (!file) return;
    let samples = sourceSamplesRef.current;
    if (!samples || samples.length === 0) {
      const Ctx = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      const decodeCtx = new Ctx();
      try {
        const decoded = await decodeCtx.decodeAudioData((await file.arrayBuffer()).slice(0));
        samples = decoded.getChannelData(0).slice();
        sourceSamplesRef.current = samples;
      } catch {
        samples = null;
      }
      await decodeCtx.close().catch(() => undefined);
    }
    if (!samples || !samples.length) {
      sourceSamplesRef.current = null;
      const audio = sourceRef.current;
      if (audio && sourceUrl) {
        stopHeard();
        audio.currentTime = 0;
        try {
          await audio.play();
          setPlayingSource(true);
          return;
        } catch {
          setPlayingSource(false);
        }
      }
      setError(strings.nothingToPlay);
      return;
    }
    await startHeard(samples, "recording");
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
          <Dropzone
            className="vti-drop"
            file={<input ref={fileRef} type="file" accept="audio/*,text/plain,.txt,.mid,.wav,.mp3,.m4a,.webm" data-tool-input="take" style={{ position: "absolute", width: 1, height: 1, maxWidth: 1, overflow: "hidden", opacity: 0.01, padding: 0, margin: 0, border: 0 }} onChange={(event) => pick(event.target.files?.[0] ?? null)} />}
            choose={strings.needTake}
          >
            <span>{file ? file.name : strings.takeHint}</span>
            <button type="button" className="vti-record" onClick={() => { void toggleRecord(); }} aria-pressed={recording}>
              {recording ? strings.stopRecording : strings.record}
            </button>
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
              {voices.map((voice) => (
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
        <Field label={strings.shiftLabel} htmlFor={`${id}-shift`}>
          <input
            id={`${id}-shift`}
            className="vti-sensitivity"
            type="number"
            min={-12}
            max={12}
            value={shift}
            onChange={(event) => setShift(Number(event.target.value) || 0)}
          />
        </Field>
      </details>
      <div className="vti-pair">
        <div>
          <audio ref={sourceRef} src={sourceUrl || undefined} controls preload="auto" onEnded={() => setPlayingSource(false)} onPause={() => setPlayingSource(false)} onPlay={() => setPlayingSource(true)} />
          <button type="button" onClick={() => { void playRecording(); }} disabled={!file || !sourceUrl} aria-disabled={!file || !sourceUrl} title={!file || !sourceUrl ? strings.nothingToPlay : strings.playOriginal} aria-pressed={playingSource}>
            {playingSource ? strings.pauseOriginal : strings.playOriginal}
          </button>
          {!file || !sourceUrl ? <p role="status">{strings.nothingToPlay}</p> : null}
        </div>
      </div>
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
          {trimmed ? <p>{strings.trimmed}</p> : null}
          <div className="vti-pair">
            <div>
              <audio ref={audioRef} src={url || undefined} controls preload="auto" onEnded={() => setPlaying(false)} onPause={() => setPlaying(false)} onPlay={() => setPlaying(true)} />
              <button type="button" onClick={() => { void togglePlay(); }} disabled={!url} aria-disabled={!url} title={!url ? strings.nothingToPlay : undefined} aria-label={playing ? strings.pauseResult : strings.playResult}>
                {playing ? strings.pauseResult : strings.playResult}
              </button>
              {!url ? <p>{strings.nothingToPlay}</p> : null}
            </div>
          </div>
          <button type="button" data-shipsite-export="midi" onClick={downloadMidi}>{strings.downloadMidi}</button>
          {url ? <button type="button" data-shipsite-export="wav" onClick={downloadWav}>{strings.downloadWav}</button> : null}
          <button type="button" onClick={resetTake}>{strings.cleared}</button>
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
    <svg className="vti-roll" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" role="img" aria-label="Piano roll">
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

function shiftNotes(take: Analysis, semitones: number): Analysis {
  return {
    ...take,
    notes: take.notes.map((note) => ({ ...note, midi: Math.min(127, Math.max(0, note.midi + semitones)) })),
  };
}

function capTake(take: Analysis, seconds: number): Analysis & { trimmed: boolean } {
  const notes = take.notes
    .filter((note) => note.start < seconds)
    .map((note) => ({ ...note, end: Math.min(note.end, seconds) }));
  return {
    ...take,
    notes,
    duration: Math.min(take.duration, seconds),
    trimmed: take.duration > seconds + 0.05 || take.notes.some((note) => note.end > seconds + 0.05),
  };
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
