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
  affiliation: '',
  acceptTerms: false,
});
const loading = ref(false);

async function onSubmit() {
  if (!form.acceptTerms) {
    message.error('Please accept the terms to continue.');
    return;
  }
  if (!form.affiliation.trim()) {
    message.error('Affiliation is required for instructor verification.');
    return;
  }
  loading.value = true;
  try {
    await auth.registerInstructor({
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      username: form.username.trim() || form.email.split('@')[0],
      email: form.email.trim(),
      password: form.password,
      phoneNumber: form.phoneNumber.trim(),
      affiliation: form.affiliation.trim(),
    });
    message.success('Application submitted. An admin will review your verification.');
    await router.replace('/auth/login');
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
    <h2 class="text-2xl font-bold text-slate-900">Instructor application</h2>
    <p class="text-sm text-slate-500">Your account becomes active after admin verification.</p>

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
        <label class="field-label">Affiliation (school or organization)</label>
        <input v-model="form.affiliation" class="field-input" placeholder="University of Cebu - Banilad" required />
      </div>

      <div>
        <label class="field-label">Email</label>
        <input v-model="form.email" type="email" autocomplete="email" class="field-input" required />
      </div>

      <div>
        <label class="field-label">Phone</label>
        <input v-model="form.phoneNumber" class="field-input" />
      </div>

      <div>
        <label class="field-label">Password (min 8 characters)</label>
        <input v-model="form.password" type="password" autocomplete="new-password" class="field-input" required minlength="8" />
      </div>

      <label class="flex items-start gap-2 text-sm text-slate-700">
        <input v-model="form.acceptTerms" type="checkbox" class="mt-1" />
        <span>I confirm my information is accurate and consent to verification.</span>
      </label>

      <button type="submit" class="btn-primary w-full" :disabled="loading">
        <span v-if="loading">Submitting…</span>
        <span v-else>Submit application</span>
      </button>
    </form>
  </div>
</template>
