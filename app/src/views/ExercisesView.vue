<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { api } from '@/api/client';
import type { Exercise } from '@/api/types';

const router = useRouter();
const exercises = ref<Exercise[]>([]);
const loading = ref(true);
const categoryFilter = ref<string>('all');
const difficultyFilter = ref<string>('all');
const search = ref('');

const categories = ['all', 'pitch', 'tone', 'expression', 'performance'];
const difficulties = ['all', 'beginner', 'intermediate', 'advanced'];

const filtered = computed(() => {
  return exercises.value.filter((e) => {
    if (categoryFilter.value !== 'all' && e.category !== categoryFilter.value) return false;
    if (difficultyFilter.value !== 'all' && e.difficulty_level !== difficultyFilter.value) return false;
    if (search.value) {
      const q = search.value.toLowerCase();
      if (!e.exercise_name.toLowerCase().includes(q) && !(e.tags ?? '').toLowerCase().includes(q))
        return false;
    }
    return true;
  });
});

async function load() {
  loading.value = true;
  try {
    const { data } = await api.get<{ exercises: Exercise[] }>('/exercises');
    exercises.value = data.exercises;
  } finally {
    loading.value = false;
  }
}

const categoryColor = (c: string) => ({
  pitch: 'bg-brand-100 text-brand-700',
  tone: 'bg-emerald-100 text-emerald-700',
  expression: 'bg-fuchsia-100 text-fuchsia-700',
  performance: 'bg-amber-100 text-amber-700',
}[c] ?? 'bg-slate-100 text-slate-700');

const diffColor = (d: string) => ({
  beginner: 'text-emerald-600',
  intermediate: 'text-amber-600',
  advanced: 'text-rose-600',
}[d] ?? 'text-slate-500');

function open(id: string) {
  router.push({ name: 'exercise-detail', params: { id } });
}

onMounted(load);
</script>

<template>
  <div class="px-5 pt-12 pb-6 space-y-4">
    <h1 class="font-display text-2xl font-bold text-slate-900">Exercises</h1>

    <input v-model="search" class="field-input" placeholder="Search by name or tag…" />

    <div class="space-y-2">
      <div class="flex gap-2 overflow-x-auto pb-1">
        <button
          v-for="c in categories"
          :key="c"
          class="px-3 py-1.5 text-xs rounded-full font-semibold transition-colors whitespace-nowrap"
          :class="categoryFilter === c ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-700'"
          @click="categoryFilter = c"
        >{{ c }}</button>
      </div>
      <div class="flex gap-2 overflow-x-auto pb-1">
        <button
          v-for="d in difficulties"
          :key="d"
          class="px-3 py-1.5 text-xs rounded-full font-semibold transition-colors whitespace-nowrap"
          :class="difficultyFilter === d ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'"
          @click="difficultyFilter = d"
        >{{ d }}</button>
      </div>
    </div>

    <div v-if="loading" class="space-y-2">
      <div v-for="i in 4" :key="i" class="card animate-pulse h-20"></div>
    </div>

    <ul v-else class="space-y-2">
      <li v-if="filtered.length === 0" class="text-center text-slate-500 text-sm py-12">
        No exercises match your filters.
      </li>
      <li
        v-for="e in filtered"
        :key="e.exercise_id"
        class="card active:scale-[0.98] transition-transform cursor-pointer"
        @click="open(e.exercise_id)"
      >
        <div class="flex items-center justify-between">
          <div class="flex-1 pr-3">
            <div class="font-semibold text-slate-900">{{ e.exercise_name }}</div>
            <div class="text-xs text-slate-500 line-clamp-2 mt-0.5">{{ e.exercise_description }}</div>
            <div class="flex items-center gap-2 mt-2">
              <span class="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full" :class="categoryColor(e.category)">{{ e.category }}</span>
              <span class="text-[10px] uppercase font-bold" :class="diffColor(e.difficulty_level)">{{ e.difficulty_level }}</span>
              <span v-if="e.duration_minutes" class="text-[10px] text-slate-400">· {{ e.duration_minutes }} min</span>
            </div>
          </div>
          <div class="text-slate-300">›</div>
        </div>
      </li>
    </ul>
  </div>
</template>
