import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { getInitials } from '../../utils/resumeFormat';
import BrandMark from '../BrandMark';
import './Sidebar.css';

const NAV_ITEMS = [
  {
    to: '/dashboard',
    label: 'Overview',
    shortLabel: 'Overview',
    icon: 'M4 5h7v7H4zM13 5h7v4h-7zM13 11h7v8h-7zM4 14h7v5H4z',
  },
  {
    to: '/upload',
    label: 'Upload resumes',
    shortLabel: 'Upload',
    icon: 'M12 15V4m0 0L8 8m4-4l4 4M5 15v3a2 2 0 002 2h10a2 2 0 002-2v-3',
  },
  {
    to: '/results',
    label: 'Candidates',
    shortLabel: 'Candidates',
    icon: 'M16 19v-1a4 4 0 00-4-4H8a4 4 0 00-4 4v1M10 10a3 3 0 100-6 3 3 0 000 6zM20 19v-1a4 4 0 00-3-3.87M15 4.13a3 3 0 010 5.74',
  },
];

const Sidebar = ({ collapsed }) => {
  const { user, logout } = useAuth();
  const displayName = user?.fullName || user?.email || '';

  return (
    <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
      <div className="sidebar-brand">
        <BrandMark />
        <span className="brand-name">Smart Resume Parser</span>
      </div>

      <nav className="sidebar-nav" aria-label="Primary">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            title={collapsed ? item.label : undefined}
          >
            <svg className="nav-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d={item.icon} />
            </svg>
            <span className="nav-label">{item.label}</span>
            {/* Shown instead of the full label in the phone tab bar */}
            <span className="nav-label-short" aria-hidden="true">
              {item.shortLabel}
            </span>
          </NavLink>
        ))}
      </nav>

      {/* Always shown, so Log out stays available even if the stored user details are missing */}
      <div className="sidebar-account">
        <div className="account-avatar" aria-hidden="true">
          {getInitials(displayName || 'You')}
        </div>
        <div className="account-copy">
          <span className="account-name">{user?.fullName || 'Your account'}</span>
          {user?.email && (
            <span className="account-email" title={user.email}>
              {user.email}
            </span>
          )}
        </div>
        <button className="icon-button account-logout" type="button" onClick={logout} aria-label="Log out" title="Log out">
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M15 12H4m0 0l3.5-3.5M4 12l3.5 3.5M10 5V4a1 1 0 011-1h8a1 1 0 011 1v16a1 1 0 01-1 1h-8a1 1 0 01-1-1v-1" />
          </svg>
          <span className="nav-label-short" aria-hidden="true">
            Log out
          </span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
