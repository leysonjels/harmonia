<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useMessage } from 'naive-ui';
import { api, apiErrorMessage } from '@/api/client';
import { detectPitchYIN, hzToNote, noteLabel } from '@/lib/pitch';

const router = useRouter();
const route = useRoute();
const message = useMessage();

/** Visible MIDI range for the pitch track (C3..C5). */
const MIDI_LOW = 48;
const MIDI_HIGH = 72;
const NOTE_LINES = Array.from({ length: MIDI_HIGH - MIDI_LOW + 1 }, (_, i) => MIDI_HIGH - i);

const sessionId = ref<string | null>(null);
const exerciseId = (route.query.exercise as string) || null;
const isRecording = ref(false);
const lastHz = ref(0);
const lastClarity = ref(0);
const lastMidiFloat = ref<number | null>(null);
const lastNote = ref<string>('—');
const lastCents = ref<number>(0);

const samplePitches: number[] = [];
const sampleCents: number[] = [];
let observedMinHz = Infinity;
let observedMaxHz = 0;

let audioCtx: AudioContext | null = null;
let mediaStream: MediaStream | null = null;
let analyser: AnalyserNode | null = null;
let source: MediaStreamAudioSourceNode | null = null;
let rafId = 0;
let buffer: Float32Array<ArrayBuffer> | null = null;
let startedAt = 0;

const elapsed = ref(0);
let elapsedTimer = 0;

const tuneClass = computed(() => {
  const c = Math.abs(lastCents.value);
  if (lastClarity.value < 0.4) return '';
  if (c < 15) return 'in-tune';
  if (lastCents.value < 0) return 'flat';
  return 'sharp';
});

const dotTop = computed(() => {
  if (lastMidiFloat.value === null) return '50%';
  const m = Math.max(MIDI_LOW, Math.min(MIDI_HIGH, lastMidiFloat.value));
  const pct = ((MIDI_HIGH - m) / (MIDI_HIGH - MIDI_LOW)) * 100;
  return `${pct}%`;
});

async function startSession() {
  try {
    const { data } = await api.post<{ sessionId: string }>('/sessions/start', {
      mode: exerciseId ? 'exercise' : 'live',
      exerciseId: exerciseId ?? undefined,
      deviceType: 'Mobile',
      deviceInfo: navigator.userAgent.slice(0, 200),
    });
    sessionId.value = data.sessionId;
  } catch (err) {
    message.error(`Could not start session: ${apiErrorMessage(err)}`);
    throw err;
  }
}

async function startMic() {
  try {
    mediaStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
    });
  } catch (err) {
    message.error('Microphone permission denied or unavailable.');
    throw err;
  }
  const Ctx = (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext) as typeof AudioContext;
  audioCtx = new Ctx();
  if (audioCtx.state === 'suspended') await audioCtx.resume();
  source = audioCtx.createMediaStreamSource(mediaStream);
  analyser = audioCtx.createAnalyser();
  analyser.fftSize = 2048;
  source.connect(analyser);
  buffer = new Float32Array(new ArrayBuffer(analyser.fftSize * 4));
  loop();
}

function loop() {
  if (!analyser || !audioCtx || !buffer) return;
  analyser.getFloatTimeDomainData(buffer);
  const r = detectPitchYIN(buffer, audioCtx.sampleRate);
  if (r && r.clarity > 0.5) {
    lastHz.value = r.hz;
    lastClarity.value = r.clarity;
    const n = hzToNote(r.hz);
    lastMidiFloat.value = n.midi + n.cents / 100;
    lastNote.value = `${n.name}${n.octave}`;
    lastCents.value = Math.round(n.cents);
    samplePitches.push(r.hz);
    sampleCents.push(n.cents);
    if (r.hz < observedMinHz) observedMinHz = r.hz;
    if (r.hz > observedMaxHz) observedMaxHz = r.hz;
  } else {
    lastClarity.value = 0;
  }
  rafId = requestAnimationFrame(loop);
}

function stopMic() {
  cancelAnimationFrame(rafId);
  source?.disconnect();
  analyser?.disconnect();
  mediaStream?.getTracks().forEach((t) => t.stop());
  audioCtx?.close().catch(() => undefined);
  mediaStream = null;
  source = null;
  analyser = null;
  audioCtx = null;
  buffer = null;
}

async function onStart() {
  await startSession();
  await startMic();
  isRecording.value = true;
  startedAt = performance.now();
  samplePitches.length = 0;
  sampleCents.length = 0;
  observedMinHz = Infinity;
  observedMaxHz = 0;
  elapsed.value = 0;
  elapsedTimer = window.setInterval(() => {
    elapsed.value = Math.floor((performance.now() - startedAt) / 1000);
  }, 250);
}

function computeMetrics() {
  if (samplePitches.length === 0) {
    return {
      pitchAccuracy: 0,
      meanCentsError: 0,
      stabilityScore: 0,
      toneQuality: 50,
      rangeMinHz: 0,
      rangeMaxHz: 0,
    };
  }
  const absCents = sampleCents.map((c) => Math.abs(c));
  const meanCentsError = absCents.reduce((a, b) => a + b, 0) / absCents.length;
  const inTune = absCents.filter((c) => c < 25).length / absCents.length;
  const pitchAccuracy = inTune * 100;

  const mean = samplePitches.reduce((a, b) => a + b, 0) / samplePitches.length;
  const variance =
    samplePitches.reduce((a, b) => a + (b - mean) * (b - mean), 0) / samplePitches.length;
  const stdDev = Math.sqrt(variance);
  const stabilityScore = Math.max(0, Math.min(100, 100 - (stdDev / mean) * 400));

  return {
    pitchAccuracy: round2(pitchAccuracy),
    meanCentsError: round2(meanCentsError),
    stabilityScore: round2(stabilityScore),
    toneQuality: round2(60 + pitchAccuracy * 0.3),
    rangeMinHz: round2(observedMinHz === Infinity ? 0 : observedMinHz),
    rangeMaxHz: round2(observedMaxHz),
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

async function onStop() {
  if (!sessionId.value) return;
  clearInterval(elapsedTimer);
  stopMic();
  isRecording.value = false;
  const metrics = computeMetrics();
  try {
    const { data } = await api.post<{ sessionId: string; overallScore: number }>(
      `/sessions/${sessionId.value}/finish`,
      { metrics, status: 'completed' },
    );
    message.success(`Session saved · score ${data.overallScore}%`);
    router.replace({ name: 'session-result', params: { id: data.sessionId } });
  } catch (err) {
    message.error(apiErrorMessage(err));
  }
}

async function onAbandon() {
  if (!sessionId.value) {
    router.back();
    return;
  }
  clearInterval(elapsedTimer);
  stopMic();
  isRecording.value = false;
  try {
    await api.post(`/sessions/${sessionId.value}/finish`, {
      metrics: computeMetrics(),
      status: 'abandoned',
    });
  } catch {
    /* silent */
  }
  router.back();
}

function formatTime(s: number): string {
  const m = Math.floor(s / 60).toString().padStart(2, '0');
  const sec = (s % 60).toString().padStart(2, '0');
  return `${m}:${sec}`;
}

watch(
  () => isRecording.value,
  (v) => {
    if (!v) clearInterval(elapsedTimer);
  },
);

onBeforeUnmount(() => {
  clearInterval(elapsedTimer);
  stopMic();
});
</script>

<template>
  <div class="px-5 pt-12 pb-6 space-y-4">
    <header class="flex items-center justify-between">
      <button class="text-slate-500" @click="router.back()">← Back</button>
      <div class="text-sm font-mono text-slate-700">{{ formatTime(elapsed) }}</div>
    </header>

    <div>
      <h1 class="font-display text-2xl font-bold text-slate-900">Live Practice</h1>
      <p class="text-sm text-slate-500">Sing into your mic — we'll show your pitch in real time.</p>
    </div>

    <div class="pitch-track">
      <div
        v-for="midi in NOTE_LINES"
        :key="midi"
        class="note-line"
        :style="{ top: ((MIDI_HIGH - midi) / (MIDI_HIGH - MIDI_LOW)) * 100 + '%' }"
      >{{ noteLabel(midi) }}</div>
      <div
        v-if="lastMidiFloat !== null && isRecording"
        class="pitch-dot"
        :class="tuneClass"
        :style="{ top: dotTop, left: '50%' }"
      ></div>
    </div>

    <div class="grid grid-cols-3 gap-2">
      <div class="card text-center !p-3">
        <div class="text-[10px] uppercase text-slate-400">Note</div>
        <div class="text-xl font-bold text-slate-900">{{ isRecording ? lastNote : '—' }}</div>
      </div>
      <div class="card text-center !p-3">
        <div class="text-[10px] uppercase text-slate-400">Cents</div>
        <div class="text-xl font-bold" :class="tuneClass === 'in-tune' ? 'text-green-600' : tuneClass === 'flat' ? 'text-orange-600' : tuneClass === 'sharp' ? 'text-pink-600' : 'text-slate-900'">
          {{ isRecording && lastClarity > 0.4 ? (lastCents > 0 ? '+' : '') + lastCents : '—' }}
        </div>
      </div>
      <div class="card text-center !p-3">
        <div class="text-[10px] uppercase text-slate-400">Hz</div>
        <div class="text-xl font-bold text-slate-900">{{ isRecording && lastClarity > 0.4 ? lastHz.toFixed(1) : '—' }}</div>
      </div>
    </div>

    <div v-if="!isRecording" class="pt-2">
      <button class="btn-primary w-full !py-4 text-lg" @click="onStart">
        Start practice
      </button>
      <p class="text-xs text-slate-400 text-center mt-3">
        Find a quiet space. Hold a comfortable pitch on "ah".
      </p>
    </div>

    <div v-else class="pt-2 grid grid-cols-2 gap-2">
      <button class="btn-ghost" @click="onAbandon">Cancel</button>
      <button class="btn-danger" @click="onStop">Finish</button>
    </div>
  </div>
</template>
