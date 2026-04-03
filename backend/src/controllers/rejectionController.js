import { inferRejection } from '../services/inferenceService.js';
import Candidate from '../models/Candidate.js';

// Validate and normalize incoming candidate data
function validateAndNormalize(raw) {
  const errors = [];

  const jobRole = String(raw.jobRole || '').trim();
  if (!jobRole) errors.push('Job role is required.');

  const requiredSkills = parseList(raw.requiredSkills);
  if (!requiredSkills.length) errors.push('At least one required skill must be specified.');

  const requiredExperience = Number(raw.requiredExperience);
  if (isNaN(requiredExperience) || requiredExperience < 0)
    errors.push('Required experience must be a non-negative number.');

  const candidateSkills = parseList(raw.candidateSkills);
  if (!candidateSkills.length) errors.push('At least one candidate skill must be specified.');

  const candidateExperience = Number(raw.candidateExperience);
  if (isNaN(candidateExperience) || candidateExperience < 0)
    errors.push('Candidate experience must be a non-negative number.');

  let interviewScore = undefined;
  if (raw.interviewScore !== '' && raw.interviewScore !== undefined && raw.interviewScore !== null) {
    interviewScore = Number(raw.interviewScore);
    if (isNaN(interviewScore) || interviewScore < 0 || interviewScore > 100)
      errors.push('Interview score must be between 0 and 100.');
  }

  if (errors.length) return { errors };

  return {
    errors: [],
    candidate: {
      candidateName: String(raw.candidateName || 'Unknown').trim(),
      jobRole,
      requiredSkills,
      requiredExperience,
      requiresDegree: raw.requiresDegree === true || raw.requiresDegree === 'yes',
      candidateSkills,
      candidateExperience,
      interviewScore,
      hasDegree: raw.hasDegree === true || raw.hasDegree === 'yes',
    },
  };
}

function parseList(val) {
  if (!val) return [];
  if (Array.isArray(val)) return val.map((s) => String(s).trim()).filter(Boolean);
  return String(val).split(',').map((s) => s.trim()).filter(Boolean);
}

export async function analyzeCandidate(req, res) {
  try {
    const raw = req.body.candidate ?? req.body;

    if (!raw || typeof raw !== 'object') {
      return res.status(400).json({ message: 'Candidate data is required.' });
    }

    const { errors, candidate } = validateAndNormalize(raw);
    if (errors.length) {
      return res.status(400).json({ message: errors[0], errors });
    }

    console.log('[RejectionController] POST /analyze — job:', candidate.jobRole, '| candidate:', candidate.candidateName);

    const result = inferRejection(candidate);

    // Persist to MongoDB
    try {
      await Candidate.create({
        submittedBy: req.user.id,
        jobRole: candidate.jobRole,
        requiredSkills: candidate.requiredSkills,
        requiredExperience: candidate.requiredExperience,
        requiresDegree: candidate.requiresDegree,
        candidateName: candidate.candidateName,
        candidateSkills: candidate.candidateSkills,
        candidateExperience: candidate.candidateExperience,
        interviewScore: candidate.interviewScore ?? null,
        hasDegree: candidate.hasDegree,
        decision: result.decision,
        matchScore: result.matchScore,
        reasons: result.reasons,
        source: 'analyze',
      });
      console.log('[RejectionController] Candidate saved to DB');
    } catch (dbErr) {
      // Non-fatal — log but still return result
      console.error('[RejectionController] DB save failed:', dbErr.message);
    }

    res.json(result);
  } catch (err) {
    console.error('[RejectionController] Error:', err.message);
    res.status(500).json({ message: 'Analysis failed. Please try again.' });
  }
}
