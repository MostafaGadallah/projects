export const APP_NAME = 'PlanPulse';

export const STORAGE_KEYS = {
  THEME: 'planpulse_theme',
  AUTH_TOKEN: 'planpulse_auth_token',
} as const;

export const ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  REGISTER: '/register',
  DASHBOARD: '/dashboard',
  PROJECTS: '/projects',
  PROJECT_DETAIL: (id: string = ':projectId') => `/projects/${id}`,
  BOARD: (id: string = ':projectId') => `/projects/${id}/board`,
  PROFILE: '/profile',
} as const;
