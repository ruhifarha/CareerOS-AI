import type { AppPage } from '../types/career.ts';

export const PAGE_ROUTES: Record<AppPage, string> = {
  landing: '/home',
  dashboard: '/dashboard',
  profile: '/profile',
  discovery: '/discovery',
  roadmap: '/roadmap',
  'skill-gap': '/skill-gap',
  learning: '/learning',
  projects: '/projects',
  opportunities: '/opportunities',
  agent: '/agent',
};

const PATH_ALIASES: Record<string, AppPage> = {
  '/': 'dashboard',
  '/home': 'landing',
  '/landing': 'landing',
  '/overview': 'landing',
  '/dashboard': 'dashboard',
  '/workspace': 'dashboard',
  '/demo': 'dashboard',
  '/profile': 'profile',
  '/dashboard/profile': 'profile',
  '/discovery': 'discovery',
  '/careers': 'discovery',
  '/explore': 'discovery',
  '/dashboard/discovery': 'discovery',
  '/roadmap': 'roadmap',
  '/dashboard/roadmap': 'roadmap',
  '/skill-gap': 'skill-gap',
  '/skills': 'skill-gap',
  '/dashboard/skill-gap': 'skill-gap',
  '/learning': 'learning',
  '/dashboard/learning': 'learning',
  '/projects': 'projects',
  '/dashboard/projects': 'projects',
  '/opportunities': 'opportunities',
  '/dashboard/opportunities': 'opportunities',
  '/agent': 'agent',
  '/ai-agent': 'agent',
  '/dashboard/agent': 'agent',
};

export function parsePageFromPath(pathname: string): AppPage {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  const lower = normalized.toLowerCase();
  if (PATH_ALIASES[lower]) {
    return PATH_ALIASES[lower];
  }
  if (lower.startsWith('/dashboard/')) {
    return 'dashboard';
  }
  return 'landing';
}

export function syncUrlToPage(page: AppPage, replace = false): void {
  if (typeof window === 'undefined') return;
  const targetPath = PAGE_ROUTES[page];
  const currentPath = window.location.pathname.replace(/\/+$/, '') || '/';
  if (currentPath === targetPath) return;
  if (replace) {
    window.history.replaceState({ page }, '', targetPath);
  } else {
    window.history.pushState({ page }, '', targetPath);
  }
}
