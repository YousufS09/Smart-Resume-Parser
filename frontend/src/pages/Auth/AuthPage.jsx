import React, { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { extractErrorMessage } from '../../services/resumeApi';
import BrandMark from '../../components/BrandMark';
import ThemeToggle from '../../components/ThemeToggle';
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
      <div className="auth-form-column">
        <div className="auth-brand">
          <BrandMark />
          <span>Smart Resume Parser</span>
          <span className="auth-theme">
            <ThemeToggle />
          </span>
        </div>

        <form className="auth-card" onSubmit={handleSubmit} noValidate>
          <div className="auth-heading">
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

      <aside className="auth-showcase" aria-hidden="true">
        <div className="sample-resume">
          <p className="sample-name">
            <mark className="highlight-mark">Priya Raman</mark>
          </p>
          <p className="sample-line">
            Chennai | <mark className="highlight-mark">priya.raman@example.com</mark> | +91 98400 12345
          </p>
          <p className="sample-heading">Experience</p>
          <p className="sample-line">
            <mark className="highlight-mark">Backend Engineer</mark>, Northwind Logistics, 2021 to present
          </p>
          <p className="sample-text">Built the shipment tracking API used by 40 warehouse teams.</p>
          <p className="sample-heading">Skills</p>
          <p className="sample-line">
            <mark className="highlight-mark">Node.js</mark>, <mark className="highlight-mark">PostgreSQL</mark>,{' '}
            <mark className="highlight-mark">Docker</mark>, REST APIs
          </p>
        </div>
        <p className="auth-showcase-caption">
          Upload a PDF or DOCX resume and get the name, contact details, roles and skills as an editable profile.
        </p>
      </aside>
    </div>
  );
};

export default AuthPage;
