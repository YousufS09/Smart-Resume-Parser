import React, { useEffect, useState } from 'react';
import { getThemeChoice, saveThemeChoice, watchSystemTheme } from '../theme';

const OPTIONS = [
  {
    value: 'light',
    label: 'Light',
    icon: 'M12 4V2m0 20v-2m8-8h2M2 12h2m13.66-5.66l1.41-1.41M4.93 19.07l1.41-1.41m0-11.32L4.93 4.93m14.14 14.14l-1.41-1.41M16 12a4 4 0 11-8 0 4 4 0 018 0z',
  },
  {
    value: 'dark',
    label: 'Dark',
    icon: 'M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z',
  },
  {
    value: 'system',
    label: 'System',
    icon: 'M4 5h16v11H4zM9 20h6M12 16v4',
  },
];

// Three-way switch: light, dark, or follow the operating system
const ThemeToggle = () => {
  const [choice, setChoice] = useState(getThemeChoice);

  useEffect(() => watchSystemTheme(), []);

  const choose = (value) => {
    setChoice(value);
    saveThemeChoice(value);
  };

  return (
    <div className="theme-toggle" role="radiogroup" aria-label="Colour theme">
      {OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={choice === option.value}
          aria-label={`${option.label} theme`}
          title={`${option.label} theme`}
          className={`theme-option ${choice === option.value ? 'active' : ''}`}
          onClick={() => choose(option.value)}
        >
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d={option.icon} />
          </svg>
        </button>
      ))}
    </div>
  );
};

export default ThemeToggle;
