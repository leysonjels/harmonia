/**
 * YIN pitch detection algorithm.
 *
 * Reference: "YIN, a fundamental frequency estimator for speech and music"
 * — de Cheveigné & Kawahara, 2002.
 *
 * Steps implemented:
 *   1. Difference function d(tau)
 *   2. Cumulative mean normalized difference function CMND
 *   3. Absolute threshold detection
 *   4. Parabolic interpolation around the minimum for sub-sample accuracy
 *
 * Returns the fundamental frequency in Hz, or null when no pitch is detected
 * (silence, noise, or non-periodic signal).
 */

export interface PitchResult {
  hz: number;
  /** Confidence proxy in [0, 1] — higher is better. */
  clarity: number;
}

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export function detectPitchYIN(
  buffer: Float32Array<ArrayBuffer>,
  sampleRate: number,
  threshold = 0.15,
): PitchResult | null {
  const bufSize = buffer.length;
  const halfSize = Math.floor(bufSize / 2);

  // RMS-based silence gate: ignore very quiet input.
  let rms = 0;
  for (let i = 0; i < bufSize; i++) rms += buffer[i] * buffer[i];
  rms = Math.sqrt(rms / bufSize);
  if (rms < 0.005) return null;

  const yinBuffer = new Float32Array(halfSize);

  // Step 1: Difference function.
  for (let tau = 0; tau < halfSize; tau++) {
    let sum = 0;
    for (let i = 0; i < halfSize; i++) {
      const delta = buffer[i] - buffer[i + tau];
      sum += delta * delta;
    }
    yinBuffer[tau] = sum;
  }

  // Step 2: Cumulative mean normalized difference.
  yinBuffer[0] = 1;
  let runningSum = 0;
  for (let tau = 1; tau < halfSize; tau++) {
    runningSum += yinBuffer[tau];
    yinBuffer[tau] = (yinBuffer[tau] * tau) / runningSum;
  }

  // Step 3: Absolute threshold — find first tau below threshold,
  // then descend to its local minimum.
  let tauEstimate = -1;
  const minTau = Math.floor(sampleRate / 1100); // ~1100 Hz upper bound
  const maxTau = Math.floor(sampleRate / 65);   // ~65 Hz lower bound
  for (let tau = minTau; tau < Math.min(maxTau, halfSize); tau++) {
    if (yinBuffer[tau] < threshold) {
      while (tau + 1 < halfSize && yinBuffer[tau + 1] < yinBuffer[tau]) tau++;
      tauEstimate = tau;
      break;
    }
  }
  if (tauEstimate === -1) return null;

  // Step 4: Parabolic interpolation for sub-sample accuracy.
  let betterTau = tauEstimate;
  const x0 = tauEstimate - 1;
  const x2 = tauEstimate + 1;
  if (x0 >= 0 && x2 < halfSize) {
    const s0 = yinBuffer[x0];
    const s1 = yinBuffer[tauEstimate];
    const s2 = yinBuffer[x2];
    const denom = 2 * (2 * s1 - s2 - s0);
    if (denom !== 0) betterTau = tauEstimate + (s2 - s0) / denom;
  }

  const hz = sampleRate / betterTau;
  const clarity = Math.max(0, Math.min(1, 1 - yinBuffer[tauEstimate]));
  return { hz, clarity };
}

/** Convert frequency in Hz to (note name, octave, cents deviation from that note). */
export function hzToNote(hz: number): {
  midi: number;
  name: string;
  octave: number;
  cents: number;
} {
  // MIDI 69 = A4 = 440 Hz
  const midiFloat = 69 + 12 * Math.log2(hz / 440);
  const midi = Math.round(midiFloat);
  const cents = (midiFloat - midi) * 100;
  const name = NOTE_NAMES[((midi % 12) + 12) % 12];
  const octave = Math.floor(midi / 12) - 1;
  return { midi, name, octave, cents };
}

export function noteNameToHz(name: string, octave: number): number {
  const idx = NOTE_NAMES.indexOf(name);
  if (idx === -1) return 0;
  const midi = (octave + 1) * 12 + idx;
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function parseNote(label: string): { name: string; octave: number } | null {
  const m = /^([A-G]#?)(-?\d+)$/.exec(label.trim());
  if (!m) return null;
  return { name: m[1], octave: parseInt(m[2], 10) };
}

export function noteLabel(midi: number): string {
  const idx = ((midi % 12) + 12) % 12;
  const octave = Math.floor(midi / 12) - 1;
  return `${NOTE_NAMES[idx]}${octave}`;
}
