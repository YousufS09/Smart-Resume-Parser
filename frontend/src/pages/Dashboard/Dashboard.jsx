import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { extractErrorMessage, resumeApi } from '../../services/resumeApi';
import {
  formatDateTime,
  formatPercent,
  getCandidateName,
  getConfidence,
  getConfidenceBand,
  getInitials,
  sortByMostRecent,
} from '../../utils/resumeFormat';
import ConfidencePill from '../../components/ConfidencePill';
import './Dashboard.css';

// Same bands as the confidence filter on the Candidates page
const BANDS = [
  { key: 'high', label: 'High', range: '90% and above' },
  { key: 'medium', label: 'Medium', range: '75% to 89%' },
  { key: 'low', label: 'Low', range: 'Below 75%' },
  { key: 'none', label: 'No score', range: 'Not scored' },
];

const Dashboard = () => {
  const navigate = useNavigate();
  const [resumes, setResumes] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadDashboardData = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await resumeApi.getParsedResumes();
      setResumes(sortByMostRecent(response.data || []));
    } catch (requestError) {
      setError(extractErrorMessage(requestError));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const stats = useMemo(() => {
    const total = resumes.length;
    const withEmail = resumes.filter((resume) => Boolean(resume.data?.personalInfo?.email)).length;
    // Resumes without a score are left out of the average instead of counting as 0%
    const scores = resumes.map(getConfidence).filter((value) => value !== null);
    const averageConfidence = scores.length ? scores.reduce((sum, value) => sum + value, 0) / scores.length : null;

    const bandCounts = Object.fromEntries(BANDS.map((band) => [band.key, 0]));
    for (const resume of resumes) {
      bandCounts[getConfidenceBand(getConfidence(resume)).key] += 1;
    }

    return {
      total,
      averageConfidence,
      needsReview: bandCounts.low,
      emailCoverage: total ? withEmail / total : null,
      bandCounts,
    };
  }, [resumes]);

  const topSkills = useMemo(() => {
    const counts = new Map();

    for (const resume of resumes) {
      const skills = Array.isArray(resume.data?.skills) ? resume.data.skills : [];
      for (const skill of skills) {
        const normalized = String(skill || '').trim();
        if (!normalized) {
          continue;
        }

        const key = normalized.toLowerCase();
        const current = counts.get(key) || { label: normalized, count: 0 };
        counts.set(key, { label: current.label, count: current.count + 1 });
      }
    }

    return [...counts.values()].sort((left, right) => right.count - left.count).slice(0, 8);
  }, [resumes]);

  const recentResumes = useMemo(() => resumes.slice(0, 6), [resumes]);
  const maxSkillCount = topSkills[0]?.count || 1;

  const header = (
    <div className="page-header">
      <div>
        <h1 className="page-title">Overview</h1>
        <p className="page-subtitle">Your parsed resumes, how complete they are, and what needs a second look.</p>
      </div>
    </div>
  );

  if (isLoading) {
    return (
      <div className="dashboard-page">
        {header}
        <div className="card dashboard-state" role="status">
          Loading your resumes…
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="dashboard-page">
        {header}
        <div className="card dashboard-state">
          <div className="notice notice-error">{error}</div>
          <button className="secondary-button" onClick={loadDashboardData}>
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (stats.total === 0) {
    return (
      <div className="dashboard-page">
        {header}
        <div className="card dashboard-empty">
          <h2>No resumes yet</h2>
          <p>
            Upload a PDF or DOCX resume. It is turned into a candidate profile with contact details, skills,
            experience and education that you can review and correct.
          </p>
          <Link className="primary-button" to="/upload">
            Upload your first resume
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-page">
      {header}

      <section className="metric-strip card" aria-label="Summary">
        <div className="metric">
          <span className="metric-label">Candidates</span>
          <span className="metric-value">{stats.total}</span>
          <span className="metric-note">Parsed resumes in your account</span>
        </div>
        <div className="metric">
          <span className="metric-label">Average confidence</span>
          <span className="metric-value">{formatPercent(stats.averageConfidence)}</span>
          <span className="metric-note">How completely fields were extracted</span>
        </div>
        <Link className="metric metric-link" to="/results?confidence=low">
          <span className="metric-label">Needs review</span>
          <span className={`metric-value ${stats.needsReview > 0 ? 'metric-value-attention' : ''}`}>
            {stats.needsReview}
          </span>
          <span className="metric-note">Confidence below 75%</span>
        </Link>
        <div className="metric">
          <span className="metric-label">Email found</span>
          <span className="metric-value">{formatPercent(stats.emailCoverage)}</span>
          <span className="metric-note">Profiles with a contact email</span>
        </div>
      </section>

      <div className="dashboard-columns">
        <section className="card recent-panel">
          <div className="card-header">
            <h2>Recently parsed</h2>
            <Link className="text-button" to="/results">
              All candidates
            </Link>
          </div>
          <ul className="recent-list">
            {recentResumes.map((resume) => {
              const name = getCandidateName(resume);
              const skillCount = Array.isArray(resume.data?.skills) ? resume.data.skills.length : 0;

              return (
                <li key={resume.id}>
                  <Link className="recent-row" to={`/results/${resume.id}`}>
                    <span className="recent-avatar" aria-hidden="true">
                      {getInitials(name)}
                    </span>
                    <span className="recent-main">
                      <span className="recent-name">{name}</span>
                      <span className="recent-meta">
                        {resume.data?.personalInfo?.email || 'No email found'}
                      </span>
                    </span>
                    <span className="recent-skills">
                      {skillCount} {skillCount === 1 ? 'skill' : 'skills'}
                    </span>
                    <ConfidencePill value={getConfidence(resume)} />
                    <span className="recent-date">{formatDateTime(resume.parsedAt || resume.uploadedAt)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        <div className="dashboard-side">
          <section className="card">
            <div className="card-header">
              <h2>Confidence</h2>
            </div>
            <div className="card-body">
              <div className="band-bar" aria-hidden="true">
                {BANDS.map((band) =>
                  stats.bandCounts[band.key] > 0 ? (
                    <span
                      key={band.key}
                      className={`band-segment band-${band.key}`}
                      style={{ flexGrow: stats.bandCounts[band.key] }}
                    />
                  ) : null
                )}
              </div>
              <ul className="band-legend">
                {BANDS.map((band) => (
                  <li key={band.key}>
                    <button
                      type="button"
                      className="band-row"
                      onClick={() => navigate(`/results?confidence=${band.key}`)}
                      disabled={stats.bandCounts[band.key] === 0}
                    >
                      <span className={`band-swatch band-${band.key}`} aria-hidden="true" />
                      <span className="band-name">{band.label}</span>
                      <span className="band-range">{band.range}</span>
                      <span className="band-count">{stats.bandCounts[band.key]}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section className="card">
            <div className="card-header">
              <h2>Top skills</h2>
            </div>
            <div className="card-body">
              {topSkills.length > 0 ? (
                <ol className="skill-rank">
                  {topSkills.map((skill) => (
                    <li key={skill.label}>
                      <Link className="skill-rank-row" to={`/results?skill=${encodeURIComponent(skill.label)}`}>
                        <span className="skill-rank-name">{skill.label}</span>
                        <span className="skill-rank-count">{skill.count}</span>
                        <span className="skill-rank-track" aria-hidden="true">
                          <span
                            className="skill-rank-fill"
                            style={{ width: `${Math.round((skill.count / maxSkillCount) * 100)}%` }}
                          />
                        </span>
                      </Link>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="empty-copy">No skills were found in your resumes yet.</p>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
