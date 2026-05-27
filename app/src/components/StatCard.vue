<script setup lang="ts">
defineProps<{
  label: string;
  value: number;
  color?: string;
  icon?: string;
}>();
</script>

<template>
  <div class="card !p-3">
    <div class="flex items-center gap-2 mb-1">
      <div
        class="w-7 h-7 rounded-lg text-white flex items-center justify-center text-sm"
        :class="color ?? 'bg-brand-500'"
      >{{ icon ?? '•' }}</div>
      <span class="text-[11px] uppercase text-slate-500 font-semibold">{{ label }}</span>
    </div>
    <div class="text-2xl font-bold text-slate-900">{{ value }}</div>
  </div>
</template>
