import React from 'react';
import { formatPercent, getConfidenceBand } from '../utils/resumeFormat';

// Colour-coded confidence score: green (90%+), amber (75-89%), red (below 75%), grey (no score)
const ConfidencePill = ({ value }) => {
  const band = getConfidenceBand(value);

  return (
    <span className={`confidence-pill confidence-${band.key}`} title={`${band.label} confidence`}>
      {value === null || value === undefined ? 'No score' : `${formatPercent(value)} confidence`}
    </span>
  );
};

export default ConfidencePill;
