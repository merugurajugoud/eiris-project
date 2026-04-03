/**
 * Questionnaire Service
 * Maps raw questionnaire answers → inference engine candidate payload.
 * Also scores the interview section from individual question answers.
 */

// ── Question bank ─────────────────────────────────────────────────────────────

export const SECTIONS = [
  {
    id: 'job',
    title: 'Job Requirements',
    icon: '💼',
    description: 'Tell us about the role you are applying for.',
    questions: [
      {
        id: 'jobRole',
        text: 'What job role are you applying for?',
        type: 'text',
        placeholder: 'e.g. Frontend Developer, Data Analyst',
        required: true,
        mapsTo: 'jobRole',
      },
      {
        id: 'requiredSkills',
        text: 'What skills does this role require?',
        hint: 'List the skills mentioned in the job description.',
        type: 'tags',
        placeholder: 'e.g. React, Python, SQL',
        required: true,
        mapsTo: 'requiredSkills',
      },
      {
        id: 'requiredExperience',
        text: 'How many years of experience does the role require?',
        type: 'number',
        min: 0, max: 20,
        placeholder: 'e.g. 2',
        required: true,
        mapsTo: 'requiredExperience',
      },
      {
        id: 'requiresDegree',
        text: 'Does this role require a formal degree?',
        type: 'yesno',
        required: true,
        mapsTo: 'requiresDegree',
      },
    ],
  },

  {
    id: 'background',
    title: 'Your Background',
    icon: '👤',
    description: 'Tell us about yourself and your experience.',
    questions: [
      {
        id: 'candidateName',
        text: 'What is your full name?',
        type: 'text',
        placeholder: 'e.g. Jane Doe',
        required: true,
        mapsTo: 'candidateName',
      },
      {
        id: 'candidateSkills',
        text: 'What technical skills do you have?',
        hint: 'Include programming languages, frameworks, tools, etc.',
        type: 'tags',
        placeholder: 'e.g. JavaScript, React, Git',
        required: true,
        mapsTo: 'candidateSkills',
      },
      {
        id: 'candidateExperience',
        text: 'How many years of relevant work experience do you have?',
        hint: 'Include internships, part-time, and freelance work.',
        type: 'number',
        min: 0, max: 40,
        placeholder: 'e.g. 1',
        required: true,
        mapsTo: 'candidateExperience',
      },
      {
        id: 'hasDegree',
        text: 'Do you hold a formal degree (Bachelor\'s or higher)?',
        type: 'yesno',
        required: true,
        mapsTo: 'hasDegree',
      },
    ],
  },

  {
    id: 'interview',
    title: 'Interview Questions',
    icon: '🎯',
    description: 'Answer these questions honestly. Your score is calculated automatically.',
    questions: [
      {
        id: 'q_problem_solving',
        text: 'How comfortable are you with solving complex technical problems independently?',
        type: 'scale',
        options: [
          { value: 1, label: 'Not comfortable — I need a lot of guidance' },
          { value: 2, label: 'Somewhat — I can handle simple problems' },
          { value: 3, label: 'Comfortable — I can solve most problems with some research' },
          { value: 4, label: 'Very comfortable — I regularly solve complex problems' },
          { value: 5, label: 'Expert — I mentor others in problem solving' },
        ],
        weight: 20,
      },
      {
        id: 'q_teamwork',
        text: 'How would you describe your experience working in a team environment?',
        type: 'mcq',
        options: [
          { value: 10, label: 'I have never worked in a team' },
          { value: 40, label: 'I have worked in small teams on academic projects' },
          { value: 70, label: 'I have worked in professional teams on real projects' },
          { value: 90, label: 'I have led teams and managed cross-functional collaboration' },
        ],
        weight: 15,
      },
      {
        id: 'q_learning',
        text: 'How quickly do you pick up new technologies or tools?',
        type: 'scale',
        options: [
          { value: 1, label: 'Slowly — I need extensive time and support' },
          { value: 2, label: 'Below average — takes me longer than most' },
          { value: 3, label: 'Average — I learn at a normal pace' },
          { value: 4, label: 'Fast — I can pick up new tools within days' },
          { value: 5, label: 'Very fast — I often self-teach advanced topics quickly' },
        ],
        weight: 20,
      },
      {
        id: 'q_projects',
        text: 'Have you built or contributed to real-world projects (personal, open-source, or professional)?',
        type: 'mcq',
        options: [
          { value: 10, label: 'No, only academic assignments' },
          { value: 40, label: 'Yes, a few personal/hobby projects' },
          { value: 70, label: 'Yes, open-source contributions or freelance work' },
          { value: 95, label: 'Yes, multiple professional or production-level projects' },
        ],
        weight: 25,
      },
      {
        id: 'q_communication',
        text: 'How would you rate your ability to explain technical concepts to non-technical stakeholders?',
        type: 'scale',
        options: [
          { value: 1, label: 'Poor — I struggle to simplify technical topics' },
          { value: 2, label: 'Fair — I can explain basics but not complex topics' },
          { value: 3, label: 'Good — I can explain most things clearly' },
          { value: 4, label: 'Very good — I regularly present to mixed audiences' },
          { value: 5, label: 'Excellent — I am known for clear technical communication' },
        ],
        weight: 20,
      },
    ],
  },
];

// ── Answer → candidate payload mapper ────────────────────────────────────────

export function mapAnswersToCandidate(answers) {
  const candidate = {};

  // Map direct fields
  for (const section of SECTIONS) {
    for (const q of section.questions) {
      if (q.mapsTo && answers[q.id] !== undefined) {
        const val = answers[q.id];
        if (q.type === 'yesno') {
          candidate[q.mapsTo] = val === 'yes' || val === true;
        } else if (q.type === 'number') {
          candidate[q.mapsTo] = Number(val) || 0;
        } else {
          candidate[q.mapsTo] = val;
        }
      }
    }
  }

  // Compute interview score from interview section answers
  const interviewSection = SECTIONS.find((s) => s.id === 'interview');
  let totalWeight = 0;
  let weightedScore = 0;

  for (const q of interviewSection.questions) {
    const raw = answers[q.id];
    if (raw === undefined || raw === null || raw === '') continue;

    let normalizedScore; // 0–100
    if (q.type === 'scale') {
      // scale 1–5 → 0–100
      normalizedScore = ((Number(raw) - 1) / 4) * 100;
    } else {
      // mcq — value is already 0–100
      normalizedScore = Number(raw);
    }

    weightedScore += normalizedScore * (q.weight / 100);
    totalWeight += q.weight / 100;
  }

  candidate.interviewScore = totalWeight > 0
    ? Math.round(weightedScore / totalWeight)
    : undefined;

  // Per-question breakdown for explainability
  candidate._questionBreakdown = interviewSection.questions.map((q) => {
    const raw = answers[q.id];
    if (raw === undefined || raw === null || raw === '') return null;
    const option = q.options?.find((o) => String(o.value) === String(raw));
    let score = q.type === 'scale'
      ? Math.round(((Number(raw) - 1) / 4) * 100)
      : Number(raw);
    return {
      id: q.id,
      question: q.text,
      answer: option?.label || raw,
      score,
      weight: q.weight,
    };
  }).filter(Boolean);

  return candidate;
}
