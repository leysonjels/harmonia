<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useDialog, useMessage } from 'naive-ui';
import { api, apiErrorMessage } from '@/api/client';

interface UserRow {
  user_id: string;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: 'student' | 'instructor' | 'admin';
  affiliation: string | null;
  account_status: 'active' | 'suspended' | 'pending' | 'deleted';
  subscription_type: string | null;
  registration_date: string;
}

const message = useMessage();
const dialog = useDialog();
const all = ref<UserRow[]>([]);
const loading = ref(true);
const roleFilter = ref<string>('all');
const statusFilter = ref<string>('all');
const search = ref('');

async function load() {
  loading.value = true;
  try {
    const { data } = await api.get<{ users: UserRow[] }>('/users');
    all.value = data.users;
  } finally {
    loading.value = false;
  }
}

const filtered = computed(() => {
  return all.value.filter((u) => {
    if (roleFilter.value !== 'all' && u.role !== roleFilter.value) return false;
    if (statusFilter.value !== 'all' && u.account_status !== statusFilter.value) return false;
    if (search.value) {
      const q = search.value.toLowerCase();
      const hay = `${u.first_name} ${u.last_name} ${u.email} ${u.username}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
});

function changeStatus(u: UserRow, newStatus: 'active' | 'suspended' | 'deleted') {
  const verb = newStatus === 'active' ? 'reactivate' : newStatus === 'suspended' ? 'suspend' : 'delete';
  dialog.warning({
    title: `${verb[0].toUpperCase() + verb.slice(1)} user?`,
    content: `${u.first_name} ${u.last_name} (${u.email})`,
    positiveText: verb,
    negativeText: 'Cancel',
    onPositiveClick: async () => {
      try {
        await api.patch(`/users/${u.user_id}/status`, { status: newStatus });
        u.account_status = newStatus;
        message.success(`User ${verb}d`);
      } catch (err) {
        message.error(apiErrorMessage(err));
      }
    },
  });
}

const statusColor = (s: string) =>
  ({
    active: 'bg-emerald-100 text-emerald-700',
    suspended: 'bg-rose-100 text-rose-700',
    pending: 'bg-amber-100 text-amber-700',
    deleted: 'bg-slate-200 text-slate-500',
  })[s] ?? 'bg-slate-100 text-slate-700';

const roleColor = (r: string) =>
  ({
    student: 'text-brand-700',
    instructor: 'text-fuchsia-700',
    admin: 'text-rose-700',
  })[r] ?? 'text-slate-700';

onMounted(load);
</script>

<template>
  <div class="px-5 pt-12 pb-6 space-y-4">
    <h1 class="font-display text-2xl font-bold text-slate-900">Users</h1>
    <p class="text-sm text-slate-500">{{ all.length }} total · {{ filtered.length }} shown</p>

    <input v-model="search" class="field-input" placeholder="Search name, email, username..." />

    <div class="space-y-2">
      <div class="flex gap-2 overflow-x-auto pb-1">
        <button
          v-for="r in ['all', 'student', 'instructor', 'admin']"
          :key="r"
          class="px-3 py-1.5 text-xs rounded-full font-semibold transition-colors whitespace-nowrap"
          :class="roleFilter === r ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-700'"
          @click="roleFilter = r"
        >{{ r }}</button>
      </div>
      <div class="flex gap-2 overflow-x-auto pb-1">
        <button
          v-for="s in ['all', 'active', 'pending', 'suspended', 'deleted']"
          :key="s"
          class="px-3 py-1.5 text-xs rounded-full font-semibold transition-colors whitespace-nowrap"
          :class="statusFilter === s ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'"
          @click="statusFilter = s"
        >{{ s }}</button>
      </div>
    </div>

    <div v-if="loading" class="card animate-pulse h-32"></div>

    <ul v-else class="space-y-2">
      <li v-if="filtered.length === 0" class="text-center text-slate-500 text-sm py-8">No users.</li>
      <li v-for="u in filtered" :key="u.user_id" class="card !p-3">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-sm">
            {{ u.first_name.charAt(0) }}{{ u.last_name.charAt(0) }}
          </div>
          <div class="flex-1 min-w-0">
            <div class="flex items-center gap-2">
              <span class="font-medium text-sm truncate">{{ u.first_name }} {{ u.last_name }}</span>
              <span class="text-[10px] uppercase font-bold" :class="roleColor(u.role)">{{ u.role }}</span>
            </div>
            <div class="text-xs text-slate-500 truncate">{{ u.email }}</div>
          </div>
          <span class="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full" :class="statusColor(u.account_status)">{{ u.account_status }}</span>
        </div>
        <div v-if="u.account_status !== 'deleted'" class="flex gap-2 mt-2 pt-2 border-t border-slate-100">
          <button
            v-if="u.account_status !== 'active'"
            class="text-xs text-emerald-700 font-semibold"
            @click="changeStatus(u, 'active')"
          >Activate</button>
          <button
            v-if="u.account_status !== 'suspended' && u.role !== 'admin'"
            class="text-xs text-rose-700 font-semibold"
            @click="changeStatus(u, 'suspended')"
          >Suspend</button>
          <button
            v-if="u.role !== 'admin'"
            class="text-xs text-slate-500 font-semibold"
            @click="changeStatus(u, 'deleted')"
          >Delete</button>
        </div>
      </li>
    </ul>
  </div>
</template>
