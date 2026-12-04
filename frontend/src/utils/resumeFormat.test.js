import { describe, expect, test } from 'vitest';
import { formatPercent, getConfidence, getInitials, toSafeUrl, validateResumeFile } from './resumeFormat';

describe('resumeFormat', () => {
  test('toSafeUrl only allows http(s) links', () => {
    expect(toSafeUrl('github.com/jane')).toBe('https://github.com/jane');
    expect(toSafeUrl('http://example.com')).toBe('http://example.com/');
    expect(toSafeUrl('javascript:alert(1)')).toBeNull();
    expect(toSafeUrl('')).toBeNull();
  });

  test('validateResumeFile enforces type and 5 MB size', () => {
    expect(validateResumeFile({ name: 'cv.pdf', size: 1000 })).toBeNull();
    expect(validateResumeFile({ name: 'CV.DOCX', size: 1000 })).toBeNull();
    expect(validateResumeFile({ name: 'cv.doc', size: 1000 })).toMatch(/PDF and DOCX/);
    expect(validateResumeFile({ name: 'cv.pdf', size: 6 * 1024 * 1024 })).toMatch(/5 MB/);
  });

  test('confidence helpers treat a missing score as N/A, not 0', () => {
    expect(getConfidence({ data: { confidenceScore: 0.85 } })).toBe(0.85);
    expect(getConfidence({ data: {} })).toBeNull();
    expect(formatPercent(null)).toBe('N/A');
    expect(formatPercent(0.856)).toBe('86%');
  });

  test('getInitials uses the first two words', () => {
    expect(getInitials('jane van doe')).toBe('JV');
    expect(getInitials('')).toBe('U');
  });
});
