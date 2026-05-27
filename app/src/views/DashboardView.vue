<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { api } from '@/api/client';
import { useAuthStore } from '@/stores/auth';
import type { ProgressSummary, PracticeSession } from '@/api/types';

const router = useRouter();
const auth = useAuthStore();

const summary = ref<ProgressSummary | null>(null);
const recentSessions = ref<PracticeSession[]>([]);
const loading = ref(true);

async function load() {
  loading.value = true;
  try {
    const [{ data: s }, { data: sessions }] = await Promise.all([
      api.get<ProgressSummary>('/progress/summary'),
      api.get<{ sessions: PracticeSession[] }>('/sessions/mine'),
    ]);
    summary.value = s;
    recentSessions.value = sessions.sessions.slice(0, 5);
  } finally {
    loading.value = false;
  }
}

function minutes(seconds: number): string {
  const m = Math.floor(seconds / 60);
  return m < 60 ? `${m} min` : `${(m / 60).toFixed(1)} h`;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

function startLive() {
  router.push({ name: 'practice' });
}

onMounted(load);
</script>

<template>
  <div class="px-5 pt-12 pb-6 space-y-5">
    <header class="flex items-center justify-between">
      <div>
        <div class="text-xs uppercase tracking-wider text-slate-400">Welcome back</div>
        <h1 class="text-2xl font-bold text-slate-900 font-display">{{ auth.user?.firstName }}</h1>
      </div>
      <RouterLink to="/notifications" class="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center">
        <svg viewBox="0 0 24 24" class="w-5 h-5 text-slate-700" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M18 16v-5a6 6 0 0 0-12 0v5l-2 3h16l-2-3Z" />
          <path d="M10 21a2 2 0 0 0 4 0" />
        </svg>
      </RouterLink>
    </header>

    <div v-if="loading" class="card animate-pulse h-32"></div>

    <section v-else class="card bg-gradient-to-br from-brand-600 to-brand-800 !border-0 text-white !p-5 space-y-3">
      <div class="flex items-center justify-between">
        <div>
          <div class="text-xs uppercase tracking-wider opacity-80">Daily streak</div>
          <div class="text-3xl font-bold font-display">{{ summary?.streakDays ?? 0 }} days</div>
        </div>
        <div class="text-right">
          <div class="text-xs opacity-80">Avg score</div>
          <div class="text-2xl font-bold">{{ Math.round(Number(summary?.totals.avg_score ?? 0)) }}%</div>
        </div>
      </div>
      <div class="text-sm opacity-90">
        {{ summary?.totals.total_sessions ?? 0 }} sessions · {{ minutes(Number(summary?.totals.total_seconds ?? 0)) }} practiced
      </div>
    </section>

    <section class="grid grid-cols-2 gap-3">
      <button class="card !p-5 text-left active:scale-95 transition-transform" @click="startLive">
        <div class="w-10 h-10 rounded-xl bg-accent-500 text-white flex items-center justify-center font-bold">▶</div>
        <div class="font-semibold mt-3">Start Live Practice</div>
        <div class="text-xs text-slate-500">Real-time pitch tracking</div>
      </button>
      <RouterLink to="/exercises" class="card !p-5 active:scale-95 transition-transform">
        <div class="w-10 h-10 rounded-xl bg-brand-500 text-white flex items-center justify-center font-bold">♬</div>
        <div class="font-semibold mt-3">Exercises</div>
        <div class="text-xs text-slate-500">Browse structured drills</div>
      </RouterLink>
    </section>

    <section>
      <div class="flex items-center justify-between mb-3">
        <h2 class="font-semibold text-slate-900">Recent sessions</h2>
        <RouterLink to="/progress" class="text-xs text-brand-600 font-semibold">View all</RouterLink>
      </div>
      <div v-if="recentSessions.length === 0" class="card text-center text-slate-500 text-sm py-8">
        No sessions yet. Start your first practice.
      </div>
      <ul v-else class="space-y-2">
        <li v-for="s in recentSessions" :key="s.session_id" class="card flex items-center justify-between !p-3">
          <div>
            <div class="font-medium text-sm text-slate-900">
              {{ s.exercise_name || (s.mode === 'live' ? 'Live practice' : 'Exercise') }}
            </div>
            <div class="text-xs text-slate-500">{{ formatDate(s.start_time) }}</div>
          </div>
          <div class="text-right">
            <div class="text-lg font-bold text-brand-700">{{ s.overall_score !== null ? Math.round(Number(s.overall_score)) + '%' : '—' }}</div>
            <div class="text-[10px] text-slate-400 uppercase">{{ s.completion_status }}</div>
          </div>
        </li>
      </ul>
    </section>
  </div>
</template>
