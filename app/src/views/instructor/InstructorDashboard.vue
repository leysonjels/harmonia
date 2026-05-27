<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { api } from '@/api/client';
import { useAuthStore } from '@/stores/auth';

const auth = useAuthStore();

interface ClassSummary {
  totals: {
    active_students: number;
    completed_sessions: number;
    overall_avg: number;
  };
  roster: Array<{
    user_id: string;
    first_name: string;
    last_name: string;
    email: string;
    sessions: number;
    avg_score: number;
    last_session: string | null;
  }>;
}

const summary = ref<ClassSummary | null>(null);
const loading = ref(true);

async function load() {
  loading.value = true;
  try {
    const { data } = await api.get<ClassSummary>('/progress/instructor/class-summary');
    summary.value = data;
  } finally {
    loading.value = false;
  }
}

const topPerformers = computed(() => (summary.value?.roster ?? []).slice(0, 5));

const recentlyActive = computed(() => {
  const r = [...(summary.value?.roster ?? [])];
  return r
    .filter((s) => s.last_session)
    .sort((a, b) => new Date(b.last_session!).getTime() - new Date(a.last_session!).getTime())
    .slice(0, 5);
});

function formatDate(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

onMounted(load);
</script>

<template>
  <div class="px-5 pt-12 pb-6 space-y-5">
    <header>
      <div class="text-xs uppercase tracking-wider text-slate-400">Instructor</div>
      <h1 class="font-display text-2xl font-bold text-slate-900">{{ auth.user?.firstName }} {{ auth.user?.lastName }}</h1>
    </header>

    <div v-if="loading" class="card animate-pulse h-32"></div>

    <template v-else>
      <section class="card bg-gradient-to-br from-brand-700 to-brand-900 !border-0 text-white !p-5 space-y-2">
        <div class="text-xs uppercase opacity-80">Class average</div>
        <div class="text-4xl font-bold font-display">{{ Math.round(Number(summary?.totals.overall_avg ?? 0)) }}%</div>
        <div class="text-sm opacity-90">
          {{ summary?.totals.active_students ?? 0 }} active students ·
          {{ summary?.totals.completed_sessions ?? 0 }} completed sessions
        </div>
      </section>

      <section class="grid grid-cols-2 gap-3">
        <RouterLink to="/instructor/roster" class="card !p-5 active:scale-95 transition-transform">
          <div class="w-10 h-10 rounded-xl bg-brand-500 text-white flex items-center justify-center font-bold">👥</div>
          <div class="font-semibold mt-3">Class roster</div>
          <div class="text-xs text-slate-500">{{ summary?.totals.active_students ?? 0 }} students</div>
        </RouterLink>
        <RouterLink to="/instructor/assignments" class="card !p-5 active:scale-95 transition-transform">
          <div class="w-10 h-10 rounded-xl bg-accent-500 text-white flex items-center justify-center font-bold">✎</div>
          <div class="font-semibold mt-3">Assignments</div>
          <div class="text-xs text-slate-500">Issue exercises</div>
        </RouterLink>
      </section>

      <section>
        <h2 class="font-semibold text-slate-900 mb-2">Top performers</h2>
        <ul class="space-y-2">
          <li v-if="topPerformers.length === 0" class="text-center text-slate-500 text-sm py-6">
            No completed sessions yet.
          </li>
          <li v-for="(s, i) in topPerformers" :key="s.user_id" class="card flex items-center gap-3 !p-3">
            <div class="w-8 h-8 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center font-bold text-sm">
              {{ i + 1 }}
            </div>
            <div class="flex-1">
              <div class="font-medium text-sm">{{ s.first_name }} {{ s.last_name }}</div>
              <div class="text-xs text-slate-500">{{ s.sessions }} sessions</div>
            </div>
            <div class="text-brand-700 font-bold">{{ Math.round(Number(s.avg_score)) }}%</div>
          </li>
        </ul>
      </section>

      <section>
        <h2 class="font-semibold text-slate-900 mb-2">Recently active</h2>
        <ul class="space-y-2">
          <li v-if="recentlyActive.length === 0" class="text-center text-slate-500 text-sm py-6">
            No recent activity.
          </li>
          <li v-for="s in recentlyActive" :key="s.user_id" class="card flex items-center justify-between !p-3">
            <div>
              <div class="font-medium text-sm">{{ s.first_name }} {{ s.last_name }}</div>
              <div class="text-xs text-slate-500">{{ formatDate(s.last_session) }}</div>
            </div>
            <div class="text-right">
              <div class="text-sm font-bold">{{ Math.round(Number(s.avg_score)) }}%</div>
              <div class="text-[10px] text-slate-400">avg</div>
            </div>
          </li>
        </ul>
      </section>
    </template>
  </div>
</template>
