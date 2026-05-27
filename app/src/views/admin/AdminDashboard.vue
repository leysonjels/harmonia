<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { api } from '@/api/client';
import { useAuthStore } from '@/stores/auth';
import StatCard from '@/components/StatCard.vue';

const auth = useAuthStore();

interface Stats {
  total_users: number;
  total_students: number;
  total_instructors: number;
  pending_instructors: number;
  active_users: number;
  suspended_users: number;
  active_exercises: number;
  total_sessions: number;
  completed_sessions: number;
}

const stats = ref<Stats | null>(null);
const dbHealthy = ref(true);
const loading = ref(true);

async function load() {
  loading.value = true;
  try {
    const { data } = await api.get<{ stats: Stats; dbHealthy: boolean }>('/admin/stats');
    stats.value = data.stats;
    dbHealthy.value = data.dbHealthy;
  } finally {
    loading.value = false;
  }
}

onMounted(load);
</script>

<template>
  <div class="px-5 pt-12 pb-6 space-y-5">
    <header>
      <div class="text-xs uppercase tracking-wider text-slate-400">System admin</div>
      <h1 class="font-display text-2xl font-bold text-slate-900">{{ auth.user?.firstName }}</h1>
    </header>

    <div v-if="loading" class="card animate-pulse h-32"></div>

    <template v-else-if="stats">
      <section class="card bg-gradient-to-br from-slate-900 to-slate-700 !border-0 text-white !p-5 space-y-2">
        <div class="flex items-center justify-between">
          <div>
            <div class="text-xs uppercase opacity-80">System health</div>
            <div class="flex items-center gap-2 mt-1">
              <div class="w-2.5 h-2.5 rounded-full" :class="dbHealthy ? 'bg-emerald-400' : 'bg-rose-400'"></div>
              <span class="font-semibold">{{ dbHealthy ? 'All systems operational' : 'Database degraded' }}</span>
            </div>
          </div>
          <div class="text-right">
            <div class="text-xs opacity-80">Total users</div>
            <div class="text-3xl font-bold font-display">{{ stats.total_users }}</div>
          </div>
        </div>
      </section>

      <section v-if="stats.pending_instructors > 0" class="card !p-4 bg-amber-50 border-amber-200">
        <div class="flex items-center justify-between">
          <div>
            <div class="font-semibold text-amber-900">{{ stats.pending_instructors }} pending verifications</div>
            <div class="text-xs text-amber-700">Instructors awaiting your approval.</div>
          </div>
          <RouterLink to="/admin/instructors" class="btn-primary !py-2 !px-3 text-sm">Review</RouterLink>
        </div>
      </section>

      <section class="grid grid-cols-2 gap-3">
        <StatCard label="Students" :value="stats.total_students" color="bg-brand-500" icon="🎓" />
        <StatCard label="Instructors" :value="stats.total_instructors" color="bg-fuchsia-500" icon="🎼" />
        <StatCard label="Active" :value="stats.active_users" color="bg-emerald-500" icon="✓" />
        <StatCard label="Suspended" :value="stats.suspended_users" color="bg-rose-500" icon="⏸" />
        <StatCard label="Exercises" :value="stats.active_exercises" color="bg-amber-500" icon="♬" />
        <StatCard label="Sessions" :value="stats.completed_sessions" color="bg-slate-700" icon="▶" />
      </section>

      <section class="grid grid-cols-3 gap-2">
        <RouterLink to="/admin/instructors" class="card !p-3 text-center text-xs font-semibold active:scale-95">
          <div class="text-xl mb-1">🛡</div>Verify
        </RouterLink>
        <RouterLink to="/admin/users" class="card !p-3 text-center text-xs font-semibold active:scale-95">
          <div class="text-xl mb-1">👥</div>Users
        </RouterLink>
        <RouterLink to="/admin/exercises" class="card !p-3 text-center text-xs font-semibold active:scale-95">
          <div class="text-xl mb-1">📚</div>Content
        </RouterLink>
      </section>
    </template>
  </div>
</template>
