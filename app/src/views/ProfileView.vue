<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useMessage } from 'naive-ui';
import { api, apiErrorMessage } from '@/api/client';
import { useAuthStore } from '@/stores/auth';

const auth = useAuthStore();
const router = useRouter();
const message = useMessage();

interface Me {
  user: {
    user_id: string;
    username: string;
    email: string;
    first_name: string;
    last_name: string;
    phone_number: string;
    role: string;
    affiliation: string | null;
    account_status: string;
    subscription_type: string | null;
  };
  vocalProfile: null | {
    vocal_range_low: string;
    vocal_range_high: string;
    voice_type: string | null;
    skill_level_name: string | null;
    target_goals: string | null;
    preferred_genres: string | null;
  };
}

const me = ref<Me | null>(null);
const loading = ref(true);

async function load() {
  loading.value = true;
  try {
    const { data } = await api.get<Me>('/auth/me');
    me.value = data;
  } catch (err) {
    message.error(apiErrorMessage(err));
  } finally {
    loading.value = false;
  }
}

function logout() {
  auth.logout();
  router.replace('/auth/login');
}

onMounted(load);
</script>

<template>
  <div class="px-5 pt-12 pb-6 space-y-4">
    <h1 class="font-display text-2xl font-bold text-slate-900">Profile</h1>

    <div v-if="loading" class="card animate-pulse h-32"></div>

    <template v-else-if="me">
      <section class="card flex items-center gap-4">
        <div class="w-16 h-16 rounded-full bg-brand-600 text-white text-xl font-bold flex items-center justify-center">
          {{ me.user.first_name.charAt(0) }}{{ me.user.last_name.charAt(0) }}
        </div>
        <div>
          <div class="text-lg font-bold">{{ me.user.first_name }} {{ me.user.last_name }}</div>
          <div class="text-sm text-slate-500">{{ me.user.email }}</div>
          <div class="text-xs text-brand-600 uppercase font-bold mt-1">{{ me.user.role }} · {{ me.user.subscription_type || 'free' }}</div>
        </div>
      </section>

      <section v-if="me.vocalProfile" class="card space-y-2">
        <div class="text-xs uppercase font-bold text-slate-500">Vocal profile</div>
        <div class="grid grid-cols-2 gap-2 text-sm">
          <div>
            <div class="text-xs text-slate-500">Range</div>
            <div class="font-medium">{{ me.vocalProfile.vocal_range_low }} → {{ me.vocalProfile.vocal_range_high }}</div>
          </div>
          <div>
            <div class="text-xs text-slate-500">Voice type</div>
            <div class="font-medium">{{ me.vocalProfile.voice_type || '—' }}</div>
          </div>
          <div>
            <div class="text-xs text-slate-500">Skill level</div>
            <div class="font-medium">{{ me.vocalProfile.skill_level_name || '—' }}</div>
          </div>
          <div>
            <div class="text-xs text-slate-500">Genres</div>
            <div class="font-medium">{{ me.vocalProfile.preferred_genres || '—' }}</div>
          </div>
        </div>
      </section>

      <section class="card space-y-2">
        <RouterLink to="/feedback" class="flex items-center justify-between py-2">
          <span class="font-medium">Feedback history</span>
          <span class="text-slate-300">›</span>
        </RouterLink>
        <div class="border-t border-slate-100"></div>
        <RouterLink to="/notifications" class="flex items-center justify-between py-2">
          <span class="font-medium">Notifications</span>
          <span class="text-slate-300">›</span>
        </RouterLink>
      </section>

      <button class="btn-ghost w-full" @click="logout">Sign out</button>
    </template>
  </div>
</template>
