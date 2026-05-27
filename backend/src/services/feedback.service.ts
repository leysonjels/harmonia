type Metrics = {
  pitchAccuracy?: number;
  meanCentsError?: number;
  stabilityScore?: number;
  toneQuality?: number;
  expressionScore?: number;
  rhythmAccuracy?: number;
  breathControl?: number;
  volumeConsistency?: number;
  rangeMinHz?: number;
  rangeMaxHz?: number;
};

export interface GeneratedFeedback {
  type: 'pitch' | 'tone' | 'expression' | 'general';
  text: string;
  strengths: string;
  areasForImprovement: string;
  recommendedExercises: string;
}

/**
 * Heuristic feedback. Stand-in for the spec's "AI feedback" until a real
 * model is wired in. Deterministic, fast, and explainable.
 */
export function generateFeedback(m: Metrics): GeneratedFeedback {
  const strengths: string[] = [];
  const issues: string[] = [];
  const recommended: string[] = [];
  let type: GeneratedFeedback['type'] = 'general';

  if (typeof m.pitchAccuracy === 'number') {
    if (m.pitchAccuracy >= 85) strengths.push('Excellent pitch accuracy');
    else if (m.pitchAccuracy < 60) {
      issues.push(`Pitch accuracy at ${m.pitchAccuracy.toFixed(1)}% — aim for 70%+`);
      recommended.push('Interval Drills (Major 3rds)');
      type = 'pitch';
    }
  }
  if (typeof m.meanCentsError === 'number') {
    if (m.meanCentsError <= 10) strengths.push('Tight tuning, low cents error');
    else if (m.meanCentsError > 25) {
      issues.push(`Mean cents error ${m.meanCentsError.toFixed(1)} — work toward < 15`);
      recommended.push('Sustained Note (8s)');
      type = 'pitch';
    }
  }
  if (typeof m.stabilityScore === 'number' && m.stabilityScore < 65) {
    issues.push('Pitch wavers on long notes');
    recommended.push('Breath Support — Lip Trills');
  }
  if (typeof m.breathControl === 'number' && m.breathControl < 60) {
    issues.push('Breath support inconsistent');
    recommended.push('Breath Support — Lip Trills');
  }
  if (typeof m.toneQuality === 'number' && m.toneQuality < 65) {
    issues.push('Tone could be warmer and more resonant');
    recommended.push('Vowel Resonance (A-E-I-O-U)');
    if (type === 'general') type = 'tone';
  }
  if (typeof m.expressionScore === 'number' && m.expressionScore < 60) {
    issues.push('Expression and dynamics are flat');
    recommended.push('Legato Phrasing');
    if (type === 'general') type = 'expression';
  }
  if (typeof m.volumeConsistency === 'number' && m.volumeConsistency < 55) {
    issues.push('Volume varies too much — work on consistency');
  }

  if (strengths.length === 0) strengths.push('Showed up and completed the session — keep going.');
  if (issues.length === 0) issues.push('Maintain consistency over the next 3 sessions.');
  if (recommended.length === 0) recommended.push('Sustained Note (8s)');

  const headline =
    typeof m.pitchAccuracy === 'number'
      ? `Overall pitch accuracy: ${m.pitchAccuracy.toFixed(1)}%`
      : 'Session recorded.';

  return {
    type,
    text:
      `${headline}\n` +
      `Strengths: ${strengths.join('; ')}.\n` +
      `Focus areas: ${issues.join('; ')}.\n` +
      `Recommended next: ${[...new Set(recommended)].slice(0, 3).join(', ')}.`,
    strengths: strengths.join('; '),
    areasForImprovement: issues.join('; '),
    recommendedExercises: [...new Set(recommended)].slice(0, 5).join(', '),
  };
}
