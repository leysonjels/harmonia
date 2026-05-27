<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useMessage, useDialog } from 'naive-ui';
import { api, apiErrorMessage } from '@/api/client';

interface PendingInstructor {
  user_id: string;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  affiliation: string | null;
  verification_file: string | null;
  registration_date: string;
}

const message = useMessage();
const dialog = useDialog();
const items = ref<PendingInstructor[]>([]);
const loading = ref(true);

async function load() {
  loading.value = true;
  try {
    const { data } = await api.get<{ pending: PendingInstructor[] }>('/users/instructors/pending');
    items.value = data.pending;
  } finally {
    loading.value = false;
  }
}

function decide(item: PendingInstructor, approve: boolean) {
  dialog[approve ? 'success' : 'warning']({
    title: approve ? 'Approve instructor?' : 'Reject application?',
    content: `${item.first_name} ${item.last_name} (${item.affiliation || '—'})`,
    positiveText: approve ? 'Approve' : 'Reject',
    negativeText: 'Cancel',
    onPositiveClick: async () => {
      try {
        await api.post(`/users/${item.user_id}/verify`, { approve });
        message.success(approve ? 'Instructor approved' : 'Application rejected');
        items.value = items.value.filter((x) => x.user_id !== item.user_id);
      } catch (err) {
        message.error(apiErrorMessage(err));
      }
    },
  });
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

onMounted(load);
</script>

<template>
  <div class="px-5 pt-12 pb-6 space-y-4">
    <header>
      <h1 class="font-display text-2xl font-bold text-slate-900">Instructor verification</h1>
      <p class="text-sm text-slate-500">{{ items.length }} pending</p>
    </header>

    <div v-if="loading" class="card animate-pulse h-32"></div>

    <ul v-else class="space-y-2">
      <li v-if="items.length === 0" class="text-center text-slate-500 text-sm py-12">
        No pending verifications.
      </li>
      <li v-for="i in items" :key="i.user_id" class="card space-y-3">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
            {{ i.first_name.charAt(0) }}{{ i.last_name.charAt(0) }}
          </div>
          <div class="flex-1 min-w-0">
            <div class="font-medium">{{ i.first_name }} {{ i.last_name }}</div>
            <div class="text-xs text-slate-500 truncate">{{ i.email }}</div>
          </div>
        </div>
        <div class="space-y-1 text-sm">
          <div><span class="text-xs text-slate-500">Affiliation:</span> {{ i.affiliation || '—' }}</div>
          <div><span class="text-xs text-slate-500">Submitted:</span> {{ formatDate(i.registration_date) }}</div>
          <div v-if="i.verification_file">
            <a :href="i.verification_file" target="_blank" class="text-xs text-brand-600 font-semibold">View verification file</a>
          </div>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <button class="btn-ghost !py-2 text-sm" @click="decide(i, false)">Reject</button>
          <button class="btn-primary !py-2 text-sm" @click="decide(i, true)">Approve</button>
        </div>
      </li>
    </ul>
  </div>
</template>
