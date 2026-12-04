import { describe, expect, test } from 'vitest';
import { getFileNameFromDisposition, normalizeApiBaseUrl, toAuthBaseUrl } from './resumeApi';

describe('download file name', () => {
  test('prefers the UTF-8 name so non-English characters survive', () => {
    expect(
      getFileNameFromDisposition(`attachment; filename="r?sum?.pdf"; filename*=UTF-8''r%C3%A9sum%C3%A9.pdf`)
    ).toBe('résumé.pdf');
  });

  test('falls back to the plain name', () => {
    expect(getFileNameFromDisposition('attachment; filename="John Doe.pdf"')).toBe('John Doe.pdf');
    expect(getFileNameFromDisposition('attachment; filename=cv.docx')).toBe('cv.docx');
    expect(getFileNameFromDisposition(undefined)).toBeNull();
  });
});

describe('API base URL', () => {
  test('expands a bare origin or /api to /api/parse', () => {
    expect(normalizeApiBaseUrl('https://api.example.com')).toBe('https://api.example.com/api/parse');
    expect(normalizeApiBaseUrl('https://api.example.com/api/')).toBe('https://api.example.com/api/parse');
    expect(normalizeApiBaseUrl('/api')).toBe('/api/parse');
  });

  test('keeps a custom path as given', () => {
    expect(normalizeApiBaseUrl('https://api.example.com/v2/resumes/')).toBe('https://api.example.com/v2/resumes');
  });

  test('derives the auth URL next to the parse URL', () => {
    expect(toAuthBaseUrl('https://api.example.com/api/parse')).toBe('https://api.example.com/api/auth');
    expect(toAuthBaseUrl('/api/parse')).toBe('/api/auth');
  });
});
