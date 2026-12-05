import React, { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { authApi, extractErrorMessage } from '../../services/resumeApi';
import BrandMark from '../../components/BrandMark';
import ThemeToggle from '../../components/ThemeToggle';
import './AuthPage.css';

const MIN_PASSWORD_LENGTH = 8;

const HEADINGS = {
  login: ['Log in', 'Log in to see and manage your parsed resumes.'],
  register: ['Create your account', 'Your uploaded resumes are private to your account.'],
  forgot: ['Reset your password', 'Enter your account email and we will send you a link to choose a new password.'],
  reset: ['Choose a new password', 'The link from your email works once, for one hour.'],
};

const SUBMIT_LABELS = {
  login: 'Log in',
  register: 'Create account',
  forgot: 'Send reset link',
  reset: 'Set new password',
};

// mode is 'login', 'register', 'forgot' (ask for a reset email) or 'reset' (set a new password from the emailed link)
const AuthPage = ({ mode }) => {
  const isRegister = mode === 'register';
  const isForgot = mode === 'forgot';
  const isReset = mode === 'reset';
  const needsNewPassword = isRegister || isReset;
  const { isAuthenticated, login, register, resetPassword } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const resetToken = searchParams.get('token') || '';
  const [form, setForm] = useState({ fullName: '', email: '', password: '' });
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const redirectTo = location.state?.from?.pathname || '/dashboard';

  if (isAuthenticated) {
    return <Navigate to={isReset ? '/dashboard' : redirectTo} replace />;
  }

  const updateField = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(null);
    setNotice(null);

    if (needsNewPassword && form.password.length < MIN_PASSWORD_LENGTH) {
      setError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
      return;
    }

    setIsSubmitting(true);

    try {
      if (isForgot) {
        setNotice(await authApi.forgotPassword({ email: form.email.trim() }));
        setIsSubmitting(false);
        return;
      }

      if (isReset) {
        await resetPassword({ token: resetToken, password: form.password });
        navigate('/dashboard', { replace: true });
        return;
      }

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

  const [title, subtitle] = HEADINGS[mode];
  const resetLinkMissing = isReset && !resetToken;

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
            <h1 className="page-title">{title}</h1>
            <p className="page-subtitle">{subtitle}</p>
          </div>

          {error && (
            <div className="notice notice-error" role="alert">
              {error}
            </div>
          )}

          {notice && (
            <div className="notice notice-success" role="status">
              {notice}
            </div>
          )}

          {resetLinkMissing ? (
            <div className="notice notice-error" role="alert">
              This page needs the link from your reset email. <Link to="/forgot-password">Ask for a new link</Link>.
            </div>
          ) : (
            <>
              {isRegister && (
                <label className="form-field">
                  <span>Full name</span>
                  <input type="text" autoComplete="name" value={form.fullName} onChange={updateField('fullName')} />
                </label>
              )}

              {!isReset && (
                <label className="form-field">
                  <span>Email</span>
                  <input type="email" autoComplete="email" required value={form.email} onChange={updateField('email')} />
                </label>
              )}

              {!isForgot && (
                <div className="form-field">
                  <div className="auth-label-row">
                    <label htmlFor="auth-password">{isReset ? 'New password' : 'Password'}</label>
                    {mode === 'login' && <Link to="/forgot-password">Forgot password?</Link>}
                  </div>
                  <input
                    id="auth-password"
                    type="password"
                    autoComplete={needsNewPassword ? 'new-password' : 'current-password'}
                    required
                    minLength={needsNewPassword ? MIN_PASSWORD_LENGTH : undefined}
                    aria-describedby={needsNewPassword ? 'auth-password-hint' : undefined}
                    value={form.password}
                    onChange={updateField('password')}
                  />
                  {needsNewPassword && <small id="auth-password-hint">At least {MIN_PASSWORD_LENGTH} characters.</small>}
                </div>
              )}

              <button className="primary-button auth-submit" type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Please wait...' : SUBMIT_LABELS[mode]}
              </button>
            </>
          )}

          <p className="auth-switch">
            {isForgot || isReset ? (
              <>
                Remembered it? <Link to="/login">Back to log in</Link>
              </>
            ) : (
              <>
                {isRegister ? 'Already have an account? ' : 'New here? '}
                <Link to={isRegister ? '/login' : '/register'} state={location.state}>
                  {isRegister ? 'Log in' : 'Create an account'}
                </Link>
              </>
            )}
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
