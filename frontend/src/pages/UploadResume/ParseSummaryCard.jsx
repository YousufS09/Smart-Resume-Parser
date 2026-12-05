import React from 'react';
import { Link } from 'react-router-dom';
import ConfidencePill from '../../components/ConfidencePill';
import { getConfidence } from '../../utils/resumeFormat';
import { CANDIDATE_STATUS_TEXT, getMissingFields, PARSER_LABELS, summarizeProfile } from '../../utils/parseSummary';

const Fact = ({ label, children }) => (
  <div>
    <div className="result-label">{label}</div>
    <div className="result-value">{children || 'Not found'}</div>
  </div>
);

// Summary of the most recently parsed resume, shown under the upload list
const ParseSummaryCard = ({ resume, onClear }) => {
  const data = resume.data || {};
  const summary = summarizeProfile(data);
  const missing = getMissingFields(data);
  const parser = PARSER_LABELS[resume.parseInfo?.parser];
  const statusText = CANDIDATE_STATUS_TEXT[resume.parseInfo?.candidateStatus];

  return (
    <div className="card result-preview">
      <div className="card-header result-header">
        <div>
          <div className="result-kicker">Just parsed</div>
          <h2>
            <span className="highlight-mark">{data.personalInfo?.name || resume.originalName || 'Unnamed candidate'}</span>
          </h2>
          <div className="result-subtitle">
            {resume.originalName && <span>{resume.originalName}</span>}
            {parser && <span>{parser}</span>}
          </div>
        </div>
        <ConfidencePill value={getConfidence(resume)} />
      </div>

      <div className="card-body">
        {statusText && <div className="notice notice-info">{statusText}</div>}

        <div className="result-grid">
          <Fact label="Email">{data.personalInfo?.email}</Fact>
          <Fact label="Phone">{data.personalInfo?.phone}</Fact>
          <Fact label="Latest role">{summary.latestRole}</Fact>
          <Fact label="Education">{summary.education}</Fact>
        </div>

        <div className="result-section">
          <div className="result-label">Top skills</div>
          {summary.topSkills.length > 0 ? (
            <div className="result-skills">
              {summary.topSkills.map((skill) => (
                <span key={skill} className="skill-chip">
                  {skill}
                </span>
              ))}
              {summary.extraSkillCount > 0 && <span className="result-more">+{summary.extraSkillCount} more</span>}
            </div>
          ) : (
            <div className="result-value">Not found</div>
          )}
        </div>

        <div className="result-counts">
          <span>{summary.counts.experience} experience</span>
          <span>{summary.counts.projects} projects</span>
          <span>{summary.counts.certifications} certifications</span>
        </div>

        {missing.length > 0 && (
          <div className="notice notice-warning result-missing">
            Not found in this resume: {missing.join(', ')}. You can add them with Review &amp; edit.
          </div>
        )}
      </div>

      <div className="card-footer result-footer">
        <button className="text-button" onClick={onClear}>
          Dismiss
        </button>
        <div className="result-actions">
          <Link className="secondary-button" to={`/results/${resume.id}?edit=1`}>
            Review &amp; edit
          </Link>
          <Link className="primary-button" to={`/results/${resume.id}`}>
            View profile
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ParseSummaryCard;
