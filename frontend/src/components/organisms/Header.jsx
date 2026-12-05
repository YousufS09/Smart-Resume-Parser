import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import ThemeToggle from '../ThemeToggle';
import BrandMark from '../BrandMark';
import './Header.css';

const Header = ({ sidebarCollapsed, onToggleSidebar }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [query, setQuery] = useState('');

  // Searching opens the Candidates page filtered by the term (name, email, skill, or filename)
  const handleSearch = (event) => {
    event.preventDefault();
    const term = query.trim();
    navigate(term ? `/results?q=${encodeURIComponent(term)}` : '/results');
  };

  return (
    <header className="header">
      <button
        className="icon-button header-toggle"
        type="button"
        onClick={onToggleSidebar}
        aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        aria-expanded={!sidebarCollapsed}
      >
        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M4 5h16v14H4zM9 5v14" />
        </svg>
      </button>

      {/* Phones: the sidebar becomes a bottom tab bar, so the brand shows here */}
      <Link className="header-brand" to="/dashboard" aria-label="Smart Resume Parser, overview">
        <BrandMark />
        <span>Smart Resume Parser</span>
      </Link>

      <form className="header-search" role="search" onSubmit={handleSearch}>
        <svg className="search-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M21 21l-5.2-5.2M17 10.5a6.5 6.5 0 11-13 0 6.5 6.5 0 0113 0z" />
        </svg>
        <input
          type="search"
          placeholder="Search candidates by name, email or skill"
          className="search-input"
          aria-label="Search candidates"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </form>

      <div className="header-actions">
        <ThemeToggle />
        {location.pathname !== '/upload' && (
          <Link className="primary-button header-upload" to="/upload">
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 5v14M5 12h14" />
            </svg>
            Upload resumes
          </Link>
        )}
      </div>
    </header>
  );
};

export default Header;
