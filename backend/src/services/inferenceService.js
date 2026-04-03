/**
 * EIRIS Inference Engine
 * Evaluates a candidate against job requirements using weighted rules.
 * Returns a structured decision with per-rule explanations and a confidence score.
 */

const SCORE_THRESHOLD = 60;
const SCORE_GOOD = 80;

// ── Rule definitions ────────────────────────────────────────────────────────

const rules = [
  // ── Skills ──────────────────────────────────────────────────────────────
  {
    id: 'skills_missing',
    category: 'Skills',
    severity: 'high',
    evaluate(c) {
      const has = normalizeList(c.candidateSkills);
      const required = normalizeList(c.requiredSkills);
      if (!required.length) return false;
      const missing = required.filter((s) => !has.includes(s));
      return missing.length > 0 ? { missing, total: required.length } : false;
    },
    label: 'Missing Required Skills',
    explain(c, data) {
      const pct = Math.round((data.missing.length / data.total) * 100);
      return `Candidate is missing ${data.missing.length} of ${data.total} required skill(s): ${data.missing.join(', ')}. That's ${pct}% of the required skill set.`;
    },
    suggestion: 'Candidate should upskill in the missing areas before reapplying.',
  },

  // ── Experience ───────────────────────────────────────────────────────────
  {
    id: 'experience_gap',
    category: 'Experience',
    severity: 'high',
    evaluate(c) {
      const has = Number(c.candidateExperience) || 0;
      const req = Number(c.requiredExperience) || 0;
      if (!req) return false;
      return has < req ? { has, req, gap: req - has } : false;
    },
    label: 'Insufficient Experience',
    explain(c, data) {
      return `The role requires ${data.req} year(s) of experience, but the candidate has only ${data.has} year(s) — a gap of ${data.gap} year(s).`;
    },
    suggestion: 'Consider for junior roles or revisit after gaining more experience.',
  },

  // ── Interview Score ──────────────────────────────────────────────────────
  {
    id: 'score_low',
    category: 'Interview',
    severity: 'medium',
    evaluate(c) {
      const score = Number(c.interviewScore);
      if (c.interviewScore === '' || c.interviewScore === undefined || c.interviewScore === null) return false;
      return score < SCORE_THRESHOLD ? { score, threshold: SCORE_THRESHOLD } : false;
    },
    label: 'Below Interview Score Threshold',
    explain(c, data) {
      return `Interview score of ${data.score}/100 is below the minimum passing threshold of ${data.threshold}. The candidate needs to score at least ${data.threshold} to proceed.`;
    },
    suggestion: 'Candidate may benefit from interview coaching or technical preparation.',
  },

  // ── Education ────────────────────────────────────────────────────────────
  {
    id: 'education_missing',
    category: 'Education',
    severity: 'medium',
    evaluate(c) {
      return c.requiresDegree && !c.hasDegree ? true : false;
    },
    label: 'Degree Requirement Not Met',
    explain() {
      return 'This role requires a formal degree, which the candidate does not hold.';
    },
    suggestion: 'Candidate could pursue relevant certifications or a degree program.',
  },

  // ── Score borderline warning (not a rejection reason, just a flag) ────────
  {
    id: 'score_borderline',
    category: 'Interview',
    severity: 'low',
    evaluate(c) {
      const score = Number(c.interviewScore);
      if (c.interviewScore === '' || c.interviewScore === undefined) return false;
      return score >= SCORE_THRESHOLD && score < SCORE_GOOD ? { score } : false;
    },
    label: 'Borderline Interview Score',
    explain(c, data) {
      return `Interview score of ${data.score}/100 passes the threshold but is below the preferred score of ${SCORE_GOOD}. Consider a second interview round.`;
    },
    suggestion: 'A follow-up technical round is recommended.',
  },
];

// ── Helpers ──────────────────────────────────────────────────────────────────

function normalizeList(val) {
  if (!val) return [];
  if (Array.isArray(val)) return val.map((s) => s.toLowerCase().trim()).filter(Boolean);
  return String(val).split(',').map((s) => s.toLowerCase().trim()).filter(Boolean);
}

function severityWeight(s) {
  return s === 'high' ? 3 : s === 'medium' ? 2 : 1;
}

// ── Main export ───────────────────────────────────────────────────────────────

export function inferRejection(candidate) {
  console.log('[InferenceEngine] Evaluating candidate:', candidate.candidateName || 'unnamed');

  const triggered = [];
  const warnings = [];

  for (const rule of rules) {
    const result = rule.evaluate(candidate);
    if (!result) continue;

    const entry = {
      id: rule.id,
      category: rule.category,
      severity: rule.severity,
      label: rule.label,
      explanation: rule.explain(candidate, result === true ? {} : result),
      suggestion: rule.suggestion,
    };

    if (rule.severity === 'low') {
      warnings.push(entry);
    } else {
      triggered.push(entry);
    }
  }

  // Compute a match score (0–100)
  const skillsMatch = computeSkillsMatch(candidate);
  const expMatch = computeExpMatch(candidate);
  const scoreMatch = computeScoreMatch(candidate);
  const matchScore = Math.round((skillsMatch * 0.4) + (expMatch * 0.35) + (scoreMatch * 0.25));

  const decision = triggered.length > 0 ? 'rejected' : 'accepted';

  // Build per-category breakdown
  const breakdown = buildBreakdown(candidate, triggered);

  const response = {
    decision,
    matchScore,
    candidateName: candidate.candidateName || 'Candidate',
    jobRole: candidate.jobRole || 'the role',
    summary: buildSummary(decision, triggered, candidate),
    reasons: triggered,
    warnings,
    breakdown,
    meta: {
      totalCriteria: rules.filter((r) => r.severity !== 'low').length,
      failedCriteria: triggered.length,
      evaluatedAt: new Date().toISOString(),
    },
  };

  console.log(`[InferenceEngine] Decision: ${decision} | matchScore: ${matchScore} | failed: ${triggered.length}`);
  return response;
}

// ── Sub-computations ──────────────────────────────────────────────────────────

function computeSkillsMatch(c) {
  const has = normalizeList(c.candidateSkills);
  const req = normalizeList(c.requiredSkills);
  if (!req.length) return 100;
  const matched = req.filter((s) => has.includes(s)).length;
  return Math.round((matched / req.length) * 100);
}

function computeExpMatch(c) {
  const has = Number(c.candidateExperience) || 0;
  const req = Number(c.requiredExperience) || 0;
  if (!req) return 100;
  return Math.min(100, Math.round((has / req) * 100));
}

function computeScoreMatch(c) {
  if (c.interviewScore === '' || c.interviewScore === undefined || c.interviewScore === null) return 100;
  return Math.min(100, Math.round((Number(c.interviewScore) / 100) * 100));
}

function buildBreakdown(c, triggered) {
  const skillsMatch = computeSkillsMatch(c);
  const expMatch = computeExpMatch(c);
  const scoreMatch = computeScoreMatch(c);

  const has = normalizeList(c.candidateSkills);
  const req = normalizeList(c.requiredSkills);
  const matchedSkills = req.filter((s) => has.includes(s));
  const missingSkills = req.filter((s) => !has.includes(s));

  return {
    skills: {
      score: skillsMatch,
      matched: matchedSkills,
      missing: missingSkills,
      required: req,
      candidate: has,
    },
    experience: {
      score: expMatch,
      candidate: Number(c.candidateExperience) || 0,
      required: Number(c.requiredExperience) || 0,
    },
    interview: {
      score: scoreMatch,
      raw: c.interviewScore !== '' && c.interviewScore !== undefined ? Number(c.interviewScore) : null,
      threshold: SCORE_THRESHOLD,
    },
    education: {
      required: !!c.requiresDegree,
      candidate: !!c.hasDegree,
      passed: !c.requiresDegree || c.hasDegree,
    },
  };
}

function buildSummary(decision, triggered, c) {
  if (decision === 'accepted') {
    return `${c.candidateName || 'The candidate'} meets all requirements for the ${c.jobRole || 'role'} and is recommended to proceed to the next stage.`;
  }
  const cats = [...new Set(triggered.map((r) => r.category))].join(', ');
  return `${c.candidateName || 'The candidate'} did not meet ${triggered.length} requirement(s) for the ${c.jobRole || 'role'}. Issues found in: ${cats}.`;
}
