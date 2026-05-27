<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { RouterView } from 'vue-router';
import { api } from '@/api/client';
import { useAuthStore } from '@/stores/auth';
import IconHome from '@/components/icons/IconHome.vue';
import IconMic from '@/components/icons/IconMic.vue';
import IconBook from '@/components/icons/IconBook.vue';
import IconChart from '@/components/icons/IconChart.vue';
import IconUser from '@/components/icons/IconUser.vue';
import IconUsers from '@/components/icons/IconUsers.vue';
import IconClipboard from '@/components/icons/IconClipboard.vue';
import IconShield from '@/components/icons/IconShield.vue';

const unreadCount = ref(0);
const auth = useAuthStore();

interface TabItem {
  to: string;
  label: string;
  icon: typeof IconHome;
}

const tabs = computed<TabItem[]>(() => {
  if (auth.role === 'admin') {
    return [
      { to: '/admin', label: 'Home', icon: IconHome },
      { to: '/admin/instructors', label: 'Verify', icon: IconShield },
      { to: '/admin/users', label: 'Users', icon: IconUsers },
      { to: '/admin/exercises', label: 'Content', icon: IconBook },
      { to: '/admin/profile', label: 'Profile', icon: IconUser },
    ];
  }
  if (auth.role === 'instructor') {
    return [
      { to: '/instructor', label: 'Home', icon: IconHome },
      { to: '/instructor/roster', label: 'Roster', icon: IconUsers },
      { to: '/instructor/assignments', label: 'Assign', icon: IconClipboard },
      { to: '/instructor/profile', label: 'Profile', icon: IconUser },
    ];
  }
  return [
    { to: '/dashboard', label: 'Home', icon: IconHome },
    { to: '/practice', label: 'Practice', icon: IconMic },
    { to: '/exercises', label: 'Exercises', icon: IconBook },
    { to: '/progress', label: 'Progress', icon: IconChart },
    { to: '/profile', label: 'Profile', icon: IconUser },
  ];
});

async function loadUnread() {
  if (!auth.isAuthenticated) return;
  try {
    const { data } = await api.get<{ notifications: Array<{ is_read: number }> }>('/notifications');
    unreadCount.value = data.notifications.filter((n) => n.is_read === 0).length;
  } catch {
    /* silent */
  }
}

const profileTabPath = computed(() => {
  if (auth.role === 'admin') return '/admin/profile';
  if (auth.role === 'instructor') return '/instructor/profile';
  return '/profile';
});

onMounted(loadUnread);
</script>

<template>
  <div class="flex flex-col min-h-[100dvh]">
    <main class="flex-1 overflow-y-auto pb-2">
      <RouterView v-slot="{ Component }">
        <transition name="fade" mode="out-in">
          <component :is="Component" />
        </transition>
      </RouterView>
    </main>

    <nav class="tab-bar">
      <RouterLink
        v-for="t in tabs"
        :key="t.to"
        :to="t.to"
        :class="{ relative: t.to === profileTabPath }"
      >
        <component :is="t.icon" class="w-6 h-6" />
        <span>{{ t.label }}</span>
        <span
          v-if="t.to === profileTabPath && unreadCount > 0"
          class="absolute top-0 right-2 bg-accent-500 text-white text-[10px] rounded-full px-1.5 py-0.5"
        >{{ unreadCount }}</span>
      </RouterLink>
    </nav>
  </div>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 120ms ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
