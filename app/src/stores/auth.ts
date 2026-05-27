import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { api } from '@/api/client';
import type { AuthUser, LoginResponse, Role } from '@/api/types';

const TOKEN_KEY = 'harmonia.token';
const USER_KEY = 'harmonia.user';

export const useAuthStore = defineStore('auth', () => {
  const token = ref<string | null>(localStorage.getItem(TOKEN_KEY));
  const user = ref<AuthUser | null>(
    (() => {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? (JSON.parse(raw) as AuthUser) : null;
    })(),
  );

  const isAuthenticated = computed(() => !!token.value && !!user.value);
  const role = computed<Role | null>(() => user.value?.role ?? null);
  const fullName = computed(() =>
    user.value ? `${user.value.firstName} ${user.value.lastName}` : '',
  );

  function persist() {
    if (token.value) localStorage.setItem(TOKEN_KEY, token.value);
    else localStorage.removeItem(TOKEN_KEY);
    if (user.value) localStorage.setItem(USER_KEY, JSON.stringify(user.value));
    else localStorage.removeItem(USER_KEY);
  }

  async function login(email: string, password: string): Promise<AuthUser> {
    const { data } = await api.post<LoginResponse>('/auth/login', { email, password });
    token.value = data.token;
    user.value = data.user;
    persist();
    return data.user;
  }

  async function registerStudent(payload: {
    username: string;
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    phoneNumber?: string;
    vocalRangeLow?: string;
    vocalRangeHigh?: string;
    voiceType?: string;
  }): Promise<AuthUser> {
    const { data } = await api.post<LoginResponse>('/auth/register/student', payload);
    token.value = data.token;
    user.value = data.user;
    persist();
    return data.user;
  }

  async function registerInstructor(payload: {
    username: string;
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    phoneNumber?: string;
    affiliation: string;
  }): Promise<{ userId: string; message: string }> {
    const { data } = await api.post<{ userId: string; message: string }>(
      '/auth/register/instructor',
      { ...payload, role: 'instructor' },
    );
    return data;
  }

  function logout(): void {
    token.value = null;
    user.value = null;
    persist();
  }

  return {
    token,
    user,
    isAuthenticated,
    role,
    fullName,
    login,
    registerStudent,
    registerInstructor,
    logout,
  };
});
