// Light / dark theme. The choice ('light', 'dark' or 'system') is kept in localStorage;
// 'system' follows the operating system setting. index.html applies it before the first paint.

export const THEME_KEY = 'resumeai.theme';
export const THEME_CHOICES = ['light', 'dark', 'system'];

const darkQuery = () =>
  typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

export const getThemeChoice = () => {
  try {
    const stored = window.localStorage.getItem(THEME_KEY);
    return THEME_CHOICES.includes(stored) ? stored : 'system';
  } catch {
    return 'system';
  }
};

export const resolveTheme = (choice) => {
  if (choice === 'light' || choice === 'dark') {
    return choice;
  }
  return darkQuery()?.matches ? 'dark' : 'light';
};

export const applyTheme = (choice) => {
  const theme = resolveTheme(choice);
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#141a19' : '#f2f4f3');
  return theme;
};

export const saveThemeChoice = (choice) => {
  try {
    window.localStorage.setItem(THEME_KEY, choice);
  } catch {
    // Storage can be unavailable (private mode); the theme still applies for this visit
  }
  applyTheme(choice);
};

/** Re-applies the theme when the OS setting changes while 'system' is chosen. Returns an unsubscribe function. */
export const watchSystemTheme = () => {
  const query = darkQuery();
  if (!query) {
    return () => {};
  }
  const onChange = () => {
    if (getThemeChoice() === 'system') {
      applyTheme('system');
    }
  };
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};
