import { describe, expect, test } from 'vitest';
import { toEditPayload, toFormState } from './profileEdit';

const parsedData = {
  personalInfo: { name: 'Jane Doe', email: 'jane@example.com', phone: null },
  skills: ['React', 'Node.js'],
  experience: [
    {
      company_name: 'Acme',
      job_title: 'Engineer',
      start_date: '2020-01-01',
      end_date: null,
      currently_working: true,
      description: null,
    },
  ],
  education: [{ institution_name: 'State University', start_year: 2016, end_year: 2020, cgpa: 8.5 }],
  projects: [],
  certifications: [],
  confidenceScore: 0.9,
};

describe('profileEdit', () => {
  test('round-trips parsed data through the form without changes', () => {
    const payload = toEditPayload(toFormState(parsedData));

    expect(payload.personalInfo.name).toBe('Jane Doe');
    expect(payload.personalInfo.phone).toBeNull();
    expect(payload.skills).toEqual(['React', 'Node.js']);
    expect(payload.experience[0]).toMatchObject({ company_name: 'Acme', start_date: '2020-01-01', currently_working: true });
    expect(payload.education[0]).toMatchObject({ start_year: 2016, cgpa: 8.5 });
    expect(payload).not.toHaveProperty('confidenceScore');
  });

  test('trims values, removes duplicate skills, and drops empty entries', () => {
    const form = toFormState(parsedData);
    form.personalInfo.location = '   ';
    form.skills = ' Go, Rust,\nGo ,, ';
    form.projects = [{ project_name: '', technologies_used: '', github_link: '', project_link: '', project_description: '' }];
    form.education[0].cgpa = 'abc';

    const payload = toEditPayload(form);

    expect(payload.personalInfo.location).toBeNull();
    expect(payload.skills).toEqual(['Go', 'Rust']);
    expect(payload.projects).toEqual([]);
    expect(payload.education[0].cgpa).toBeNull();
  });
});
