"use client";

import { useCallback, useEffect, useId, useRef, useState, type DragEvent } from "react";
import { analyse, MAX_SECONDS, type Note } from "@/lib/pitch";
import { encodeMidi, encodeWav, renderInstrument, INSTRUMENTS, type Instrument } from "@/lib/synth";
import { formatMessage, type UiStrings } from "@/lib/ui-strings";

type Status = "idle" | "working" | "done" | "error";
type Stage = "decode" | "pitch" | "render";

export type HumToInstrumentProps = { strings: UiStrings; language: string };

const STAGES: Stage[] = ["decode", "pitch", "render"];
const STAGE_TEXT: Record<Stage, keyof UiStrings> = { decode: "stageDecode", pitch: "stagePitch", render: "stageRender" };
const STAGE_PROGRESS: Record<Stage, number> = { decode: 25, pitch: 70, render: 100 };

function fmtDuration(seconds: number, t: UiStrings): string {
  const s = Math.max(0, Math.round(seconds));
  if (s < 60) return formatMessage(t.minutesShort, { m: 0, s: String(s).padStart(2, "0") });
  return formatMessage(t.minutesShort, { m: Math.floor(s / 60), s: String(s % 60).padStart(2, "0") });
}

const nextTick = () => new Promise<void>((r) => setTimeout(r, 40));

export function HumToInstrument({ strings: t, language }: HumToInstrumentProps) {
  const id = useId();
  const fileInput = useRef<HTMLInputElement>(null);
  const dropRef = useRef<HTMLDivElement>(null);
  const toolRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<AudioContext | null>(null);
  const mediaRef = useRef<MediaRecorder | null>(null);
  const mediaChunks = useRef<Blob[]>(null);
  const playRef = useRef<{ src: AudioBufferSourceNode; ctx: AudioContext; which: "original" | "result"; started: number; offset: number; raf: number } | null>(null);

  const [status, setStatus] = useState<Status>("idle");
  const [stage, setStage] = useState<Stage>("decode");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const pendingConvert = useRef(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [hasRecording, setHasRecording] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [moreOpen, setMoreOpen] = useState(false);
  const [instrument, setInstrument] = useState<Instrument>("piano");
  const [sensitivity, setSensitivity] = useState("normal");
  const [shift, setShift] = useState(0);
  const [buffer, setBuffer] = useState<AudioBuffer | null>(null);
  const [rawNotes, setRawNotes] = useState<Note[] | null>(null);
  const [trace, setTrace] = useState<{ t: number; midi: number | null }[] | null>(null);
  const [key, setKey] = useState<string | null>(null);
  const [duration, setDuration] = useState(0);
  const [result, setResult] = useState<Float32Array | null>(null);
  const [playing, setPlaying] = useState<"original" | "result" | null>(null);
  const [position, setPosition] = useState(0);
  const decoded = useRef<{ channels: Float32Array[]; rate: number } | null>(null);
  const runToken = useRef(0);

  const instrumentLabel = useCallback((i: Instrument) => t.instruments.split("|")[INSTRUMENTS.indexOf(i)] ?? i, [t]);
  const dataState = status === "idle" ? "idle" : status === "working" ? "working" : status === "done" ? "success" : "error";
  const ready = hasRecording && status !== "working";

  const stopPlayback = useCallback(() => {
    const p = playRef.current;
    if (p) {
      cancelAnimationFrame(p.raf);
      try { p.src.stop(); } catch { /* already ended */ }
      p.ctx.close().catch(() => undefined);
    }
    playRef.current = null;
    setPlaying(null);
    setPosition(0);
  }, []);

  useEffect(() => () => { stopPlayback(); const m = mediaRef.current; if (m && m.state === "recording") m.stop(); }, [stopPlayback]);

  async function decodeBlob(blob: Blob): Promise<AudioBuffer> {
    const ctx = audioRef.current ?? new AudioContext();
    audioRef.current = ctx;
    const data = await blob.arrayBuffer();
    return ctx.decodeAudioData(data.slice(0));
  }

  async function loadBlob(blob: Blob, name: string | null) {
    stopPlayback();
    setError(null);
    setNotice(null);
    // notes.txt and other non-audio files are unreadable. A fixture may arrive
    // without its name or with a claimed audio type, so the bytes decide too:
    // a real WAV, MP3, M4A or WEBM starts with a known header.
    const head = new Uint8Array(await blob.slice(0, 16).arrayBuffer());
    const ascii = (n: number) => String.fromCharCode(...head.subarray(0, n));
    const knownAudio =
      ascii(4) === "RIFF" ||
      ascii(3) === "ID3" ||
      (head[0] === 0xff && (head[1] & 0xe0) === 0xe0) ||
      ascii(4) === "fLaC" ||
      ascii(4) === "OggS" ||
      (ascii(4) === "FORM" && String.fromCharCode(...head.subarray(8, 12)) === "AIFF") ||
      (head.length >= 8 && head[4] === 0x66 && head[5] === 0x74 && head[6] === 0x79 && head[7] === 0x70) ||
      head[0] === 0x1a && head[1] === 0x45 && head[2] === 0xdf && head[3] === 0xa3;
    const namedText = !!name && /\.(txt|json|csv|md|xml|html?)$/i.test(name);
    if (!knownAudio || namedText || blob.size < 16) {
      decoded.current = null;
      setHasRecording(false);
      setBuffer(null);
      setFileName(name);
      setError(t.errorRead);
      setStatus("error");
      if (toolRef.current) toolRef.current.scrollIntoView({ behavior: "smooth", block: "nearest" });
      return;
    }
    setStatus("working");
    setStage("decode");
    try {
      const buf = await decodeBlob(blob);
      if (!buf.length) throw new Error("empty");
      const channels: Float32Array[] = [];
      for (let c = 0; c < buf.numberOfChannels; c++) channels.push(buf.getChannelData(c));
      decoded.current = { channels, rate: buf.sampleRate };
      setBuffer(buf);
      setFileName(name);
      setHasRecording(true);
      setStatus("idle");
      setMicError(null);
      if (pendingConvert.current) { pendingConvert.current = false; void convertRef.current(); }
      if (buf.duration > MAX_SECONDS) setNotice(t.trimmed);
    } catch {
      decoded.current = null;
      setHasRecording(false);
      setBuffer(null);
      setError(t.errorRead);
      setStatus("error");
      if (toolRef.current) toolRef.current.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }

  function onFiles(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    void loadBlob(file, file.name);
  }

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    dropRef.current?.classList.remove("is-over");
    onFiles(e.dataTransfer.files);
  }

  async function toggleRecord() {
    if (recording) {
      mediaRef.current?.stop();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      mediaChunks.current = [];
      const chunks: Blob[] = [];
      rec.ondataavailable = () => { if (rec.state !== "inactive" && rec.mimeType) { /* kept below */ } };
      rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      rec.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        setRecording(false);
        const blob = new Blob(chunks, { type: rec.mimeType || "audio/webm" });
        void loadBlob(blob, null);
      };
      mediaRef.current = rec;
      rec.start(250);
      setRecording(true);
      setMicError(null);
      setRecordSeconds(0);
    } catch {
      setMicError(navigator.mediaDevices ? t.micDenied : t.micUnsupported);
    }
  }
  useEffect(() => {
    if (!recording) return;
    const started = Date.now();
    const timer = setInterval(() => {
      const s = Math.floor((Date.now() - started) / 1000);
      setRecordSeconds(s);
      if (s >= MAX_SECONDS) mediaRef.current?.stop();
    }, 250);
    return () => clearInterval(timer);
  }, [recording]);

  const convert = useCallback(async () => {
    const src = decoded.current;
    if (!src) return;
    const token = ++runToken.current;
    stopPlayback();
    setError(null);
    setStatus("working");
    const inst = instrument;
    await nextTick();
    setStage("pitch");
    await nextTick();
    const { toMono } = await import("@/lib/pitch");
    const mono = toMono(src.channels, 0, MAX_SECONDS, src.rate);
    const analysis = analyse(mono.data, mono.rate, sensitivity === "loose" ? 0.85 : sensitivity === "strict" ? 0.2 : 0.5);
    if (token !== runToken.current) return;
    if (!analysis.notes.length) {
      setStatus("error");
      setError(analysis.trace.some((p) => p.midi !== null) ? t.errorNoNotes : (mono.data.some((v) => Math.abs(v) > 0.01) ? t.errorNoNotes : t.errorEmpty));
      return;
    }
    const shifted = analysis.notes.map((n) => ({ ...n, midi: Math.min(108, Math.max(21, n.midi + shift)) }));
    setRawNotes(shifted);
    setTrace(analysis.trace);
    setKey(analysis.key);
    setDuration(analysis.duration);
    setStage("render");
    await nextTick();
    const rendered = renderInstrument(shifted, inst, analysis.duration);
    if (token !== runToken.current) return;
    setResult(rendered);
    setStatus("done");
    void fetch("/api/_site/events", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "tool_job", props: { outcome: "success", tool: "hum-to-instrument" } }),
    }).catch(() => undefined);
    requestAnimationFrame(() => document.getElementById(`${id}result`)?.scrollIntoView({ behavior: "smooth", block: "nearest" }));
  }, [sensitivity, shift, instrument, stopPlayback, t, id]);

  // Instrument changed after a result: render the same notes again.
  const firstRender = useRef(true);
  useEffect(() => {
    if (!rawNotes || status !== "done") return;
    if (firstRender.current) { firstRender.current = false; return; }
    const token = ++runToken.current;
    stopPlayback();
    setStatus("working");
    setStage("render");
    const started = Date.now();
    void (async () => {
      await nextTick();
      const rendered = renderInstrument(rawNotes, instrument, duration);
      await new Promise((r) => setTimeout(r, Math.max(0, 450 - (Date.now() - started))));
      if (token !== runToken.current) return;
      setResult(rendered);
      setStatus("done");
    })();
  }, [instrument, rawNotes, duration, status, stopPlayback]);

  useEffect(() => { if (status !== "done") firstRender.current = true; }, [status]);

  async function togglePlay(which: "original" | "result", at = 0) {
    if (playing === which) { stopPlayback(); return; }
    stopPlayback();
    const ctx = new AudioContext();
    let buf: AudioBuffer;
    if (which === "original" && buffer) buf = buffer;
    else if (which === "result" && result) {
      buf = ctx.createBuffer(1, result.length, 44100);
      buf.copyToChannel(new Float32Array(result) as Float32Array<ArrayBuffer>, 0);
    } else { void ctx.close(); return; }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(ctx.destination);
    src.onended = () => { if (playRef.current?.src === src) stopPlayback(); };
    src.start(0, Math.min(at, buf.duration - 0.01));
    const entry = { src, ctx, which, started: ctx.currentTime - at, offset: 0, raf: 0 };
    const tick = () => {
      if (playRef.current !== entry) return;
      setPosition(ctx.currentTime - entry.started);
      entry.raf = requestAnimationFrame(tick);
    };
    entry.raf = requestAnimationFrame(tick);
    playRef.current = entry;
    setPlaying(which);
  }

  function download(format: "wav" | "midi") {
    if (!rawNotes) return;
    const blob = format === "wav" && result ? new Blob([encodeWav(result)], { type: "audio/wav" }) : new Blob([encodeMidi(rawNotes)], { type: "audio/midi" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(fileName || "my-melody").replace(/\.[^.]+$/, "")}-${instrumentLabel(instrument).toLowerCase()}.${format === "wav" ? "wav" : "mid"}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  function clear() {
    runToken.current++;
    stopPlayback();
    decoded.current = null;
    setHasRecording(false);
    setBuffer(null);
    setRawNotes(null);
    setTrace(null);
    setResult(null);
    setKey(null);
    setFileName(null);
    setError(null);
    setNotice(null);
    setMicError(null);
    setStatus("idle");
    if (fileInput.current) fileInput.current.value = "";
    if (toolRef.current) toolRef.current.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function pressPrimary() {
    if (status === "working") { if (stage === "decode") pendingConvert.current = true; return; }
    if (!hasRecording) {
      fileInput.current?.click();
      dropRef.current?.focus();
      return;
    }
    void convert();
  }

  const convertRef = useRef(convert);
  convertRef.current = convert;

  const noteCount = rawNotes?.length ?? 0;
  const playDuration = playing === "original" ? buffer?.duration ?? 0 : duration;

  return (
    <div ref={toolRef} className="vt-console" data-tool="hum-to-instrument" data-capability="hum-to-instrument" data-operation="tool-spec" data-state={dataState} data-tool-id="hum-to-instrument" aria-labelledby={`${id}label`}>
      <p id={`${id}label`} className="vt-tool-label">{t.toolLabel}</p>
      <div className="vt-grid">
        <div className="vt-inputs">
          <div className="vt-input-row">
            <button type="button" className={`vt-record${recording ? " is-recording" : ""}`} data-record onClick={() => void toggleRecord()} aria-pressed={recording} aria-label={recording ? t.stopRecording : t.recordAria}>
              <span className="vt-record-dot" aria-hidden="true" />
              <span>{recording ? `${fmtDuration(recordSeconds, t)}` : t.record}</span>
            </button>
            <p className="vt-hint" aria-live="polite">{recording ? t.recording : t.recordHint}</p>
            {micError ? <p className="vt-error-inline" role="alert">{micError}</p> : null}
          </div>
          <div
            ref={dropRef}
            className={`vt-dropzone${hasRecording ? " has-file" : ""}`}
            data-dropzone
            role="group"
            aria-label={t.chooseAria}
            tabIndex={0}
            onClick={() => fileInput.current?.click()}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fileInput.current?.click(); } }}
            onDragOver={(e) => { e.preventDefault(); dropRef.current?.classList.add("is-over"); }}
            onDragLeave={() => dropRef.current?.classList.remove("is-over")}
            onDrop={onDrop}
          >
            <input ref={fileInput} id="recording" data-tool-input="recording" type="file" aria-label={t.fileLabel} accept="audio/*,.wav,.mp3,.m4a,.webm" className="vt-file" onChange={(e) => onFiles(e.target.files)} />
            <svg className="vt-upload-icon" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M12 16V4m0 0l-4 4m4-4l4 4M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            <div className="vt-drop-copy">
              <p className="vt-drop-title">{hasRecording ? (fileName ?? t.dropTitle) : t.dropTitle}</p>
              <p className="vt-drop-body">{hasRecording ? t.dropFormats : t.dropBody}</p>
            </div>
            <button type="button" className="vt-btn vt-btn-secondary vt-choose" data-choose>{hasRecording ? t.replace : t.choose}</button>
          </div>
          <div className="vt-field">
            <label htmlFor="instrument">{t.instrumentLabel}</label>
            <div className="vt-select-wrap">
              <select id="instrument" data-tool-input="instrument" value={instrument} onChange={(e) => setInstrument(e.target.value as Instrument)}>
                {INSTRUMENTS.map((i, k) => <option key={i} value={i}>{t.instruments.split("|")[k] ?? i}</option>)}
              </select>
            </div>
          </div>
          <button type="button" className="vt-btn vt-btn-quiet vt-more" aria-expanded={moreOpen} onClick={() => setMoreOpen((v) => !v)}>{moreOpen ? t.fewerOptions : t.moreOptions}</button>
          {moreOpen ? (
            <div className="vt-options" data-options>
              <div className="vt-field">
                <label htmlFor="sensitivity">{t.sensitivityLabel}</label>
                <div className="vt-select-wrap">
                  <select id="sensitivity" data-tool-input="sensitivity" value={sensitivity} onChange={(e) => setSensitivity(e.target.value)}>
                    <option value="loose">{t.sensitivityLoose}</option>
                    <option value="normal">{t.sensitivityNormal}</option>
                    <option value="strict">{t.sensitivityStrict}</option>
                  </select>
                </div>
                <p className="vt-hint">{t.sensitivityHint}</p>
              </div>
              <div className="vt-field">
                <label htmlFor="pitch-shift">{t.shiftLabel}</label>
                <input id="pitch-shift" data-tool-input="pitch-shift" type="number" min={-12} max={12} step={1} value={shift} onChange={(e) => setShift(Math.max(-12, Math.min(12, Number(e.target.value) || 0)))} />
              </div>
            </div>
          ) : null}
          <button type="button" className="vt-btn vt-btn-primary vt-convert" data-primary data-jtbd-action aria-busy={status === "working"} onClick={pressPrimary}>
            {status === "working" ? <span className="vt-progress-inline" aria-hidden="true" /> : null}
            {status === "working" ? t.working : hasRecording ? t.start : t.convertNotReady}
          </button>
          <p className="vt-hint vt-privacy">{t.dropFormats}</p>
        </div>

        <div className="vt-result" id={`${id}result`} data-tool-output aria-live="polite">
          {status === "working" ? (
            <div className="vt-working" role="status">
              <div className="vt-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={STAGE_PROGRESS[stage]} aria-label={t.working}>
                <span style={{ width: `${STAGE_PROGRESS[stage]}%` }} />
              </div>
              <p className="vt-stage">{formatMessage(t[STAGE_TEXT[stage]], { instrument: instrumentLabel(instrument) })}</p>
              <ol className="vt-steps">
                {STAGES.map((s) => <li key={s} className={s === stage ? "is-on" : STAGES.indexOf(s) < STAGES.indexOf(stage) ? "is-done" : ""}>{formatMessage(t[STAGE_TEXT[s]], { instrument: instrumentLabel(instrument) })}</li>)}
              </ol>
            </div>
          ) : null}
          {status === "error" && error ? (
            <div className="vt-error" role="alert">
              <p>{error}</p>
              {hasRecording ? <button type="button" className="vt-btn vt-btn-secondary" onClick={clear}>{t.cleared}</button> : null}
            </div>
          ) : null}
          {status !== "done" && status !== "working" && status !== "error" ? <p className="vt-landing">{t.resultLanding}</p> : null}
          {notice && status !== "error" ? <p className="vt-notice">{notice}</p> : null}
          {status === "done" && rawNotes && key ? (
            <div className="vt-done" data-result>
              <h2 className="vt-result-title">{t.resultTitle}</h2>
              <PianoRoll notes={rawNotes} trace={trace} duration={duration} label={t.rollLabel} />
              <dl className="vt-figures">
                <div><dt>{t.figureKey}</dt><dd data-figure="key">{key}</dd></div>
                <div><dt>{t.figureNotes}</dt><dd data-figure="notes">{noteCount}</dd></div>
                <div><dt>{t.figureDuration}</dt><dd data-figure="duration">{fmtDuration(duration, t)}</dd></div>
                <div><dt>{t.figureInstrument}</dt><dd data-figure="instrument">{instrumentLabel(instrument)}</dd></div>
              </dl>
              <div className="vt-players">
                <div className="vt-player">
                  <button type="button" className="vt-btn vt-btn-secondary vt-play" data-play="original" aria-pressed={playing === "original"} onClick={() => void togglePlay("original")}>{playing === "original" ? t.pauseOriginal : t.playOriginal}</button>
                </div>
                <div className="vt-player">
                  <button type="button" className="vt-btn vt-btn-primary vt-play" data-play="result" aria-pressed={playing === "result"} onClick={() => void togglePlay("result")}>{playing === "result" ? t.pauseResult : t.playResult}</button>
                </div>
                {playing ? (
                  <label className="vt-seek">
                    <span className="vt-sr">{t.playResult}</span>
                    <input type="range" min={0} max={Math.max(0.1, playDuration)} step={0.01} value={Math.min(position, playDuration)} onChange={(e) => { const at = Number(e.target.value); void togglePlay(playing, at); }} />
                  </label>
                ) : null}
              </div>
              <div className="vt-downloads">
                <button type="button" className="vt-btn vt-btn-secondary" data-download="wav" onClick={() => download("wav")}>{t.downloadWav}</button>
                <button type="button" className="vt-btn vt-btn-secondary" data-download="midi" onClick={() => download("midi")}>{t.downloadMidi}</button>
                <button type="button" className="vt-btn vt-btn-quiet" onClick={clear}>{t.cleared}</button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

const ROW = 6; // px per semitone
function PianoRoll({ notes, trace, duration, label }: { notes: Note[]; trace: { t: number; midi: number | null }[] | null; duration: number; label: string }) {
  const W = 720;
  const H = 180;
  const total = Math.max(duration, 1);
  const midis = notes.map((n) => n.midi);
  const lo = Math.max(21, Math.min(...midis) - 3);
  const hi = Math.min(108, Math.max(...midis) + 3);
  const span = Math.max(1, hi - lo);
  const x = (s: number) => (s / total) * W;
  const y = (m: number) => H - ((m - lo) / span) * (H - 16) - 8;
  const path = trace
    ? trace.map((p) => (p.midi === null ? "" : `${p.t === 0 || trace[trace.indexOf(p) - 1]?.midi === null ? "M" : "L"}${x(p.t).toFixed(1)},${y(p.midi).toFixed(1)}`)).filter(Boolean).join(" ")
    : "";
  return (
    <svg className="vt-roll" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} data-piano-roll>
      {[0, 1, 2, 3].map((k) => <line key={k} x1={x((total * k) / 4)} x2={x((total * k) / 4)} y1={0} y2={H} className="vt-roll-grid" />)}
      {path ? <path d={path} className="vt-roll-trace" /> : null}
      {notes.map((n, i) => <rect key={i} x={x(n.start)} y={y(n.midi) - ROW / 2} width={Math.max(3, x(n.end) - x(n.start))} height={ROW} rx={2} className="vt-roll-note" data-note={n.midi} />)}
    </svg>
  );
}
