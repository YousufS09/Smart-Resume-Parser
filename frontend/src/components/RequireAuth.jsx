import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/useAuth';

// Sends logged-out visitors to /login and brings them back to the page they asked for afterwards.
// After an explicit "Log out" the page is not remembered: the next person to log in starts at the dashboard.
const RequireAuth = () => {
  const { isAuthenticated, loggedOutByUser } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={loggedOutByUser ? undefined : { from: location }} />;
  }

  return <Outlet />;
};

export default RequireAuth;
