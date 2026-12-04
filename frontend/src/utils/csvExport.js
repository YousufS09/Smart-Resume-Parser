// CSV export of parsed resumes (the Parsed Results page exports the rows currently shown).
import { getCandidateName, getConfidence } from './resumeFormat';
import { summarizeProfile } from './parseSummary';

const COLUMNS = [
  ['Name', (resume) => getCandidateName(resume)],
  ['Email', (resume) => resume.data?.personalInfo?.email],
  ['Phone', (resume) => resume.data?.personalInfo?.phone],
  ['Location', (resume) => resume.data?.personalInfo?.location],
  ['Confidence %', (resume) => {
    const score = getConfidence(resume);
    return score === null ? '' : Math.round(score * 100);
  }],
  ['Latest role', (resume) => summarizeProfile(resume.data).latestRole],
  ['Education', (resume) => summarizeProfile(resume.data).education],
  ['Skills', (resume) => (Array.isArray(resume.data?.skills) ? resume.data.skills.join('; ') : '')],
  ['Experience entries', (resume) => (Array.isArray(resume.data?.experience) ? resume.data.experience.length : 0)],
  ['LinkedIn', (resume) => resume.data?.personalInfo?.linkedin],
  ['GitHub', (resume) => resume.data?.personalInfo?.github],
  ['Source file', (resume) => resume.originalName],
  ['Parsed at', (resume) => resume.parsedAt || resume.uploadedAt],
];

const escapeCell = (value) => {
  let text = value === null || value === undefined ? '' : String(value);

  // Spreadsheet apps run cells starting with = + - @ as formulas; resume text must never do that
  if (/^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }

  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

export const toCsv = (resumes) =>
  [COLUMNS.map(([header]) => header), ...resumes.map((resume) => COLUMNS.map(([, getValue]) => getValue(resume)))]
    .map((row) => row.map(escapeCell).join(','))
    .join('\r\n');

export const downloadCsv = (resumes, fileName) => {
  // The byte order mark makes Excel read the file as UTF-8 (names with accents stay correct)
  const blob = new Blob(['﻿', toCsv(resumes)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};
