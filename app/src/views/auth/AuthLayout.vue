<template>
  <div class="min-h-[100dvh] flex flex-col bg-gradient-to-b from-brand-50 to-white">
    <header class="px-6 pt-12 pb-4 flex items-center gap-3">
      <div class="w-10 h-10 rounded-xl bg-brand-600 flex items-center justify-center text-white font-bold text-lg shadow-md">H</div>
      <div>
        <h1 class="font-display text-2xl font-bold text-slate-900">Harmonia</h1>
        <p class="text-xs text-slate-500">Train your voice. Track your growth.</p>
      </div>
    </header>
    <main class="flex-1 px-6 pb-8">
      <RouterView />
    </main>
  </div>
</template>
