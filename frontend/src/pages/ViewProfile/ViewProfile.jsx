import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { extractErrorMessage, resumeApi } from '../../services/resumeApi';
import {
  formatDateTime,
  formatPercent,
  getCandidateName,
  getConfidence,
  getInitials,
  toSafeUrl,
} from '../../utils/resumeFormat';
import ConfidencePill from '../../components/ConfidencePill';
import EditProfileForm from './EditProfileForm';
import './ViewProfile.css';

const Missing = () => <span className="missing-value">Not found</span>;

const formatMonth = (value) => {
  if (!value) {
    return null;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
};

const dateRange = (start, end, current) => {
  const from = formatMonth(start);
  const to = current ? 'Present' : formatMonth(end);
  if (!from && !to) {
    return 'Dates not found';
  }
  return `${from || '?'} to ${to || '?'}`;
};

// "Backend Engineer at Northwind" from the first (most recent) role, if there is one
const experienceHeadline = (experience) => {
  const latest = experience[0];
  if (!latest) {
    return null;
  }
  const title = latest.job_title || latest.role;
  const company = latest.company_name || latest.company;
  return [title, company].filter(Boolean).join(' at ') || null;
};

const ExternalLink = ({ value }) => {
  const url = toSafeUrl(value);

  if (!url) {
    return fieldValue(value);
  }

  return (
    <a href={url} target="_blank" rel="noopener noreferrer">
      {value}
    </a>
  );
};

const fieldValue = (value) => {
  if (Array.isArray(value)) {
    return value.length ? value.join(', ') : 'Not available';
  }

  if (value === null || value === undefined || value === '') {
    return 'Not available';
  }

  return value;
};

const ViewProfile = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [resume, setResume] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [pendingAction, setPendingAction] = useState(null);
  const [actionNotice, setActionNotice] = useState(null);
  // ?edit=1 (the "Review & edit" link after parsing) opens the profile in edit mode
  const [searchParams, setSearchParams] = useSearchParams();
  const isEditing = searchParams.get('edit') === '1';
  const setIsEditing = (editing) => setSearchParams(editing ? { edit: '1' } : {}, { replace: true });

  const handleDownload = async () => {
    setPendingAction('download');
    setActionNotice(null);

    try {
      await resumeApi.downloadResumeFile(id, resume?.originalName || 'resume');
    } catch (requestError) {
      setActionNotice({ type: 'error', text: extractErrorMessage(requestError) });
    } finally {
      setPendingAction(null);
    }
  };

  const handleSave = async (data) => {
    setPendingAction('save');
    setActionNotice(null);

    try {
      const response = await resumeApi.updateResume(id, data);
      setResume(response.data);
      setIsEditing(false);
      setActionNotice({ type: 'success', text: 'Profile changes saved.' });
    } catch (requestError) {
      setActionNotice({ type: 'error', text: extractErrorMessage(requestError) });
    } finally {
      setPendingAction(null);
    }
  };

  const handleReparse = async () => {
    // Re-parsing replaces the stored data, including manual edits
    if (!window.confirm('Parse the original file again? Any manual edits to this profile will be replaced.')) {
      return;
    }

    setPendingAction('reparse');
    setActionNotice(null);

    try {
      const response = await resumeApi.reparseResume(id);
      setResume(response.data);
      setActionNotice({ type: 'success', text: 'Resume parsed again and the profile was updated.' });
    } catch (requestError) {
      setActionNotice({ type: 'error', text: extractErrorMessage(requestError) });
    } finally {
      setPendingAction(null);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this resume and its parsed data? This cannot be undone.')) {
      return;
    }

    setPendingAction('delete');
    setActionNotice(null);

    try {
      await resumeApi.deleteResume(id);
      navigate('/results', { replace: true });
    } catch (requestError) {
      setActionNotice({ type: 'error', text: extractErrorMessage(requestError) });
      setPendingAction(null);
    }
  };

  useEffect(() => {
    const loadResume = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const response = await resumeApi.getParsedResumeById(id);
        setResume(response.data);
      } catch (requestError) {
        setError(extractErrorMessage(requestError));
      } finally {
        setIsLoading(false);
      }
    };

    loadResume();
  }, [id]);

  const parsedSkills = useMemo(() => {
    return Array.isArray(resume?.data?.skills) ? resume.data.skills : [];
  }, [resume]);

  const parsedExperience = useMemo(() => {
    return Array.isArray(resume?.data?.experience) ? resume.data.experience : [];
  }, [resume]);

  const parsedEducation = useMemo(() => {
    return Array.isArray(resume?.data?.education) ? resume.data.education : [];
  }, [resume]);

  const parsedProjects = useMemo(() => {
    return Array.isArray(resume?.data?.projects) ? resume.data.projects : [];
  }, [resume]);

  const parsedCertifications = useMemo(() => {
    return Array.isArray(resume?.data?.certifications) ? resume.data.certifications : [];
  }, [resume]);

  const candidateName = getCandidateName(resume);

  const backLink = (
    <Link className="back-link" to="/results">
      <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 18l-6-6 6-6" />
      </svg>
      Candidates
    </Link>
  );

  if (isLoading) {
    return (
      <div className="view-profile-page">
        {backLink}
        <div className="card profile-state" role="status">
          Loading profile…
        </div>
      </div>
    );
  }

  if (error || !resume) {
    return (
      <div className="view-profile-page">
        {backLink}
        <div className="card profile-state">
          <h1 className="page-title">{error ? 'This profile could not be loaded' : 'Profile not found'}</h1>
          <p className="page-subtitle">{error || 'It may have been deleted. Go back to the candidate list and pick another one.'}</p>
          <button className="secondary-button" onClick={() => navigate('/results')}>
            Back to candidates
          </button>
        </div>
      </div>
    );
  }

  const personal = resume.data?.personalInfo || {};
  const busy = pendingAction !== null;

  return (
    <div className="view-profile-page">
      {backLink}

      <header className="profile-header">
        <div className="profile-avatar" aria-hidden="true">
          {getInitials(candidateName)}
        </div>
        <div className="profile-heading">
          <h1 className="profile-name">
            <span className="highlight-mark">{candidateName}</span>
          </h1>
          <div className="profile-subline">
            {experienceHeadline(parsedExperience) && <span>{experienceHeadline(parsedExperience)}</span>}
            {personal.location && <span>{personal.location}</span>}
            <ConfidencePill value={getConfidence(resume)} />
          </div>
        </div>
        <div className="profile-actions">
          <button
            className="primary-button"
            onClick={() => {
              setActionNotice(null);
              setIsEditing(true);
            }}
            disabled={busy || isEditing}
          >
            Edit profile
          </button>
          <button className="secondary-button" onClick={handleDownload} disabled={busy}>
            {pendingAction === 'download' ? 'Downloading…' : 'Download original'}
          </button>
          <button className="secondary-button" onClick={handleReparse} disabled={busy || isEditing}>
            {pendingAction === 'reparse' ? 'Parsing again…' : 'Parse again'}
          </button>
          <button className="secondary-button danger-button" onClick={handleDelete} disabled={busy}>
            {pendingAction === 'delete' ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      </header>

      {actionNotice && (
        <div className={`notice notice-${actionNotice.type}`} role={actionNotice.type === 'error' ? 'alert' : 'status'}>
          {actionNotice.text}
        </div>
      )}

      {isEditing ? (
        <EditProfileForm
          data={resume.data}
          onSave={handleSave}
          onCancel={() => setIsEditing(false)}
          isSaving={pendingAction === 'save'}
        />
      ) : (
        <div className="profile-layout">
          <div className="profile-main">
            {personal.summary && (
              <section className="profile-card card">
                <h2 className="section-title">Summary</h2>
                <p className="summary-text">{personal.summary}</p>
              </section>
            )}

            <section className="profile-card card">
              <div className="section-header">
                <h2 className="section-title">Experience</h2>
                <span className="section-count">{parsedExperience.length}</span>
              </div>
              {parsedExperience.length > 0 ? (
                <ol className="timeline">
                  {parsedExperience.map((experience, index) => (
                    <li key={`${resume.id}-exp-${index}`} className="timeline-item">
                      <div className="stack-title">{experience.job_title || experience.role || 'Role not found'}</div>
                      <div className="stack-subtitle">
                        {[experience.company_name || experience.company, experience.employment_type].filter(Boolean).join(', ') ||
                          'Company not found'}
                      </div>
                      <div className="stack-meta">{dateRange(experience.start_date, experience.end_date, experience.currently_working)}</div>
                      {experience.description && <p className="stack-description">{experience.description}</p>}
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="empty-copy">No experience was found in this resume.</p>
              )}
            </section>

            <section className="profile-card card">
              <div className="section-header">
                <h2 className="section-title">Projects</h2>
                <span className="section-count">{parsedProjects.length}</span>
              </div>
              {parsedProjects.length > 0 ? (
                <div className="stack-list">
                  {parsedProjects.map((project, index) => (
                    <article key={`${resume.id}-project-${index}`} className="stack-card">
                      <div className="stack-title">{project.project_name || project.name || 'Untitled project'}</div>
                      {project.technologies_used && <div className="stack-subtitle">{fieldValue(project.technologies_used)}</div>}
                      {project.project_description && <p className="stack-description">{project.project_description}</p>}
                      {(project.github_link || project.project_link) && (
                        <div className="stack-links">
                          {project.github_link && <ExternalLink value={project.github_link} />}
                          {project.project_link && <ExternalLink value={project.project_link} />}
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              ) : (
                <p className="empty-copy">No projects were found in this resume.</p>
              )}
            </section>

            <section className="profile-card card">
              <div className="section-header">
                <h2 className="section-title">Education</h2>
                <span className="section-count">{parsedEducation.length}</span>
              </div>
              {parsedEducation.length > 0 ? (
                <div className="stack-list">
                  {parsedEducation.map((education, index) => (
                    <article key={`${resume.id}-edu-${index}`} className="stack-card">
                      <div className="stack-title">{education.institution_name || 'Institution not found'}</div>
                      <div className="stack-subtitle">
                        {[education.degree, education.specialization].filter(Boolean).join(', ') || 'Degree not found'}
                      </div>
                      <div className="stack-meta">
                        {[
                          education.start_year || education.end_year
                            ? `${education.start_year || '?'} to ${education.end_year || '?'}`
                            : null,
                          education.cgpa ? `CGPA ${education.cgpa}` : null,
                        ]
                          .filter(Boolean)
                          .join(', ')}
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <p className="empty-copy">No education was found in this resume.</p>
              )}
            </section>

            <section className="profile-card card">
              <div className="section-header">
                <h2 className="section-title">Certifications</h2>
                <span className="section-count">{parsedCertifications.length}</span>
              </div>
              {parsedCertifications.length > 0 ? (
                <div className="stack-list">
                  {parsedCertifications.map((certification, index) => (
                    <article key={`${resume.id}-cert-${index}`} className="stack-card">
                      <div className="stack-title">{certification.certification_name || 'Certification not found'}</div>
                      {certification.issuing_organization && (
                        <div className="stack-subtitle">{certification.issuing_organization}</div>
                      )}
                      {(certification.issue_date || certification.expiry_date) && (
                        <div className="stack-meta">
                          {certification.issue_date ? `Issued ${String(certification.issue_date).slice(0, 10)}` : ''}
                          {certification.issue_date && certification.expiry_date ? ', ' : ''}
                          {certification.expiry_date ? `expires ${String(certification.expiry_date).slice(0, 10)}` : ''}
                        </div>
                      )}
                      {certification.credential_id && (
                        <div className="stack-meta">Credential ID {certification.credential_id}</div>
                      )}
                    </article>
                  ))}
                </div>
              ) : (
                <p className="empty-copy">No certifications were found in this resume.</p>
              )}
            </section>
          </div>

          <aside className="profile-side">
            <section className="profile-card card">
              <h2 className="section-title">Contact</h2>
              <dl className="detail-list">
                <div className="detail-row">
                  <dt>Email</dt>
                  <dd>{personal.email ? <a href={`mailto:${personal.email}`}>{personal.email}</a> : <Missing />}</dd>
                </div>
                <div className="detail-row">
                  <dt>Phone</dt>
                  <dd>{personal.phone || <Missing />}</dd>
                </div>
                <div className="detail-row">
                  <dt>LinkedIn</dt>
                  <dd>{personal.linkedin ? <ExternalLink value={personal.linkedin} /> : <Missing />}</dd>
                </div>
                <div className="detail-row">
                  <dt>GitHub</dt>
                  <dd>{personal.github ? <ExternalLink value={personal.github} /> : <Missing />}</dd>
                </div>
                <div className="detail-row">
                  <dt>Portfolio</dt>
                  <dd>{personal.portfolio ? <ExternalLink value={personal.portfolio} /> : <Missing />}</dd>
                </div>
              </dl>
            </section>

            <section className="profile-card card">
              <div className="section-header">
                <h2 className="section-title">Skills</h2>
                <span className="section-count">{parsedSkills.length}</span>
              </div>
              {parsedSkills.length > 0 ? (
                <div className="pill-wrap">
                  {parsedSkills.map((skill, index) => (
                    <Link
                      key={`${skill}-${index}`}
                      className="skill-pill"
                      to={`/results?skill=${encodeURIComponent(skill)}`}
                      title={`Candidates with ${skill}`}
                    >
                      {skill}
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="empty-copy">No skills were found in this resume.</p>
              )}
            </section>

            <section className="profile-card card">
              <h2 className="section-title">Source</h2>
              <dl className="detail-list">
                <div className="detail-row">
                  <dt>File</dt>
                  <dd className="break">{fieldValue(resume.originalName)}</dd>
                </div>
                <div className="detail-row">
                  <dt>Parsed</dt>
                  <dd>{formatDateTime(resume.parsedAt || resume.uploadedAt)}</dd>
                </div>
                <div className="detail-row">
                  <dt>Confidence</dt>
                  <dd>{formatPercent(getConfidence(resume))}</dd>
                </div>
                <div className="detail-row">
                  <dt>Resume ID</dt>
                  <dd>{resume.id}</dd>
                </div>
              </dl>
              <details className="raw-data">
                <summary>Show raw extracted data</summary>
                <pre className="json-preview">{JSON.stringify(resume.data || {}, null, 2)}</pre>
              </details>
            </section>
          </aside>
        </div>
      )}
    </div>
  );
};

export default ViewProfile;
