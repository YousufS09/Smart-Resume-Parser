import React, { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { extractErrorMessage } from '../../services/resumeApi';
import './AuthPage.css';

const MIN_PASSWORD_LENGTH = 8;

// mode is 'login' or 'register'
const AuthPage = ({ mode }) => {
  const isRegister = mode === 'register';
  const { isAuthenticated, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ fullName: '', email: '', password: '' });
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const redirectTo = location.state?.from?.pathname || '/dashboard';

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  const updateField = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(null);

    if (isRegister && form.password.length < MIN_PASSWORD_LENGTH) {
      setError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
      return;
    }

    setIsSubmitting(true);

    try {
      if (isRegister) {
        await register({ fullName: form.fullName.trim(), email: form.email.trim(), password: form.password });
      } else {
        await login({ email: form.email.trim(), password: form.password });
      }
      navigate(redirectTo, { replace: true });
    } catch (requestError) {
      setError(extractErrorMessage(requestError));
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <form className="auth-card card" onSubmit={handleSubmit} noValidate>
        <div className="auth-heading">
          <span className="auth-eyebrow">Resume intelligence workspace</span>
          <h1 className="page-title">{isRegister ? 'Create your account' : 'Log in'}</h1>
          <p className="page-subtitle">
            {isRegister
              ? 'Your uploaded resumes are private to your account.'
              : 'Log in to see and manage your parsed resumes.'}
          </p>
        </div>

        {error && (
          <div className="notice notice-error" role="alert">
            {error}
          </div>
        )}

        {isRegister && (
          <label className="form-field">
            <span>Full name</span>
            <input type="text" autoComplete="name" value={form.fullName} onChange={updateField('fullName')} />
          </label>
        )}

        <label className="form-field">
          <span>Email</span>
          <input type="email" autoComplete="email" required value={form.email} onChange={updateField('email')} />
        </label>

        <div className="form-field">
          <label htmlFor="auth-password">Password</label>
          <input
            id="auth-password"
            type="password"
            autoComplete={isRegister ? 'new-password' : 'current-password'}
            required
            minLength={isRegister ? MIN_PASSWORD_LENGTH : undefined}
            aria-describedby={isRegister ? 'auth-password-hint' : undefined}
            value={form.password}
            onChange={updateField('password')}
          />
          {isRegister && <small id="auth-password-hint">At least {MIN_PASSWORD_LENGTH} characters.</small>}
        </div>

        <button className="primary-button auth-submit" type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Please wait...' : isRegister ? 'Create account' : 'Log in'}
        </button>

        <p className="auth-switch">
          {isRegister ? 'Already have an account? ' : 'New here? '}
          <Link to={isRegister ? '/login' : '/register'} state={location.state}>
            {isRegister ? 'Log in' : 'Create an account'}
          </Link>
        </p>
      </form>
    </div>
  );
};

export default AuthPage;
