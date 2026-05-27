<script setup lang="ts">
import { ref } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useMessage } from 'naive-ui';
import { useAuthStore } from '@/stores/auth';
import { apiErrorMessage } from '@/api/client';

const router = useRouter();
const route = useRoute();
const auth = useAuthStore();
const message = useMessage();

const email = ref('');
const password = ref('');
const loading = ref(false);
const showPwd = ref(false);

async function onSubmit() {
  if (!email.value || !password.value) {
    message.error('Please enter your email and password.');
    return;
  }
  loading.value = true;
  try {
    const user = await auth.login(email.value.trim(), password.value);
    message.success(`Welcome back, ${user.firstName}.`);
    const redirect = (route.query.redirect as string) || '/dashboard';
    await router.replace(redirect);
  } catch (err) {
    message.error(apiErrorMessage(err));
  } finally {
    loading.value = false;
  }
}

function fillDemo(role: 'student' | 'instructor' | 'admin') {
  const map = {
    student: { email: 'juan@student.uc.edu.ph', password: 'Harmonia123!' },
    instructor: { email: 'maria@uc-banilad.edu', password: 'Harmonia123!' },
    admin: { email: 'admin@harmonia.app', password: 'Harmonia123!' },
  };
  email.value = map[role].email;
  password.value = map[role].password;
}
</script>

<template>
  <div class="space-y-6 mt-6">
    <div>
      <h2 class="text-2xl font-bold text-slate-900">Sign in</h2>
      <p class="text-slate-500 text-sm mt-1">Welcome back to your practice room.</p>
    </div>

    <form class="space-y-4" @submit.prevent="onSubmit">
      <div>
        <label class="field-label">Email</label>
        <input
          v-model="email"
          type="email"
          autocomplete="email"
          placeholder="you@example.com"
          class="field-input"
        />
      </div>
      <div>
        <label class="field-label">Password</label>
        <div class="relative">
          <input
            v-model="password"
            :type="showPwd ? 'text' : 'password'"
            autocomplete="current-password"
            placeholder="••••••••"
            class="field-input pr-12"
          />
          <button
            type="button"
            class="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-brand-600 font-semibold"
            @click="showPwd = !showPwd"
          >
            {{ showPwd ? 'Hide' : 'Show' }}
          </button>
        </div>
      </div>

      <button type="submit" class="btn-primary w-full" :disabled="loading">
        <span v-if="loading">Signing in…</span>
        <span v-else>Sign in</span>
      </button>
    </form>

    <div class="text-center text-sm text-slate-500">
      Don't have an account?
      <RouterLink to="/auth/register/student" class="text-brand-600 font-semibold">Sign up</RouterLink>
    </div>

    <div class="border-t border-slate-200 pt-5">
      <div class="text-xs uppercase tracking-wider text-slate-400 mb-3 text-center">Demo accounts</div>
      <div class="grid grid-cols-3 gap-2">
        <button class="btn-ghost text-xs py-2" @click="fillDemo('student')">Student</button>
        <button class="btn-ghost text-xs py-2" @click="fillDemo('instructor')">Instructor</button>
        <button class="btn-ghost text-xs py-2" @click="fillDemo('admin')">Admin</button>
      </div>
    </div>

    <div class="text-center text-xs text-slate-500">
      Instructor?
      <RouterLink to="/auth/register/instructor" class="text-brand-600 font-semibold">Apply here</RouterLink>
    </div>
  </div>
</template>
