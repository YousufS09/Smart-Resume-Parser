import React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import EditProfileForm from './EditProfileForm';

const data = {
  personalInfo: { name: 'Jane Doe', email: 'jane@example.com' },
  skills: ['React'],
  experience: [{ company_name: 'Acme', job_title: 'Engineer' }],
  education: [],
  projects: [],
  certifications: [],
};

describe('EditProfileForm', () => {
  test('saves edited fields, added entries, and removed entries', () => {
    const onSave = vi.fn();
    render(<EditProfileForm data={data} onSave={onSave} onCancel={() => {}} isSaving={false} />);

    fireEvent.change(screen.getByLabelText('Full name *'), { target: { value: 'Jane Smith' } });
    fireEvent.change(screen.getByLabelText('Skills'), { target: { value: 'React, TypeScript' } });
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add certification' }));
    fireEvent.change(screen.getByLabelText('Certification'), { target: { value: 'AWS SAA' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(onSave).toHaveBeenCalledTimes(1);
    const payload = onSave.mock.calls[0][0];
    expect(payload.personalInfo.name).toBe('Jane Smith');
    expect(payload.skills).toEqual(['React', 'TypeScript']);
    expect(payload.experience).toEqual([]);
    expect(payload.certifications).toEqual([
      expect.objectContaining({ certification_name: 'AWS SAA', issuing_organization: null }),
    ]);
  });

  test('does not save without a name', () => {
    const onSave = vi.fn();
    render(<EditProfileForm data={data} onSave={onSave} onCancel={() => {}} isSaving={false} />);

    fireEvent.change(screen.getByLabelText('Full name *'), { target: { value: '  ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByRole('alert').textContent).toBe('Full name is required.');
  });
});
