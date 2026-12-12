// The words the site's own code writes, in every language the site serves.
//
// Page copy lives in content/*.json. Everything else a visitor reads comes
// from here: a tool's labels, buttons, placeholders, progress and result
// states, error messages and their fixes, aria-labels, the header's and the
// footer's own words. A component never writes a sentence inline.

/** Every string the site's code uses, in the primary language. */
const primary = {
  menu: "Menu",
  close: "Close",
  skip: "Skip to content",
  siteNav: "Site",
  headerCta: "Convert a melody",
  faqTitle: "Questions",
  fileLabel: "Choose an audio file",
  closingAction: "Convert your melody now",
  closingTitle: "Try it on your own melody",
  onThisPage: "On this page",
  freePlan: "Free",
  freeNote: "No account needed. Recordings up to 60 seconds, converted in your browser.",
  billedMonthly: "Billed monthly",
  choosePlan: "Choose this plan",
  comingSoon: "Coming soon. The converter is free to use today; nothing is for sale yet.",
  offerTerms: "Cancel any time from your account before the next renewal. No further charge is made, and what you paid for stays available until the end of the period already paid. Within 14 days of a charge, if you have not used the paid allowance that charge covers, ask through the contact page for a full refund of that charge. A period or allowance already used is not refunded, except where the law requires it.",
  resultsWeek: "{n} real conversions in the last 7 days.",
  buyEntry: "Get Plus for {price} the first month",
  buyPlan: "Buy {plan}",
  billedYearly: "Billed {amount} a year",
  aboutPictureAlt: "A person humming into a laptop microphone while the converted notes appear on screen",
  formTitle: "Send a message",
  formName: "Your name",
  formEmail: "Email for the reply",
  formMessage: "Your message",
  formHint: "A link or the name of what went wrong helps us answer faster.",
  send: "Send message",
  sending: "Sending",
  sent: "Your message is stored. The reply goes to the email you gave.",
  sendFailed: "The message could not be sent. Try again in a moment.",
  footerNav: "Site links",
  account: "Account",
  toolLabel: "Hum to instrument",
  record: "Record",
  recordAria: "Record from your microphone",
  stopRecording: "Stop recording",
  recording: "Recording",
  recordHint: "Up to 60 seconds. Sing one line at a time.",
  micDenied: "The microphone is blocked. Allow it in your browser, or upload a file instead.",
  micUnsupported: "This browser cannot record from the microphone. Upload a file instead.",
  dropTitle: "Drop a recording here",
  dropBody: "Humming, whistling or singing, with one note at a time",
  choose: "Choose a recording",
  chooseAria: "Choose a recording file",
  replace: "Replace recording",
  dropFormats: "WAV, MP3, M4A or WEBM, up to 60 seconds",
  dropHere: "Drop it to load",
  instrumentLabel: "Instrument",
  instruments: "Piano|Guitar|Strings|Flute|Synth|Drums",
  moreOptions: "More options",
  fewerOptions: "Fewer options",
  sensitivityLabel: "Note sensitivity",
  sensitivityLoose: "Loose",
  sensitivityNormal: "Normal",
  sensitivityStrict: "Strict",
  sensitivityHint: "Higher keeps only the clear notes; lower keeps the quiet, short ones.",
  sensitivityValue: "Sensitivity {n}",
  shiftDown: "Shift down",
  shiftUp: "Shift up",
  staffLabel: "Notes on a staff",
  noteListLabel: "The notes, one by one",
  uncertainMark: "uncertain",
  errorNotAudio: "That file is not audio. Use a WAV, MP3, M4A or WEBM recording and try again.",
  retry: "Try again",
  shiftLabel: "Transpose",
  shiftSemitones: "{n} semitones",
  convertNotReady: "Add a recording",
  convertAriaNotReady: "Add a recording to convert it",
  start: "Convert this recording",
  working: "Converting",
  stageDecode: "Decoding the recording",
  stagePitch: "Finding the pitches",
  stop: "Cancel",
  resultTitle: "Your melody, played",
  resultLanding: "Your melody appears here, note by note.",
  rollLabel: "Piano roll of the detected notes",
  figureKey: "Key",
  figureNotes: "Notes",
  figureDuration: "Length",
  figureInstrument: "Instrument",
  playOriginal: "Play recording",
  nothingToPlay: "Nothing to play yet. Record or add a take first.",
  pauseOriginal: "Pause recording",
  playResult: "Play result",
  pauseResult: "Pause result",
  downloadWav: "Download WAV",
  downloadMidi: "Download MIDI",
  downloadAria: "Download the result as {format}",
  cleared: "Start another recording",
  clearAria: "Clear the result and start another recording",
  trimmed: "Only the first 60 seconds were converted. Trim the file to convert another part.",
  longFile: "This recording is longer than 60 seconds.",
  errorRead: "We couldn't read this file. Use a WAV, MP3, M4A or WEBM recording.",
  errorNoNotes: "No notes were found. Sing closer to the mic with one note at a time, or raise the note sensitivity.",
  errorFailed: "The conversion did not finish. Try the file again.",
  errorEmpty: "That file has no sound in it. Record or upload a humming of your melody.",
  errorQuiet: "No clear melody was heard. Hum one note at a time, closer to the mic, then try again.",
  errorFormat: "That file is not audio. Use WAV, MP3, M4A, WEBM or a text contour, then try again.",
  takeLabel: "Recording",
  takeHint: "Choose a humming, whistling or sung recording",
  needTake: "Add a recording",
  converting: "Converting",
  convert: "Convert this recording",
  stageListen: "Listening to the take",
  stageNotes: "Writing the notes",
  stageRender: "Rendering the instrument",
  stageDone: "Ready to play",
  staff: "Staff",
  key: "Key",
  bpm: "BPM",
  uncertain: "uncertain",
  play: "Play",
  pause: "Pause",
  loadingAudio: "Preparing the sound engine",
  secondsShort: "{n} s",
  minutesShort: "{m}:{s}",
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

/** Each secondary language, keyed by its locale code ("es", "pt"). */
const translations: Record<string, Partial<UiStrings>> = {
};

/** The strings of one language, the primary text filling any key it lacks. */
export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = translations[code] ?? translations[code.split("-")[0]] ?? {};
  return { ...primary, ...own } as UiStrings;
}

/** Fill "{name}" slots: formatMessage(t.toolErrorTooLarge, { limit: "50 MB" }). */
export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot));
}

/** A number as this language writes it (1,234.5 or 1.234,5). */
export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

/** A price in its own currency, as this language writes it (R$ 29,90, 9,99 €). */
export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language || "en", { style: "currency", currency }).format(amount);
}
