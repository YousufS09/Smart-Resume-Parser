// Summaries of a parsed resume's "data" field, shown right after parsing.
import { formatPercent, getConfidence } from './resumeFormat';

const hasText = (value) => typeof value === 'string' ? value.trim() !== '' : value !== null && value !== undefined;
const list = (value) => (Array.isArray(value) ? value : []);

// The same items the backend's confidence score checks, so the list explains a low score
const COMPLETENESS_CHECKS = [
  ['name', (data) => hasText(data.personalInfo?.name)],
  ['email', (data) => hasText(data.personalInfo?.email)],
  ['phone', (data) => hasText(data.personalInfo?.phone)],
  ['links or location', (data) =>
    [data.personalInfo?.linkedin, data.personalInfo?.github, data.personalInfo?.location].some(hasText)],
  ['skills', (data) => list(data.skills).length > 0],
  ['experience', (data) => list(data.experience).length > 0],
  ['education', (data) => list(data.education).length > 0],
];

/** Labels of the profile parts that were not found, e.g. ['phone', 'education']. */
export const getMissingFields = (data) =>
  data ? COMPLETENESS_CHECKS.filter(([, isPresent]) => !isPresent(data)).map(([label]) => label) : [];

const joinParts = (...parts) => parts.filter(hasText).join(' at ') || null;

/** Key facts for the post-parse summary card. */
export const summarizeProfile = (data) => {
  const experience = list(data?.experience);
  const education = list(data?.education);

  // Prefer the current job, otherwise the first one listed (resumes usually list the latest first)
  const latestJob = experience.find((job) => job.currently_working) || experience[0];
  const topEducation = education[0];

  return {
    latestRole: latestJob ? joinParts(latestJob.job_title, latestJob.company_name) : null,
    topSkills: list(data?.skills).slice(0, 5),
    extraSkillCount: Math.max(list(data?.skills).length - 5, 0),
    education: topEducation
      ? [topEducation.degree, topEducation.institution_name].filter(hasText).join(', ') || null
      : null,
    counts: {
      experience: experience.length,
      projects: list(data?.projects).length,
      certifications: list(data?.certifications).length,
    },
  };
};

export const PARSER_LABELS = {
  groq: 'AI parser (Groq)',
  rules: 'Rule-based parser',
};

/** "AI parser (Groq)", plus "text read with OCR" when the file was a scan with no text layer. */
export const getParserLabel = (parseInfo) => {
  const label = PARSER_LABELS[parseInfo?.parser];
  if (!label) {
    return undefined;
  }
  return parseInfo.ocr ? `${label}, text read with OCR` : label;
};

export const CANDIDATE_STATUS_TEXT = {
  existing: 'Matched an existing candidate with the same email; their profile was updated.',
};

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

/** Builds the notice shown after a batch, e.g. "3 parsed, 1 failed. Average confidence 82%." */
export const buildBatchNotice = (results, total) => {
  const succeeded = results.length;
  const failed = total - succeeded;
  const scores = results.map(getConfidence).filter((score) => score !== null);
  const matched = results.filter((resume) => resume.parseInfo?.candidateStatus === 'existing').length;
  const lowScore = scores.filter((score) => score < 0.75).length;

  const parts = [
    failed === 0
      ? `${plural(succeeded, 'resume')} parsed successfully.`
      : `${succeeded} parsed, ${failed} failed. Failed files can be retried.`,
  ];

  if (scores.length > 0) {
    parts.push(`Average confidence ${formatPercent(scores.reduce((sum, score) => sum + score, 0) / scores.length)}.`);
  }
  if (lowScore > 0) {
    parts.push(`${plural(lowScore, 'resume')} below 75% may need review.`);
  }
  if (matched > 0) {
    parts.push(`${plural(matched, 'resume')} matched an existing candidate.`);
  }

  return {
    type: failed === 0 ? 'success' : succeeded > 0 ? 'warning' : 'error',
    text: parts.join(' '),
  };
};
