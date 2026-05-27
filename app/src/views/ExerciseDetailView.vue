<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { api } from '@/api/client';
import type { Exercise } from '@/api/types';

const route = useRoute();
const router = useRouter();
const exercise = ref<Exercise | null>(null);
const loading = ref(true);

async function load() {
  const id = route.params.id as string;
  loading.value = true;
  try {
    const { data } = await api.get<Exercise>(`/exercises/${id}`);
    exercise.value = data;
  } finally {
    loading.value = false;
  }
}

function start() {
  if (!exercise.value) return;
  router.push({ name: 'practice', query: { exercise: exercise.value.exercise_id } });
}

onMounted(load);
</script>

<template>
  <div class="px-5 pt-12 pb-6 space-y-4">
    <button class="text-slate-500" @click="router.back()">← Back</button>

    <div v-if="loading" class="card animate-pulse h-40"></div>

    <div v-else-if="exercise" class="space-y-4">
      <div>
        <div class="flex items-center gap-2 mb-2">
          <span class="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-brand-100 text-brand-700">{{ exercise.category }}</span>
          <span class="text-[10px] uppercase font-bold text-slate-600">{{ exercise.difficulty_level }}</span>
        </div>
        <h1 class="font-display text-2xl font-bold text-slate-900">{{ exercise.exercise_name }}</h1>
        <p class="text-sm text-slate-500 mt-1">{{ exercise.exercise_description }}</p>
      </div>

      <div class="card">
        <div class="text-xs uppercase font-bold text-slate-500 mb-2">Target skill</div>
        <div class="text-sm">{{ exercise.target_skill }}</div>
      </div>

      <div class="card">
        <div class="text-xs uppercase font-bold text-slate-500 mb-2">Instructions</div>
        <div class="text-sm whitespace-pre-line">{{ exercise.instructions }}</div>
      </div>

      <div v-if="exercise.duration_minutes" class="card flex items-center gap-3">
        <div class="w-10 h-10 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center font-bold">⏱</div>
        <div>
          <div class="text-xs text-slate-500">Suggested duration</div>
          <div class="font-semibold">{{ exercise.duration_minutes }} min</div>
        </div>
      </div>

      <button class="btn-primary w-full !py-4 text-lg" @click="start">
        Start exercise
      </button>
    </div>
  </div>
</template>
