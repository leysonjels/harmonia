<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { api } from '@/api/client';

interface Student {
  user_id: string;
  first_name: string;
  last_name: string;
  email: string;
  sessions: number;
  avg_score: number;
  last_session: string | null;
}

const students = ref<Student[]>([]);
const loading = ref(true);
const search = ref('');
const sortBy = ref<'name' | 'score' | 'recent'>('score');

async function load() {
  loading.value = true;
  try {
    const { data } = await api.get<{ roster: Student[] }>('/progress/instructor/class-summary');
    students.value = data.roster;
  } finally {
    loading.value = false;
  }
}

const filtered = computed(() => {
  let list = [...students.value];
  if (search.value) {
    const q = search.value.toLowerCase();
    list = list.filter(
      (s) =>
        s.first_name.toLowerCase().includes(q) ||
        s.last_name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q),
    );
  }
  if (sortBy.value === 'name') {
    list.sort((a, b) => `${a.first_name} ${a.last_name}`.localeCompare(`${b.first_name} ${b.last_name}`));
  } else if (sortBy.value === 'score') {
    list.sort((a, b) => Number(b.avg_score) - Number(a.avg_score));
  } else {
    list.sort((a, b) => {
      const at = a.last_session ? new Date(a.last_session).getTime() : 0;
      const bt = b.last_session ? new Date(b.last_session).getTime() : 0;
      return bt - at;
    });
  }
  return list;
});

function formatDate(iso: string | null): string {
  if (!iso) return 'No sessions';
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function scoreColor(s: number): string {
  if (s >= 80) return 'text-emerald-600';
  if (s >= 60) return 'text-brand-700';
  if (s > 0) return 'text-amber-600';
  return 'text-slate-400';
}

onMounted(load);
</script>

<template>
  <div class="px-5 pt-12 pb-6 space-y-4">
    <h1 class="font-display text-2xl font-bold text-slate-900">Class roster</h1>
    <p class="text-sm text-slate-500">{{ students.length }} students</p>

    <input v-model="search" class="field-input" placeholder="Search by name or email..." />

    <div class="flex gap-2 text-xs">
      <button
        v-for="opt in [['score', 'Top score'], ['recent', 'Most recent'], ['name', 'Name (A-Z)']] as const"
        :key="opt[0]"
        class="px-3 py-1.5 rounded-full font-semibold transition-colors"
        :class="sortBy === opt[0] ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-700'"
        @click="sortBy = opt[0]"
      >{{ opt[1] }}</button>
    </div>

    <div v-if="loading" class="space-y-2">
      <div v-for="i in 4" :key="i" class="card animate-pulse h-16"></div>
    </div>

    <ul v-else class="space-y-2">
      <li v-if="filtered.length === 0" class="text-center text-slate-500 text-sm py-12">
        No students match your search.
      </li>
      <li v-for="s in filtered" :key="s.user_id" class="card flex items-center gap-3 !p-3">
        <div class="w-10 h-10 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center font-bold">
          {{ s.first_name.charAt(0) }}{{ s.last_name.charAt(0) }}
        </div>
        <div class="flex-1 min-w-0">
          <div class="font-medium text-sm truncate">{{ s.first_name }} {{ s.last_name }}</div>
          <div class="text-xs text-slate-500 truncate">{{ s.email }}</div>
          <div class="text-[11px] text-slate-400 mt-0.5">
            {{ s.sessions }} sessions · last {{ formatDate(s.last_session) }}
          </div>
        </div>
        <div class="text-right">
          <div class="text-lg font-bold" :class="scoreColor(Number(s.avg_score))">
            {{ Number(s.avg_score) > 0 ? Math.round(Number(s.avg_score)) + '%' : '—' }}
          </div>
          <div class="text-[10px] text-slate-400 uppercase">avg</div>
        </div>
      </li>
    </ul>
  </div>
</template>
