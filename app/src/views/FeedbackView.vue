<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { api } from '@/api/client';
import type { FeedbackItem } from '@/api/types';

const items = ref<FeedbackItem[]>([]);
const loading = ref(true);

async function load() {
  loading.value = true;
  try {
    const { data } = await api.get<{ feedback: FeedbackItem[] }>('/feedback/mine');
    items.value = data.feedback;
  } finally {
    loading.value = false;
  }
}

async function markRead(id: string) {
  try {
    await api.post(`/feedback/${id}/read`);
    const f = items.value.find((x) => x.feedback_id === id);
    if (f) f.is_read = 1;
  } catch {
    /* silent */
  }
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

const typeColor = (t: string) => ({
  pitch: 'bg-brand-100 text-brand-700',
  tone: 'bg-emerald-100 text-emerald-700',
  expression: 'bg-fuchsia-100 text-fuchsia-700',
  general: 'bg-slate-100 text-slate-700',
}[t] ?? 'bg-slate-100 text-slate-700');

onMounted(load);
</script>

<template>
  <div class="px-5 pt-12 pb-6 space-y-4">
    <h1 class="font-display text-2xl font-bold text-slate-900">Feedback</h1>

    <div v-if="loading" class="card animate-pulse h-32"></div>

    <ul v-else class="space-y-3">
      <li v-if="items.length === 0" class="text-center text-slate-500 text-sm py-8">
        No feedback yet — finish a practice session to get evaluated.
      </li>
      <li
        v-for="f in items"
        :key="f.feedback_id"
        class="card"
        :class="{ 'border-brand-200 bg-brand-50/20': f.is_read === 0 }"
        @click="markRead(f.feedback_id)"
      >
        <div class="flex items-center justify-between mb-2">
          <span class="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full" :class="typeColor(f.feedback_type)">{{ f.feedback_type }}</span>
          <span class="text-xs text-slate-500">{{ formatDate(f.feedback_date) }}</span>
        </div>
        <div v-if="f.exercise_name" class="text-xs text-slate-600 mb-1">{{ f.exercise_name }}</div>
        <p class="text-sm whitespace-pre-line text-slate-800">{{ f.feedback_text }}</p>
        <div v-if="f.recommended_exercises" class="mt-2 text-xs text-slate-500">
          <span class="font-semibold">Try next:</span> {{ f.recommended_exercises }}
        </div>
      </li>
    </ul>
  </div>
</template>
