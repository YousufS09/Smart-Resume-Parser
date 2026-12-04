// Field definitions and conversions for the profile edit form.
// The form works on strings; toEditPayload turns them back into the API shape.
// maxLength values match the database column sizes, so saved values are never cut off.

export const PERSONAL_FIELDS = [
  { key: 'name', label: 'Full name', required: true, maxLength: 255 },
  { key: 'email', label: 'Email', type: 'email', maxLength: 255 },
  { key: 'phone', label: 'Phone', maxLength: 20 },
  { key: 'location', label: 'Location', maxLength: 255 },
  { key: 'linkedin', label: 'LinkedIn URL', maxLength: 500 },
  { key: 'github', label: 'GitHub URL', maxLength: 500 },
  { key: 'portfolio', label: 'Portfolio URL', maxLength: 500 },
  { key: 'summary', label: 'Summary', type: 'textarea', wide: true },
];

export const LIST_SECTIONS = [
  {
    key: 'experience',
    title: 'Experience',
    itemLabel: 'experience',
    fields: [
      { key: 'job_title', label: 'Job title', maxLength: 255 },
      { key: 'company_name', label: 'Company', maxLength: 255 },
      { key: 'employment_type', label: 'Employment type', maxLength: 100 },
      { key: 'start_date', label: 'Start date', type: 'date' },
      { key: 'end_date', label: 'End date', type: 'date' },
      { key: 'currently_working', label: 'Currently working here', type: 'checkbox' },
      { key: 'description', label: 'Description', type: 'textarea', wide: true },
    ],
  },
  {
    key: 'education',
    title: 'Education',
    itemLabel: 'education',
    fields: [
      { key: 'institution_name', label: 'Institution', maxLength: 255 },
      { key: 'degree', label: 'Degree', maxLength: 255 },
      { key: 'specialization', label: 'Specialization', maxLength: 255 },
      { key: 'start_year', label: 'Start year', type: 'number' },
      { key: 'end_year', label: 'End year', type: 'number' },
      { key: 'cgpa', label: 'CGPA', type: 'number', step: '0.01', min: 0, max: 99.99 },
    ],
  },
  {
    key: 'projects',
    title: 'Projects',
    itemLabel: 'project',
    fields: [
      { key: 'project_name', label: 'Project name', maxLength: 255 },
      { key: 'technologies_used', label: 'Technologies' },
      { key: 'github_link', label: 'GitHub link', maxLength: 500 },
      { key: 'project_link', label: 'Live link', maxLength: 500 },
      { key: 'project_description', label: 'Description', type: 'textarea', wide: true },
    ],
  },
  {
    key: 'certifications',
    title: 'Certifications',
    itemLabel: 'certification',
    fields: [
      { key: 'certification_name', label: 'Certification', maxLength: 255 },
      { key: 'issuing_organization', label: 'Issuer', maxLength: 255 },
      { key: 'issue_date', label: 'Issue date', type: 'date' },
      { key: 'expiry_date', label: 'Expiry date', type: 'date' },
      { key: 'credential_id', label: 'Credential ID', maxLength: 255 },
    ],
  },
];

const toFormValue = (field, value) => {
  if (field.type === 'checkbox') {
    return Boolean(value);
  }
  if (value === null || value === undefined) {
    return '';
  }
  // Date inputs need YYYY-MM-DD
  return field.type === 'date' ? String(value).slice(0, 10) : String(value);
};

export const emptyEntry = (section) =>
  Object.fromEntries(section.fields.map((field) => [field.key, toFormValue(field, null)]));

/** Builds the form state from a parsed resume's "data" field. */
export const toFormState = (data = {}) => ({
  personalInfo: Object.fromEntries(
    PERSONAL_FIELDS.map((field) => [field.key, toFormValue(field, data.personalInfo?.[field.key])])
  ),
  skills: (Array.isArray(data.skills) ? data.skills : []).join(', '),
  ...Object.fromEntries(
    LIST_SECTIONS.map((section) => [
      section.key,
      (Array.isArray(data[section.key]) ? data[section.key] : []).map((entry) =>
        Object.fromEntries(section.fields.map((field) => [field.key, toFormValue(field, entry?.[field.key])]))
      ),
    ])
  ),
});

const fromFormValue = (field, value) => {
  if (field.type === 'checkbox') {
    return Boolean(value);
  }
  const text = String(value ?? '').trim();
  if (!text) {
    return null;
  }
  if (field.type === 'number') {
    const number = Number(text);
    return Number.isFinite(number) ? number : null;
  }
  return text;
};

/** Converts the form state into the body for PUT /resumes/:id. Entries with no values are dropped. */
export const toEditPayload = (form) => ({
  personalInfo: Object.fromEntries(
    PERSONAL_FIELDS.map((field) => [field.key, fromFormValue(field, form.personalInfo[field.key])])
  ),
  skills: [
    ...new Set(
      form.skills
        .split(/[,\n]/)
        .map((skill) => skill.trim())
        .filter(Boolean)
    ),
  ],
  ...Object.fromEntries(
    LIST_SECTIONS.map((section) => [
      section.key,
      form[section.key]
        .map((entry) =>
          Object.fromEntries(section.fields.map((field) => [field.key, fromFormValue(field, entry[field.key])]))
        )
        .filter((entry) =>
          section.fields.some((field) => field.type !== 'checkbox' && entry[field.key] !== null)
        ),
    ])
  ),
});
