import { describe, expect, test } from 'vitest';
import { toCsv } from './csvExport';

describe('toCsv', () => {
  const resume = {
    originalName: 'jane.pdf',
    parsedAt: '2026-01-02T10:00:00Z',
    data: {
      personalInfo: { name: 'Doe, Jane', email: 'jane@example.com', phone: '+1 555 0100' },
      skills: ['React', 'Node.js'],
      experience: [{ job_title: 'Engineer', company_name: 'Acme', currently_working: true }],
      education: [],
      confidenceScore: 0.857,
    },
  };

  test('writes a header row and one row per resume', () => {
    const [header, row] = toCsv([resume]).split('\r\n');

    expect(header.startsWith('Name,Email,Phone,Location,Confidence %,Latest role')).toBe(true);
    expect(row).toContain('"Doe, Jane",jane@example.com');
    expect(row).toContain(',86,Engineer at Acme,');
    expect(row).toContain('React; Node.js');
  });

  test('neutralizes cells that a spreadsheet would run as formulas', () => {
    const row = toCsv([{ ...resume, data: { ...resume.data, personalInfo: { name: '=HYPERLINK("x")' } } }]).split('\r\n')[1];

    expect(row.startsWith(`"'=HYPERLINK(""x"")"`)).toBe(true);
    // A phone number starting with + is kept readable but cannot become a formula
    expect(toCsv([resume])).toContain("'+1 555 0100");
  });
});
