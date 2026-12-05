import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { extractErrorMessage, resumeApi } from '../../services/resumeApi';
import {
  formatDateTime,
  getCandidateName,
  getConfidence,
  getConfidenceBand,
  getInitials,
  sortByMostRecent,
} from '../../utils/resumeFormat';
import { downloadCsv } from '../../utils/csvExport';
import ConfidencePill from '../../components/ConfidencePill';
import './ParsedResults.css';

const PAGE_SIZE = 20;

const CONFIDENCE_OPTIONS = [
  ['', 'All confidence'],
  ['high', 'High (90%+)'],
  ['medium', 'Medium (75–89%)'],
  ['low', 'Low (below 75%)'],
  ['none', 'No score'],
];

const SORTERS = {
  recent: (list) => sortByMostRecent(list),
  confidence: (list) => [...list].sort((a, b) => (getConfidence(b) ?? -1) - (getConfidence(a) ?? -1)),
  name: (list) => [...list].sort((a, b) => getCandidateName(a).localeCompare(getCandidateName(b))),
};

const SORT_OPTIONS = [
  ['recent', 'Most recent'],
  ['confidence', 'Highest confidence'],
  ['name', 'Name A–Z'],
];

const getExperienceSummary = (resume) => {
  const experience = resume?.data?.experience;
  if (!Array.isArray(experience) || experience.length === 0) {
    return 'None found';
  }

  return `${experience.length} role${experience.length === 1 ? '' : 's'}`;
};

const ParsedResults = () => {
  const navigate = useNavigate();
  // Search and filters live in the URL (?q=&confidence=&skill=&sort=) so the header search box can link here
  // and a filtered view can be bookmarked
  const [searchParams, setSearchParams] = useSearchParams();
  const searchTerm = searchParams.get('q') || '';
  const confidenceFilter = searchParams.get('confidence') || '';
  const skillFilter = searchParams.get('skill') || '';
  const sortKey = SORTERS[searchParams.get('sort')] ? searchParams.get('sort') : 'recent';

  const setParam = (key, value) => {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value) {
          next.set(key, value);
        } else {
          next.delete(key);
        }
        return next;
      },
      { replace: true }
    );
  };
  const setSearchTerm = (value) => setParam('q', value);
  const [page, setPage] = useState(0);
  const [resumes, setResumes] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const loadResumes = async (showRefreshing = false) => {
    if (showRefreshing) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }

    setError(null);

    try {
      const response = await resumeApi.getParsedResumes();
      setResumes(sortByMostRecent(response.data || []));
    } catch (requestError) {
      setError(extractErrorMessage(requestError));
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadResumes();
  }, []);

  // Skills across all resumes, most common first, for the skill filter
  const skillOptions = useMemo(() => {
    const counts = new Map();
    for (const resume of resumes) {
      for (const skill of Array.isArray(resume.data?.skills) ? resume.data.skills : []) {
        const key = skill.toLowerCase();
        const entry = counts.get(key) || { label: skill, count: 0 };
        entry.count += 1;
        counts.set(key, entry);
      }
    }
    return [...counts.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
  }, [resumes]);

  const filteredResumes = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    const skill = skillFilter.toLowerCase();

    const matches = resumes.filter((resume) => {
      const skills = Array.isArray(resume.data?.skills) ? resume.data.skills : [];

      if (confidenceFilter && getConfidenceBand(getConfidence(resume)).key !== confidenceFilter) {
        return false;
      }

      if (skill && !skills.some((entry) => entry.toLowerCase() === skill)) {
        return false;
      }

      if (!term) {
        return true;
      }

      const name = getCandidateName(resume).toLowerCase();
      const email = (resume.data?.personalInfo?.email || '').toLowerCase();
      const originalName = (resume.originalName || '').toLowerCase();
      return [name, email, skills.join(' ').toLowerCase(), originalName].some((value) => value.includes(term));
    });

    return SORTERS[sortKey](matches);
  }, [resumes, searchTerm, confidenceFilter, skillFilter, sortKey]);

  const hasFilters = Boolean(searchTerm || confidenceFilter || skillFilter);

  const handleExport = () => {
    const date = new Date().toISOString().slice(0, 10);
    downloadCsv(filteredResumes, `parsed-resumes-${date}.csv`);
  };

  // Back to the first page whenever the search or filters change
  useEffect(() => {
    setPage(0);
  }, [searchTerm, confidenceFilter, skillFilter, sortKey]);

  const pageCount = Math.max(1, Math.ceil(filteredResumes.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);
  const pagedResumes = filteredResumes.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE);

  // Each skill counted once, even when several resumes list it
  const uniqueSkillCount = skillOptions.length;

  return (
    <div className="results-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Candidates</h1>
          <p className="page-subtitle">
            {resumes.length} parsed {resumes.length === 1 ? 'resume' : 'resumes'} with {uniqueSkillCount} different {uniqueSkillCount === 1 ? 'skill' : 'skills'}.
            Open a candidate to review or correct their profile.
          </p>
        </div>
        <div className="page-actions">
          <button
            className="secondary-button"
            onClick={() => loadResumes(true)}
            disabled={isRefreshing}
          >
            {isRefreshing ? 'Refreshing…' : 'Refresh'}
          </button>
          <button className="secondary-button" onClick={handleExport} disabled={filteredResumes.length === 0}>
            {hasFilters ? `Export ${filteredResumes.length} as CSV` : 'Export CSV'}
          </button>
        </div>
      </div>

      <div className="results-filters">
        <div className="search-box">
          <svg className="search-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M21 21l-5.2-5.2M17 10.5a6.5 6.5 0 11-13 0 6.5 6.5 0 0113 0z" />
          </svg>
          <input
            type="search"
            placeholder="Name, email, skill or file name"
            aria-label="Search candidates"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <label className="filter-field">
          <span>Confidence</span>
          <select value={confidenceFilter} onChange={(e) => setParam('confidence', e.target.value)}>
            {CONFIDENCE_OPTIONS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="filter-field">
          <span>Skill</span>
          <select value={skillFilter} onChange={(e) => setParam('skill', e.target.value)}>
            <option value="">All skills</option>
            {skillFilter && !skillOptions.some((option) => option.label.toLowerCase() === skillFilter.toLowerCase()) && (
              <option value={skillFilter}>{skillFilter}</option>
            )}
            {skillOptions.map((option) => (
              <option key={option.label} value={option.label}>
                {option.label} ({option.count})
              </option>
            ))}
          </select>
        </label>
        <label className="filter-field">
          <span>Sort by</span>
          <select value={sortKey} onChange={(e) => setParam('sort', e.target.value === 'recent' ? '' : e.target.value)}>
            {SORT_OPTIONS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        {hasFilters && (
          <button className="text-button filter-clear" onClick={() => setSearchParams(sortKey === 'recent' ? {} : { sort: sortKey }, { replace: true })}>
            Clear filters
          </button>
        )}
      </div>

      {error && <div className="notice notice-error">{error}</div>}

      <div className="results-container card">
        <div className="table-responsive">
          <table className="results-table">
            <thead>
              <tr>
                <th scope="col">Candidate</th>
                <th scope="col">Email</th>
                <th scope="col">Experience</th>
                <th scope="col" className="numeric">Skills</th>
                <th scope="col">Confidence</th>
                <th scope="col">Parsed</th>
                <th scope="col">
                  <span className="visually-hidden">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {!isLoading && pagedResumes.map((resume) => (
                <tr key={resume.id}>
                  <td className="cell-candidate">
                    <div className="candidate-name-cell">
                      <div className="avatar-sm" aria-hidden="true">{getInitials(getCandidateName(resume))}</div>
                      <div className="candidate-text">
                        <div className="candidate-name">{getCandidateName(resume)}</div>
                        <div className="candidate-file">{resume.originalName || 'Uploaded resume'}</div>
                      </div>
                    </div>
                  </td>
                  <td data-label="Email" className={resume.data?.personalInfo?.email ? 'cell-email' : 'cell-missing'}>
                    {resume.data?.personalInfo?.email || 'Not found'}
                  </td>
                  <td data-label="Experience">{getExperienceSummary(resume)}</td>
                  <td data-label="Skills" className="numeric">{Array.isArray(resume.data?.skills) ? resume.data.skills.length : 0}</td>
                  <td data-label="Confidence"><ConfidencePill value={getConfidence(resume)} /></td>
                  <td data-label="Parsed" className="cell-date">{formatDateTime(resume.parsedAt || resume.uploadedAt)}</td>
                  <td className="cell-action">
                    <button className="text-button" onClick={() => navigate(`/results/${resume.id}`)}>
                      Open
                    </button>
                  </td>
                </tr>
              ))}

              {!isLoading && filteredResumes.length === 0 && (
                <tr>
                  <td colSpan="7" className="table-state">
                    <p>
                      {hasFilters
                        ? 'No candidates match these filters. Try a different search or clear the filters.'
                        : 'No candidates yet. Upload resumes to see them here.'}
                    </p>
                  </td>
                </tr>
              )}

              {isLoading && (
                <tr>
                  <td colSpan="7" className="table-state" role="status">
                    <p>Loading candidates…</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="card-footer pagination">
          <span className="text-muted">
            {filteredResumes.length === 0
              ? `0 of ${resumes.length} candidates`
              : `${currentPage * PAGE_SIZE + 1}–${currentPage * PAGE_SIZE + pagedResumes.length} of ${filteredResumes.length}${hasFilters ? ` matching (${resumes.length} total)` : ''}`}
          </span>
          <div className="pagination-controls">
            <button className="text-button" onClick={() => setPage(currentPage - 1)} disabled={currentPage === 0}>
              Previous
            </button>
            <span className="text-muted">Page {currentPage + 1} of {pageCount}</span>
            <button className="text-button" onClick={() => setPage(currentPage + 1)} disabled={currentPage >= pageCount - 1}>
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ParsedResults;
