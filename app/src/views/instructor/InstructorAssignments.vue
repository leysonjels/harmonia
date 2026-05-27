<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useMessage, NModal } from 'naive-ui';
import { api, apiErrorMessage } from '@/api/client';
import type { Exercise } from '@/api/types';

interface Student {
  user_id: string;
  first_name: string;
  last_name: string;
  email: string;
}

interface Assignment {
  assignment_id: string;
  exercise_id: string;
  exercise_name: string;
  first_name: string;
  last_name: string;
  assigned_date: string;
  due_date: string | null;
  status: 'pending' | 'completed' | 'overdue';
  notes: string | null;
}

const message = useMessage();
const assignments = ref<Assignment[]>([]);
const students = ref<Student[]>([]);
const exercises = ref<Exercise[]>([]);
const loading = ref(true);

const dialogOpen = ref(false);
const form = ref({
  studentId: '',
  exerciseId: '',
  dueDate: '',
  notes: '',
});
const saving = ref(false);

async function load() {
  loading.value = true;
  try {
    const [a, r, e] = await Promise.all([
      api.get<{ assignments: Assignment[] }>('/assignments/issued'),
      api.get<{ roster: Student[] }>('/progress/instructor/class-summary'),
      api.get<{ exercises: Exercise[] }>('/exercises'),
    ]);
    assignments.value = a.data.assignments;
    students.value = r.data.roster;
    exercises.value = e.data.exercises;
  } finally {
    loading.value = false;
  }
}

const grouped = computed(() => {
  const map = new Map<string, Assignment[]>();
  for (const a of assignments.value) {
    const key = a.status;
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(a);
  }
  return map;
});

function openCreate() {
  form.value = { studentId: '', exerciseId: '', dueDate: '', notes: '' };
  dialogOpen.value = true;
}

async function submit() {
  if (!form.value.studentId || !form.value.exerciseId) {
    message.error('Pick a student and an exercise.');
    return;
  }
  saving.value = true;
  try {
    await api.post('/assignments', {
      studentId: form.value.studentId,
      exerciseId: form.value.exerciseId,
      dueDate: form.value.dueDate || undefined,
      notes: form.value.notes || undefined,
    });
    message.success('Assignment created');
    dialogOpen.value = false;
    await load();
  } catch (err) {
    message.error(apiErrorMessage(err));
  } finally {
    saving.value = false;
  }
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

const statusColor = (s: string) =>
  ({
    pending: 'bg-amber-100 text-amber-700',
    completed: 'bg-emerald-100 text-emerald-700',
    overdue: 'bg-rose-100 text-rose-700',
  })[s] ?? 'bg-slate-100 text-slate-700';

onMounted(load);
</script>

<template>
  <div class="px-5 pt-12 pb-6 space-y-4">
    <header class="flex items-center justify-between">
      <div>
        <h1 class="font-display text-2xl font-bold text-slate-900">Assignments</h1>
        <p class="text-sm text-slate-500">{{ assignments.length }} issued</p>
      </div>
      <button class="btn-primary !py-2 !px-3 text-sm" @click="openCreate">+ New</button>
    </header>

    <div v-if="loading" class="card animate-pulse h-32"></div>

    <template v-else>
      <section v-for="status in ['pending', 'overdue', 'completed']" :key="status">
        <h2 class="text-xs uppercase font-bold text-slate-500 mb-2">{{ status }}</h2>
        <ul class="space-y-2 mb-4">
          <li v-if="!grouped.get(status) || grouped.get(status)!.length === 0" class="text-xs text-slate-400 italic px-2">None</li>
          <li v-for="a in grouped.get(status)" :key="a.assignment_id" class="card !p-3">
            <div class="flex items-center justify-between mb-1">
              <div class="font-medium text-sm">{{ a.exercise_name }}</div>
              <span class="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full" :class="statusColor(a.status)">{{ a.status }}</span>
            </div>
            <div class="text-xs text-slate-500">
              {{ a.first_name }} {{ a.last_name }} · issued {{ formatDate(a.assigned_date) }}
              <span v-if="a.due_date">· due {{ formatDate(a.due_date) }}</span>
            </div>
            <div v-if="a.notes" class="text-xs text-slate-600 mt-1 italic">"{{ a.notes }}"</div>
          </li>
        </ul>
      </section>
    </template>

    <NModal v-model:show="dialogOpen" preset="card" title="Create assignment" style="max-width: 420px">
      <form class="space-y-3" @submit.prevent="submit">
        <div>
          <label class="field-label">Student</label>
          <select v-model="form.studentId" class="field-input" required>
            <option value="" disabled>Select a student...</option>
            <option v-for="s in students" :key="s.user_id" :value="s.user_id">
              {{ s.first_name }} {{ s.last_name }} ({{ s.email }})
            </option>
          </select>
        </div>
        <div>
          <label class="field-label">Exercise</label>
          <select v-model="form.exerciseId" class="field-input" required>
            <option value="" disabled>Select an exercise...</option>
            <option v-for="e in exercises" :key="e.exercise_id" :value="e.exercise_id">
              {{ e.exercise_name }} — {{ e.difficulty_level }}
            </option>
          </select>
        </div>
        <div>
          <label class="field-label">Due date (optional)</label>
          <input v-model="form.dueDate" type="date" class="field-input" />
        </div>
        <div>
          <label class="field-label">Notes (optional)</label>
          <textarea v-model="form.notes" class="field-input" rows="2" placeholder="Focus on..."></textarea>
        </div>
        <div class="grid grid-cols-2 gap-2 pt-2">
          <button type="button" class="btn-ghost" :disabled="saving" @click="dialogOpen = false">Cancel</button>
          <button type="submit" class="btn-primary" :disabled="saving">
            {{ saving ? 'Saving...' : 'Assign' }}
          </button>
        </div>
      </form>
    </NModal>
  </div>
</template>
