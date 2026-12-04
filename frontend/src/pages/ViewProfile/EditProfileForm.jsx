import React, { useState } from 'react';
import { emptyEntry, LIST_SECTIONS, PERSONAL_FIELDS, toEditPayload, toFormState } from '../../utils/profileEdit';
import './EditProfileForm.css';

const FieldInput = ({ field, value, onChange, idPrefix }) => {
  const id = `${idPrefix}-${field.key}`;

  if (field.type === 'checkbox') {
    return (
      <label className="form-check edit-wide" htmlFor={id}>
        <input id={id} type="checkbox" checked={value} onChange={(event) => onChange(event.target.checked)} />
        {field.label}
      </label>
    );
  }

  return (
    <label className={`form-field ${field.wide ? 'edit-wide' : ''}`} htmlFor={id}>
      <span>
        {field.label}
        {field.required ? ' *' : ''}
      </span>
      {field.type === 'textarea' ? (
        <textarea id={id} rows={3} value={value} onChange={(event) => onChange(event.target.value)} />
      ) : (
        <input
          id={id}
          type={field.type || 'text'}
          step={field.step}
          min={field.min}
          max={field.max}
          maxLength={field.maxLength}
          required={field.required}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
    </label>
  );
};

/**
 * Form for correcting a parsed profile. Calls onSave with the API payload;
 * onSave should throw to keep the form open (the parent shows the error).
 */
const EditProfileForm = ({ data, onSave, onCancel, isSaving }) => {
  const [form, setForm] = useState(() => toFormState(data));
  const [error, setError] = useState(null);

  const setPersonal = (key) => (value) =>
    setForm((current) => ({ ...current, personalInfo: { ...current.personalInfo, [key]: value } }));

  const setEntryField = (sectionKey, index, fieldKey) => (value) =>
    setForm((current) => ({
      ...current,
      [sectionKey]: current[sectionKey].map((entry, entryIndex) =>
        entryIndex === index ? { ...entry, [fieldKey]: value } : entry
      ),
    }));

  const addEntry = (section) =>
    setForm((current) => ({ ...current, [section.key]: [...current[section.key], emptyEntry(section)] }));

  const removeEntry = (sectionKey, index) =>
    setForm((current) => ({
      ...current,
      [sectionKey]: current[sectionKey].filter((_, entryIndex) => entryIndex !== index),
    }));

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!form.personalInfo.name.trim()) {
      setError('Full name is required.');
      return;
    }

    setError(null);
    onSave(toEditPayload(form));
  };

  return (
    <form className="edit-profile" onSubmit={handleSubmit} noValidate>
      <section className="profile-card card">
        <div className="section-header">
          <h2>Personal details</h2>
        </div>
        {error && (
          <div className="notice notice-error" role="alert">
            {error}
          </div>
        )}
        <div className="edit-grid">
          {PERSONAL_FIELDS.map((field) => (
            <FieldInput
              key={field.key}
              field={field}
              idPrefix="personal"
              value={form.personalInfo[field.key]}
              onChange={setPersonal(field.key)}
            />
          ))}
        </div>
      </section>

      <section className="profile-card card">
        <div className="section-header">
          <h2>Skills</h2>
        </div>
        <div className="form-field">
          <label htmlFor="edit-skills">Skills</label>
          <textarea
            id="edit-skills"
            rows={3}
            aria-describedby="edit-skills-hint"
            value={form.skills}
            onChange={(event) => setForm((current) => ({ ...current, skills: event.target.value }))}
          />
          <small id="edit-skills-hint">Separate skills with commas.</small>
        </div>
      </section>

      {LIST_SECTIONS.map((section) => (
        <section key={section.key} className="profile-card card">
          <div className="section-header">
            <h2>{section.title}</h2>
            <button type="button" className="secondary-button" onClick={() => addEntry(section)}>
              Add {section.itemLabel}
            </button>
          </div>

          {form[section.key].length === 0 && <p className="empty-copy">No {section.itemLabel} entries.</p>}

          <div className="stack-list">
            {form[section.key].map((entry, index) => (
              <div key={`${section.key}-${index}`} className="stack-card edit-entry">
                <div className="edit-grid">
                  {section.fields.map((field) => (
                    <FieldInput
                      key={field.key}
                      field={field}
                      idPrefix={`${section.key}-${index}`}
                      value={entry[field.key]}
                      onChange={setEntryField(section.key, index, field.key)}
                    />
                  ))}
                </div>
                <div className="edit-entry-actions">
                  <button
                    type="button"
                    className="secondary-button danger-button"
                    onClick={() => removeEntry(section.key, index)}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}

      <div className="edit-actions">
        <button type="button" className="secondary-button" onClick={onCancel} disabled={isSaving}>
          Cancel
        </button>
        <button type="submit" className="primary-button" disabled={isSaving}>
          {isSaving ? 'Saving...' : 'Save changes'}
        </button>
      </div>
    </form>
  );
};

export default EditProfileForm;
