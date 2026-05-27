<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { api } from '@/api/client';
import type { SessionDetail } from '@/api/types';
import MetricTile from '@/components/MetricTile.vue';

const route = useRoute();
const router = useRouter();
const detail = ref<SessionDetail | null>(null);
const loading = ref(true);

async function load() {
  const id = route.params.id as string;
  loading.value = true;
  try {
    const { data } = await api.get<SessionDetail>(`/sessions/${id}`);
    detail.value = data;
  } finally {
    loading.value = false;
  }
}

const score = computed(() => Math.round(Number(detail.value?.session.overall_score ?? 0)));
const ringColor = computed(() => (score.value >= 80 ? '#16a34a' : score.value >= 60 ? '#3a5cff' : '#f97316'));
const metric = computed(() => detail.value?.metrics[0]);

onMounted(load);
</script>

<template>
  <div class="px-5 pt-12 pb-6 space-y-4">
    <button class="text-slate-500" @click="router.replace('/dashboard')">← Done</button>

    <div v-if="loading" class="card animate-pulse h-64"></div>

    <template v-else-if="detail">
      <div class="text-center space-y-2 pt-4">
        <div
          class="score-ring inline-block w-40 h-40 relative"
          :style="{ '--ring-color': ringColor, '--ring-pct': score } as Record<string, string | number>"
        >
          <div class="absolute inset-3 bg-white rounded-full flex flex-col items-center justify-center">
            <div class="text-4xl font-bold font-display" :style="{ color: ringColor }">
              {{ score }}<span class="text-xl">%</span>
            </div>
            <div class="text-xs text-slate-500 uppercase">Overall</div>
          </div>
        </div>
        <h1 class="font-display text-xl font-bold text-slate-900">
          {{ detail.session.exercise_name || (detail.session.mode === 'live' ? 'Live practice' : 'Exercise') }}
        </h1>
        <div class="text-sm text-slate-500">{{ detail.session.duration_seconds }}s · {{ detail.session.completion_status }}</div>
      </div>

      <section v-if="metric" class="grid grid-cols-2 gap-2">
        <MetricTile label="Pitch accuracy" :value="metric.pitch_accuracy" suffix="%" />
        <MetricTile label="Cents error (avg)" :value="metric.mean_cents_error" />
        <MetricTile label="Stability" :value="metric.stability_score" suffix="%" />
        <MetricTile label="Tone quality" :value="metric.tone_quality" suffix="%" />
        <MetricTile label="Range min" :value="metric.range_min_hz" suffix=" Hz" />
        <MetricTile label="Range max" :value="metric.range_max_hz" suffix=" Hz" />
      </section>

      <section v-if="detail.feedback" class="card space-y-2">
        <div class="text-xs uppercase font-bold text-brand-700">Feedback</div>
        <p class="text-sm whitespace-pre-line">{{ detail.feedback.feedback_text }}</p>
        <div v-if="detail.feedback.strengths" class="text-xs text-emerald-700">
          <strong>Strengths:</strong> {{ detail.feedback.strengths }}
        </div>
        <div v-if="detail.feedback.areas_for_improvement" class="text-xs text-amber-700">
          <strong>Focus on:</strong> {{ detail.feedback.areas_for_improvement }}
        </div>
        <div v-if="detail.feedback.recommended_exercises" class="text-xs text-slate-600">
          <strong>Try next:</strong> {{ detail.feedback.recommended_exercises }}
        </div>
      </section>

      <div class="grid grid-cols-2 gap-2">
        <button class="btn-ghost" @click="router.replace('/progress')">View progress</button>
        <button class="btn-primary" @click="router.replace('/practice')">Practice again</button>
      </div>
    </template>
  </div>
</template>
