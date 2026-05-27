<script setup lang="ts">
const props = defineProps<{
  label: string;
  value: number | string | null | undefined;
  suffix?: string;
}>();

function formatValue(v: number | string | null | undefined, suffix?: string): string {
  if (v === null || v === undefined) return '—';
  if (typeof v === 'number') {
    return `${Math.round(v * 10) / 10}${suffix ?? ''}`;
  }
  return `${v}${suffix ?? ''}`;
}
</script>

<template>
  <div class="card text-center !p-3">
    <div class="text-[10px] uppercase text-slate-400">{{ label }}</div>
    <div class="text-lg font-bold text-slate-900 mt-1">{{ formatValue(props.value, props.suffix) }}</div>
  </div>
</template>
