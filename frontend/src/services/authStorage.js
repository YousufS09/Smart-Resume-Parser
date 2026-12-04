// Keeps the login token in localStorage so a page refresh does not log the user out.
// Storage can be unavailable (private mode, blocked site data), so every access is guarded.

const TOKEN_KEY = 'resumeai.authToken';
const USER_KEY = 'resumeai.authUser';

export const getStoredToken = () => {
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};

export const getStoredUser = () => {
  try {
    const raw = window.localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const storeSession = (token, user) => {
  try {
    window.localStorage.setItem(TOKEN_KEY, token);
    window.localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    // The session still works until the page is reloaded
  }
};

export const clearSession = () => {
  try {
    window.localStorage.removeItem(TOKEN_KEY);
    window.localStorage.removeItem(USER_KEY);
  } catch {
    // Nothing stored
  }
};
