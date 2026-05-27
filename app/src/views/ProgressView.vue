<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { api } from '@/api/client';
import type { ProgressSummary, PracticeSession } from '@/api/types';

const summary = ref<ProgressSummary | null>(null);
const sessions = ref<PracticeSession[]>([]);
const loading = ref(true);

async function load() {
  loading.value = true;
  try {
    const [{ data: s }, { data: ss }] = await Promise.all([
      api.get<ProgressSummary>('/progress/summary'),
      api.get<{ sessions: PracticeSession[] }>('/sessions/mine'),
    ]);
    summary.value = s;
    sessions.value = ss.sessions;
  } finally {
    loading.value = false;
  }
}

const chartPoints = computed<string>(() => {
  const data = [...sessions.value]
    .filter((s) => s.overall_score !== null)
    .reverse()
    .slice(-20);
  if (data.length === 0) return '';
  const w = 280;
  const h = 80;
  const max = 100;
  const step = data.length > 1 ? w / (data.length - 1) : 0;
  return data
    .map((s, i) => {
      const x = i * step;
      const y = h - (Number(s.overall_score) / max) * h;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
});

function minutes(seconds: number): string {
  const m = Math.floor(seconds / 60);
  return m < 60 ? `${m} min` : `${(m / 60).toFixed(1)} h`;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

onMounted(load);
</script>

<template>
  <div class="px-5 pt-12 pb-6 space-y-5">
    <h1 class="font-display text-2xl font-bold text-slate-900">Progress</h1>

    <div v-if="loading" class="card animate-pulse h-40"></div>

    <template v-else>
      <section class="grid grid-cols-3 gap-2">
        <div class="card text-center !p-3">
          <div class="text-[10px] uppercase text-slate-400">Streak</div>
          <div class="text-2xl font-bold text-brand-700">{{ summary?.streakDays ?? 0 }}</div>
          <div class="text-[10px] text-slate-500">days</div>
        </div>
        <div class="card text-center !p-3">
          <div class="text-[10px] uppercase text-slate-400">Avg score</div>
          <div class="text-2xl font-bold text-brand-700">{{ Math.round(Number(summary?.totals.avg_score ?? 0)) }}%</div>
        </div>
        <div class="card text-center !p-3">
          <div class="text-[10px] uppercase text-slate-400">Practice</div>
          <div class="text-2xl font-bold text-brand-700">{{ minutes(Number(summary?.totals.total_seconds ?? 0)) }}</div>
        </div>
      </section>

      <section class="card">
        <div class="flex items-center justify-between mb-3">
          <h2 class="font-semibold text-slate-900">Score trend</h2>
          <span class="text-xs text-slate-500">last 20 sessions</span>
        </div>
        <svg v-if="chartPoints" viewBox="0 0 280 80" class="w-full h-20">
          <polyline :points="chartPoints" fill="none" stroke="#3a5cff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
        <div v-else class="text-center text-sm text-slate-500 py-6">No data yet — complete a session to see your trend.</div>
      </section>

      <section v-if="summary?.milestones && summary.milestones.length > 0">
        <h2 class="font-semibold text-slate-900 mb-2">Milestones</h2>
        <ul class="space-y-2">
          <li v-for="m in summary.milestones" :key="m.progress_milestone_id" class="card flex items-center gap-3 !p-3">
            <div class="w-9 h-9 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center">★</div>
            <div class="flex-1">
              <div class="font-medium text-sm">{{ m.milestone_type }}</div>
              <div class="text-xs text-slate-500">{{ formatDate(m.achieved_datetime) }}</div>
            </div>
          </li>
        </ul>
      </section>

      <section>
        <h2 class="font-semibold text-slate-900 mb-2">All sessions</h2>
        <ul class="space-y-2">
          <li v-if="sessions.length === 0" class="text-center text-slate-500 text-sm py-6">No sessions yet.</li>
          <li v-for="s in sessions" :key="s.session_id" class="card flex items-center justify-between !p-3">
            <div>
              <div class="font-medium text-sm">{{ s.exercise_name || (s.mode === 'live' ? 'Live practice' : 'Exercise') }}</div>
              <div class="text-xs text-slate-500">{{ formatDate(s.start_time) }} · {{ Math.round(s.duration_seconds / 60) }}m</div>
            </div>
            <div class="text-right">
              <div class="font-bold text-brand-700">{{ s.overall_score !== null ? Math.round(Number(s.overall_score)) + '%' : '—' }}</div>
            </div>
          </li>
        </ul>
      </section>
    </template>
  </div>
</template>
