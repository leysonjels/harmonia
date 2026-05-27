import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';
import { useAuthStore } from '@/stores/auth';

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    redirect: () => {
      const raw = localStorage.getItem('harmonia.user');
      if (!raw) return '/auth/login';
      try {
        const u = JSON.parse(raw) as { role?: string };
        if (u.role === 'admin') return '/admin';
        if (u.role === 'instructor') return '/instructor';
        return '/dashboard';
      } catch {
        return '/auth/login';
      }
    },
  },
  {
    path: '/auth',
    component: () => import('@/views/auth/AuthLayout.vue'),
    children: [
      { path: '', redirect: '/auth/login' },
      { path: 'login', name: 'login', component: () => import('@/views/auth/LoginView.vue') },
      {
        path: 'register/student',
        name: 'register-student',
        component: () => import('@/views/auth/RegisterStudentView.vue'),
      },
      {
        path: 'register/instructor',
        name: 'register-instructor',
        component: () => import('@/views/auth/RegisterInstructorView.vue'),
      },
    ],
  },
  // Student flow ─────────────────────────────────────────────
  {
    path: '/',
    component: () => import('@/views/AppLayout.vue'),
    meta: { requiresAuth: true, roles: ['student'] },
    children: [
      { path: 'dashboard', name: 'dashboard', component: () => import('@/views/DashboardView.vue') },
      { path: 'practice', name: 'practice', component: () => import('@/views/PracticeView.vue') },
      { path: 'exercises', name: 'exercises', component: () => import('@/views/ExercisesView.vue') },
      {
        path: 'exercises/:id',
        name: 'exercise-detail',
        component: () => import('@/views/ExerciseDetailView.vue'),
      },
      { path: 'progress', name: 'progress', component: () => import('@/views/ProgressView.vue') },
      { path: 'feedback', name: 'feedback', component: () => import('@/views/FeedbackView.vue') },
      {
        path: 'notifications',
        name: 'notifications',
        component: () => import('@/views/NotificationsView.vue'),
      },
      { path: 'profile', name: 'profile', component: () => import('@/views/ProfileView.vue') },
      {
        path: 'sessions/:id/result',
        name: 'session-result',
        component: () => import('@/views/SessionResultView.vue'),
      },
    ],
  },
  // Instructor flow ──────────────────────────────────────────
  {
    path: '/instructor',
    component: () => import('@/views/AppLayout.vue'),
    meta: { requiresAuth: true, roles: ['instructor', 'admin'] },
    children: [
      {
        path: '',
        name: 'instructor-dashboard',
        component: () => import('@/views/instructor/InstructorDashboard.vue'),
      },
      {
        path: 'roster',
        name: 'instructor-roster',
        component: () => import('@/views/instructor/InstructorRoster.vue'),
      },
      {
        path: 'assignments',
        name: 'instructor-assignments',
        component: () => import('@/views/instructor/InstructorAssignments.vue'),
      },
      {
        path: 'profile',
        name: 'instructor-profile',
        component: () => import('@/views/ProfileView.vue'),
      },
    ],
  },
  // Admin flow ───────────────────────────────────────────────
  {
    path: '/admin',
    component: () => import('@/views/AppLayout.vue'),
    meta: { requiresAuth: true, roles: ['admin'] },
    children: [
      {
        path: '',
        name: 'admin-dashboard',
        component: () => import('@/views/admin/AdminDashboard.vue'),
      },
      {
        path: 'instructors',
        name: 'admin-instructors',
        component: () => import('@/views/admin/AdminInstructors.vue'),
      },
      { path: 'users', name: 'admin-users', component: () => import('@/views/admin/AdminUsers.vue') },
      {
        path: 'exercises',
        name: 'admin-exercises',
        component: () => import('@/views/admin/AdminExercises.vue'),
      },
      { path: 'profile', name: 'admin-profile', component: () => import('@/views/ProfileView.vue') },
    ],
  },
  { path: '/:pathMatch(.*)*', redirect: '/' },
];

export const router = createRouter({
  history: createWebHistory(),
  routes,
});

router.beforeEach((to) => {
  const auth = useAuthStore();
  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return { path: '/auth/login', query: { redirect: to.fullPath } };
  }
  const required = to.meta.roles as string[] | undefined;
  if (required && auth.user && !required.includes(auth.user.role)) {
    if (auth.user.role === 'admin') return { path: '/admin' };
    if (auth.user.role === 'instructor') return { path: '/instructor' };
    return { path: '/dashboard' };
  }
  if (to.path.startsWith('/auth') && auth.isAuthenticated && to.name !== undefined) {
    if (auth.user?.role === 'admin') return { path: '/admin' };
    if (auth.user?.role === 'instructor') return { path: '/instructor' };
    return { path: '/dashboard' };
  }
});
