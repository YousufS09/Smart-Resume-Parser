import { createContext, useContext } from 'react';

// Kept apart from AuthProvider so that file exports only a component (React Fast Refresh).
export const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return context;
};
