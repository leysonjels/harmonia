<script setup lang="ts">
import { reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useMessage } from 'naive-ui';
import { useAuthStore } from '@/stores/auth';
import { apiErrorMessage } from '@/api/client';

const router = useRouter();
const auth = useAuthStore();
const message = useMessage();

const form = reactive({
  firstName: '',
  lastName: '',
  username: '',
  email: '',
  password: '',
  phoneNumber: '',
  vocalRangeLow: 'C3',
  vocalRangeHigh: 'C5',
  voiceType: '',
  acceptTerms: false,
});
const loading = ref(false);

async function onSubmit() {
  if (!form.acceptTerms) {
    message.error('Please accept the terms to continue.');
    return;
  }
  if (form.password.length < 8) {
    message.error('Password must be at least 8 characters.');
    return;
  }
  loading.value = true;
  try {
    await auth.registerStudent({
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      username: form.username.trim() || form.email.split('@')[0],
      email: form.email.trim(),
      password: form.password,
      phoneNumber: form.phoneNumber.trim(),
      vocalRangeLow: form.vocalRangeLow,
      vocalRangeHigh: form.vocalRangeHigh,
      voiceType: form.voiceType || undefined,
    });
    message.success('Account created. Welcome to Harmonia.');
    await router.replace('/dashboard');
  } catch (err) {
    message.error(apiErrorMessage(err));
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="space-y-5 mt-4">
    <RouterLink to="/auth/login" class="text-sm text-brand-600 font-semibold">← Back to sign in</RouterLink>
    <h2 class="text-2xl font-bold text-slate-900">Create student account</h2>

    <form class="space-y-3" @submit.prevent="onSubmit">
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="field-label">First name</label>
          <input v-model="form.firstName" class="field-input" required />
        </div>
        <div>
          <label class="field-label">Last name</label>
          <input v-model="form.lastName" class="field-input" required />
        </div>
      </div>

      <div>
        <label class="field-label">Username (optional)</label>
        <input v-model="form.username" class="field-input" placeholder="Auto-generated from email" />
      </div>

      <div>
        <label class="field-label">Email</label>
        <input v-model="form.email" type="email" autocomplete="email" class="field-input" required />
      </div>

      <div>
        <label class="field-label">Phone</label>
        <input v-model="form.phoneNumber" class="field-input" placeholder="+63…" />
      </div>

      <div>
        <label class="field-label">Password (min 8 characters)</label>
        <input v-model="form.password" type="password" autocomplete="new-password" class="field-input" required minlength="8" />
      </div>

      <div class="card !p-3 bg-brand-50/40 border-brand-100">
        <div class="text-xs font-semibold text-brand-700 mb-2">Vocal profile (optional, helps personalize exercises)</div>
        <div class="grid grid-cols-3 gap-3">
          <div>
            <label class="field-label text-xs">Range low</label>
            <input v-model="form.vocalRangeLow" class="field-input" placeholder="C3" />
          </div>
          <div>
            <label class="field-label text-xs">Range high</label>
            <input v-model="form.vocalRangeHigh" class="field-input" placeholder="C5" />
          </div>
          <div>
            <label class="field-label text-xs">Voice type</label>
            <select v-model="form.voiceType" class="field-input">
              <option value="">—</option>
              <option>Soprano</option>
              <option>Mezzo-Soprano</option>
              <option>Alto</option>
              <option>Tenor</option>
              <option>Baritone</option>
              <option>Bass</option>
            </select>
          </div>
        </div>
      </div>

      <label class="flex items-start gap-2 text-sm text-slate-700">
        <input v-model="form.acceptTerms" type="checkbox" class="mt-1" />
        <span>I agree to the Terms of Service and Privacy Policy.</span>
      </label>

      <button type="submit" class="btn-primary w-full" :disabled="loading">
        <span v-if="loading">Creating…</span>
        <span v-else>Create account</span>
      </button>
    </form>
  </div>
</template>
