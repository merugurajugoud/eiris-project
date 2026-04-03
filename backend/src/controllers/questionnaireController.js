import { mapAnswersToCandidate, SECTIONS } from '../services/questionnaireService.js';
import { inferRejection } from '../services/inferenceService.js';
import Candidate from '../models/Candidate.js';

// GET /api/questionnaire/questions — return the question bank
export function getQuestions(req, res) {
  console.log('[Questionnaire] GET /questions');
  res.json({ sections: SECTIONS });
}

// POST /api/questionnaire/submit — map answers → run inference → return result
export async function submitQuestionnaire(req, res) {
  try {
    const { answers } = req.body;
    if (!answers || typeof answers !== 'object') {
      return res.status(400).json({ message: 'Answers object is required.' });
    }

    // Basic validation
    if (!answers.jobRole?.trim()) return res.status(400).json({ message: 'Job role is required.' });
    if (!answers.requiredSkills?.trim()) return res.status(400).json({ message: 'Required skills are required.' });
    if (!answers.candidateName?.trim()) return res.status(400).json({ message: 'Candidate name is required.' });
    if (!answers.candidateSkills?.trim()) return res.status(400).json({ message: 'Candidate skills are required.' });

    console.log('[Questionnaire] POST /submit — candidate:', answers.candidateName);

    const candidate = mapAnswersToCandidate(answers);
    console.log('[Questionnaire] Mapped candidate payload:', {
      jobRole: candidate.jobRole,
      interviewScore: candidate.interviewScore,
      candidateExperience: candidate.candidateExperience,
    });

    const result = inferRejection(candidate);
    result.questionBreakdown = candidate._questionBreakdown || [];

    // Persist to MongoDB
    try {
      const parseList = (v) => Array.isArray(v) ? v : String(v || '').split(',').map(s => s.trim()).filter(Boolean);
      await Candidate.create({
        submittedBy: req.user.id,
        jobRole: candidate.jobRole,
        requiredSkills: parseList(candidate.requiredSkills),
        requiredExperience: Number(candidate.requiredExperience) || 0,
        requiresDegree: !!candidate.requiresDegree,
        candidateName: candidate.candidateName,
        candidateSkills: parseList(candidate.candidateSkills),
        candidateExperience: Number(candidate.candidateExperience) || 0,
        interviewScore: candidate.interviewScore ?? null,
        hasDegree: !!candidate.hasDegree,
        decision: result.decision,
        matchScore: result.matchScore,
        reasons: result.reasons,
        source: 'questionnaire',
      });
      console.log('[Questionnaire] Candidate saved to DB');
    } catch (dbErr) {
      console.error('[Questionnaire] DB save failed:', dbErr.message);
    }

    res.json(result);
  } catch (err) {
    console.error('[Questionnaire] Submit error:', err.message);
    res.status(500).json({ message: 'Failed to process questionnaire.' });
  }
}
