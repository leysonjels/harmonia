<script setup lang="ts">
import { NConfigProvider, NMessageProvider, NDialogProvider, NNotificationProvider } from 'naive-ui';

const themeOverrides = {
  common: {
    primaryColor: '#3a5cff',
    primaryColorHover: '#2740f5',
    primaryColorPressed: '#1f2fd9',
    primaryColorSuppl: '#5d83ff',
    borderRadius: '12px',
    fontFamily: 'Inter, system-ui, sans-serif',
  },
};
</script>

<template>
  <NConfigProvider :theme-overrides="themeOverrides">
    <NMessageProvider>
      <NDialogProvider>
        <NNotificationProvider>
          <div class="app-shell">
            <RouterView />
          </div>
        </NNotificationProvider>
      </NDialogProvider>
    </NMessageProvider>
  </NConfigProvider>
</template>
