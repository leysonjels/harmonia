<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { api } from '@/api/client';
import type { Notification } from '@/api/types';

const items = ref<Notification[]>([]);
const loading = ref(true);

async function load() {
  loading.value = true;
  try {
    const { data } = await api.get<{ notifications: Notification[] }>('/notifications');
    items.value = data.notifications;
  } finally {
    loading.value = false;
  }
}

async function markAllRead() {
  try {
    await api.post('/notifications/read-all');
    items.value = items.value.map((n) => ({ ...n, is_read: 1 }));
  } catch {
    /* silent */
  }
}

async function markRead(id: string) {
  try {
    await api.post(`/notifications/${id}/read`);
    const n = items.value.find((x) => x.notification_id === id);
    if (n) n.is_read = 1;
  } catch {
    /* silent */
  }
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

const typeIcon = (t: string) => ({
  reminder: '⏰',
  achievement: '★',
  feedback: '✎',
  system: 'ⓘ',
}[t] ?? '•');

onMounted(load);
</script>

<template>
  <div class="px-5 pt-12 pb-6 space-y-3">
    <header class="flex items-center justify-between">
      <h1 class="font-display text-2xl font-bold text-slate-900">Notifications</h1>
      <button class="text-xs text-brand-600 font-semibold" @click="markAllRead">Mark all read</button>
    </header>

    <div v-if="loading" class="card animate-pulse h-24"></div>

    <ul v-else class="space-y-2">
      <li v-if="items.length === 0" class="text-center text-slate-500 text-sm py-8">No notifications.</li>
      <li
        v-for="n in items"
        :key="n.notification_id"
        class="card flex items-start gap-3"
        :class="{ 'border-brand-200 bg-brand-50/30': n.is_read === 0 }"
        @click="markRead(n.notification_id)"
      >
        <div class="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-base">{{ typeIcon(n.notification_type) }}</div>
        <div class="flex-1">
          <div class="font-semibold text-sm">{{ n.title }}</div>
          <div class="text-xs text-slate-600">{{ n.message }}</div>
          <div class="text-[11px] text-slate-400 mt-1">{{ formatDate(n.created_date) }}</div>
        </div>
        <div v-if="n.is_read === 0" class="w-2 h-2 rounded-full bg-brand-500 mt-2"></div>
      </li>
    </ul>
  </div>
</template>
