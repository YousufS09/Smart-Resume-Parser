import { describe, expect, test } from 'vitest';
import { buildBatchNotice, getMissingFields, getParserLabel, summarizeProfile } from './parseSummary';
import { getConfidenceBand } from './resumeFormat';

const data = {
  personalInfo: { name: 'Jane Doe', email: 'jane@example.com', phone: '', github: 'https://github.com/jane' },
  skills: ['React', 'Node.js', 'SQL', 'Go', 'Rust', 'Docker', 'AWS'],
  experience: [
    { job_title: 'Intern', company_name: 'Old Co', currently_working: false },
    { job_title: 'Engineer', company_name: 'Acme', currently_working: true },
  ],
  education: [],
  projects: [{ project_name: 'Parser' }],
  certifications: [],
};

const resume = (score, candidateStatus = 'new') => ({ data: { confidenceScore: score }, parseInfo: { candidateStatus } });

describe('parseSummary', () => {
  test('lists the profile parts that were not found', () => {
    expect(getMissingFields(data)).toEqual(['phone', 'education']);
    expect(getMissingFields(null)).toEqual([]);
  });

  test('summarizes the current role, top 5 skills, and counts', () => {
    const summary = summarizeProfile(data);

    expect(summary.latestRole).toBe('Engineer at Acme');
    expect(summary.topSkills).toEqual(['React', 'Node.js', 'SQL', 'Go', 'Rust']);
    expect(summary.extraSkillCount).toBe(2);
    expect(summary.education).toBeNull();
    expect(summary.counts).toEqual({ experience: 2, projects: 1, certifications: 0 });
  });

  test('batch notice reports failures, average confidence, low scores, and matches', () => {
    const notice = buildBatchNotice([resume(1), resume(0.6, 'existing')], 3);

    expect(notice.type).toBe('warning');
    expect(notice.text).toBe(
      '2 parsed, 1 failed. Failed files can be retried. Average confidence 80%. 1 resume below 75% may need review. 1 resume matched an existing candidate.'
    );
    expect(buildBatchNotice([resume(0.9)], 1)).toEqual({
      type: 'success',
      text: '1 resume parsed successfully. Average confidence 90%.',
    });
    expect(buildBatchNotice([], 2).type).toBe('error');
  });

  test('confidence bands match the dashboard', () => {
    expect(getConfidenceBand(0.9).key).toBe('high');
    expect(getConfidenceBand(0.75).key).toBe('medium');
    expect(getConfidenceBand(0.74).key).toBe('low');
    expect(getConfidenceBand(null).key).toBe('none');
  });
});

describe('getParserLabel', () => {
  test('mentions OCR when the text was read from a scan', () => {
    expect(getParserLabel({ parser: 'rules', ocr: false })).toBe('Rule-based parser');
    expect(getParserLabel({ parser: 'groq', ocr: true })).toBe('AI parser (Groq), text read with OCR');
    expect(getParserLabel(undefined)).toBeUndefined();
  });
});
