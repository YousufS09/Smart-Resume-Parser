import React from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../../context/AuthContext';
import { useAuth } from '../../context/useAuth';
import RequireAuth from '../../components/RequireAuth';
import { authApi } from '../../services/resumeApi';
import { getStoredToken } from '../../services/authStorage';
import AuthPage from './AuthPage';

const renderApp = (initialPath) =>
  render(
    <AuthProvider>
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/register" element={<AuthPage mode="register" />} />
          <Route element={<RequireAuth />}>
            <Route path="/results" element={<p>Private results</p>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );

const fillAndSubmit = (fields, buttonName) => {
  for (const [label, value] of Object.entries(fields)) {
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  }
  fireEvent.click(screen.getByRole('button', { name: buttonName }));
};

describe('Login and protected routes', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('a logged-out visitor is sent to the login page', () => {
    renderApp('/results');

    expect(screen.getByRole('heading', { name: 'Log in' })).toBeTruthy();
    expect(screen.queryByText('Private results')).toBeNull();
  });

  test('logging in stores the token and returns to the page that was asked for', async () => {
    const loginSpy = vi.spyOn(authApi, 'login').mockResolvedValue({
      token: 'token-123',
      user: { id: 1, email: 'jane@example.com', fullName: 'Jane' },
    });

    renderApp('/results');
    fillAndSubmit({ Email: ' jane@example.com ', Password: 'secret-password' }, 'Log in');

    await waitFor(() => expect(screen.getByText('Private results')).toBeTruthy());
    expect(loginSpy).toHaveBeenCalledWith({ email: 'jane@example.com', password: 'secret-password' });
    expect(getStoredToken()).toBe('token-123');
  });

  test('after clicking Log out, the next login starts at the dashboard, not the previous page', async () => {
    vi.spyOn(authApi, 'login').mockResolvedValue({ token: 'token-2', user: { id: 2, email: 'b@example.com' } });
    window.localStorage.setItem('resumeai.authToken', 'token-1');

    const LogoutButton = () => {
      const { logout } = useAuth();
      return <button onClick={logout}>Log out</button>;
    };

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/results']}>
          <Routes>
            <Route path="/login" element={<AuthPage mode="login" />} />
            <Route path="/dashboard" element={<p>Dashboard home</p>} />
            <Route element={<RequireAuth />}>
              <Route path="/results" element={<LogoutButton />} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Log out' }));
    fillAndSubmit({ Email: 'b@example.com', Password: 'another-password' }, 'Log in');

    await waitFor(() => expect(screen.getByText('Dashboard home')).toBeTruthy());
  });

  test('a failed login shows the server message and stays on the page', async () => {
    vi.spyOn(authApi, 'login').mockRejectedValue(new Error('Incorrect email or password.'));

    renderApp('/login');
    fillAndSubmit({ Email: 'jane@example.com', Password: 'wrong' }, 'Log in');

    expect((await screen.findByRole('alert')).textContent).toBe('Incorrect email or password.');
    expect(getStoredToken()).toBeNull();
  });

  test('registration checks the password length before calling the API', () => {
    const registerSpy = vi.spyOn(authApi, 'register');

    renderApp('/register');
    fillAndSubmit({ Email: 'new@example.com', Password: 'short' }, 'Create account');

    expect(screen.getByRole('alert').textContent).toMatch(/at least 8 characters/);
    expect(registerSpy).not.toHaveBeenCalled();
  });
});
