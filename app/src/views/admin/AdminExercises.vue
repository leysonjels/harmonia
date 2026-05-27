<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { NModal, useDialog, useMessage } from 'naive-ui';
import { api, apiErrorMessage } from '@/api/client';
import type { Exercise } from '@/api/types';

const message = useMessage();
const dialog = useDialog();
const exercises = ref<Exercise[]>([]);
const loading = ref(true);
const showForm = ref(false);
const saving = ref(false);

interface ExerciseForm {
  exerciseName: string;
  exerciseDescription: string;
  category: 'pitch' | 'tone' | 'expression' | 'performance';
  difficultyLevel: 'beginner' | 'intermediate' | 'advanced';
  targetSkill: string;
  durationMinutes: number | null;
  instructions: string;
  tags: string;
}

function blankForm(): ExerciseForm {
  return {
    exerciseName: '',
    exerciseDescription: '',
    category: 'pitch',
    difficultyLevel: 'beginner',
    targetSkill: '',
    durationMinutes: 5,
    instructions: '',
    tags: '',
  };
}

const form = ref<ExerciseForm>(blankForm());

async function load() {
  loading.value = true;
  try {
    const { data } = await api.get<{ exercises: Exercise[] }>('/exercises');
    exercises.value = data.exercises;
  } finally {
    loading.value = false;
  }
}

function openCreate() {
  form.value = blankForm();
  showForm.value = true;
}

async function submit() {
  if (!form.value.exerciseName.trim() || !form.value.exerciseDescription.trim() || !form.value.instructions.trim()) {
    message.error('Name, description, and instructions are required.');
    return;
  }
  saving.value = true;
  try {
    await api.post('/exercises', {
      exerciseName: form.value.exerciseName.trim(),
      exerciseDescription: form.value.exerciseDescription.trim(),
      category: form.value.category,
      difficultyLevel: form.value.difficultyLevel,
      targetSkill: form.value.targetSkill.trim() || form.value.category,
      durationMinutes: form.value.durationMinutes || undefined,
      instructions: form.value.instructions.trim(),
      tags: form.value.tags.trim() || undefined,
    });
    message.success('Exercise created');
    showForm.value = false;
    await load();
  } catch (err) {
    message.error(apiErrorMessage(err));
  } finally {
    saving.value = false;
  }
}

function deactivate(e: Exercise) {
  dialog.warning({
    title: 'Deactivate exercise?',
    content: `"${e.exercise_name}" will be hidden from new sessions.`,
    positiveText: 'Deactivate',
    negativeText: 'Cancel',
    onPositiveClick: async () => {
      try {
        await api.delete(`/exercises/${e.exercise_id}`);
        message.success('Deactivated');
        exercises.value = exercises.value.filter((x) => x.exercise_id !== e.exercise_id);
      } catch (err) {
        message.error(apiErrorMessage(err));
      }
    },
  });
}

const categoryColor = (c: string) =>
  ({
    pitch: 'bg-brand-100 text-brand-700',
    tone: 'bg-emerald-100 text-emerald-700',
    expression: 'bg-fuchsia-100 text-fuchsia-700',
    performance: 'bg-amber-100 text-amber-700',
  })[c] ?? 'bg-slate-100 text-slate-700';

onMounted(load);
</script>

<template>
  <div class="px-5 pt-12 pb-6 space-y-4">
    <header class="flex items-center justify-between">
      <div>
        <h1 class="font-display text-2xl font-bold text-slate-900">Exercise library</h1>
        <p class="text-sm text-slate-500">{{ exercises.length }} active</p>
      </div>
      <button class="btn-primary !py-2 !px-3 text-sm" @click="openCreate">+ New</button>
    </header>

    <div v-if="loading" class="card animate-pulse h-32"></div>

    <ul v-else class="space-y-2">
      <li v-for="e in exercises" :key="e.exercise_id" class="card !p-3">
        <div class="flex items-start justify-between gap-2">
          <div class="flex-1 min-w-0">
            <div class="font-medium text-sm">{{ e.exercise_name }}</div>
            <div class="text-xs text-slate-500 line-clamp-2 mt-0.5">{{ e.exercise_description }}</div>
            <div class="flex items-center gap-2 mt-2">
              <span class="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full" :class="categoryColor(e.category)">{{ e.category }}</span>
              <span class="text-[10px] uppercase font-bold text-slate-600">{{ e.difficulty_level }}</span>
              <span v-if="e.duration_minutes" class="text-[10px] text-slate-400">· {{ e.duration_minutes }}m</span>
            </div>
          </div>
          <button class="text-xs text-rose-700 font-semibold whitespace-nowrap" @click="deactivate(e)">Disable</button>
        </div>
      </li>
    </ul>

    <NModal v-model:show="showForm" preset="card" title="Create exercise" style="max-width: 420px">
      <form class="space-y-3" @submit.prevent="submit">
        <div>
          <label class="field-label">Name</label>
          <input v-model="form.exerciseName" class="field-input" required />
        </div>
        <div>
          <label class="field-label">Description</label>
          <textarea v-model="form.exerciseDescription" class="field-input" rows="2" required></textarea>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <div>
            <label class="field-label">Category</label>
            <select v-model="form.category" class="field-input">
              <option value="pitch">Pitch</option>
              <option value="tone">Tone</option>
              <option value="expression">Expression</option>
              <option value="performance">Performance</option>
            </select>
          </div>
          <div>
            <label class="field-label">Difficulty</label>
            <select v-model="form.difficultyLevel" class="field-input">
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <div>
            <label class="field-label">Target skill</label>
            <input v-model="form.targetSkill" class="field-input" placeholder="Pitch accuracy" />
          </div>
          <div>
            <label class="field-label">Duration (min)</label>
            <input v-model.number="form.durationMinutes" type="number" min="1" max="120" class="field-input" />
          </div>
        </div>
        <div>
          <label class="field-label">Instructions</label>
          <textarea v-model="form.instructions" class="field-input" rows="3" required></textarea>
        </div>
        <div>
          <label class="field-label">Tags (comma-separated)</label>
          <input v-model="form.tags" class="field-input" placeholder="pitch, intervals, warmup" />
        </div>
        <div class="grid grid-cols-2 gap-2 pt-2">
          <button type="button" class="btn-ghost" :disabled="saving" @click="showForm = false">Cancel</button>
          <button type="submit" class="btn-primary" :disabled="saving">{{ saving ? 'Saving...' : 'Create' }}</button>
        </div>
      </form>
    </NModal>
  </div>
</template>
