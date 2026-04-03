import React, { useState, useEffect } from 'react';
import Navbar from '../components/Navbar.jsx';
import api from '../api/axios.js';

// ── Hardcoded question bank (mirrors backend) ─────────────────────────────────
const SECTIONS = [
  {
    id: 'job', title: 'Job Requirements', icon: '💼',
    description: 'Tell us about the role you are applying for.',
    questions: [
      { id: 'jobRole', text: 'What job role are you applying for?', type: 'text', placeholder: 'e.g. Frontend Developer, Data Analyst', required: true },
      { id: 'requiredSkills', text: 'What skills does this role require?', hint: 'List the skills mentioned in the job description.', type: 'tags', placeholder: 'e.g. React, Python, SQL', required: true },
      { id: 'requiredExperience', text: 'How many years of experience does the role require?', type: 'number', min: 0, max: 20, placeholder: 'e.g. 2', required: true },
      { id: 'requiresDegree', text: 'Does this role require a formal degree?', type: 'yesno', required: true },
    ],
  },
  {
    id: 'background', title: 'Your Background', icon: '👤',
    description: 'Tell us about yourself and your experience.',
    questions: [
      { id: 'candidateName', text: 'What is your full name?', type: 'text', placeholder: 'e.g. Jane Doe', required: true },
      { id: 'candidateSkills', text: 'What technical skills do you have?', hint: 'Include programming languages, frameworks, tools, etc.', type: 'tags', placeholder: 'e.g. JavaScript, React, Git', required: true },
      { id: 'candidateExperience', text: 'How many years of relevant work experience do you have?', hint: 'Include internships, part-time, and freelance work.', type: 'number', min: 0, max: 40, placeholder: 'e.g. 1', required: true },
      { id: 'hasDegree', text: "Do you hold a formal degree (Bachelor's or higher)?", type: 'yesno', required: true },
    ],
  },
  {
    id: 'interview', title: 'Interview Questions', icon: '🎯',
    description: 'Answer honestly — your score is calculated automatically.',
    questions: [
      {
        id: 'q_problem_solving', text: 'How comfortable are you with solving complex technical problems independently?', type: 'scale', weight: 20,
        options: [
          { value: 1, label: 'Not comfortable — I need a lot of guidance' },
          { value: 2, label: 'Somewhat — I can handle simple problems' },
          { value: 3, label: 'Comfortable — I can solve most problems with some research' },
          { value: 4, label: 'Very comfortable — I regularly solve complex problems' },
          { value: 5, label: 'Expert — I mentor others in problem solving' },
        ],
      },
      {
        id: 'q_teamwork', text: 'How would you describe your experience working in a team environment?', type: 'mcq', weight: 15,
        options: [
          { value: 10, label: 'I have never worked in a team' },
          { value: 40, label: 'I have worked in small teams on academic projects' },
          { value: 70, label: 'I have worked in professional teams on real projects' },
          { value: 90, label: 'I have led teams and managed cross-functional collaboration' },
        ],
      },
      {
        id: 'q_learning', text: 'How quickly do you pick up new technologies or tools?', type: 'scale', weight: 20,
        options: [
          { value: 1, label: 'Slowly — I need extensive time and support' },
          { value: 2, label: 'Below average — takes me longer than most' },
          { value: 3, label: 'Average — I learn at a normal pace' },
          { value: 4, label: 'Fast — I can pick up new tools within days' },
          { value: 5, label: 'Very fast — I often self-teach advanced topics quickly' },
        ],
      },
      {
        id: 'q_projects', text: 'Have you built or contributed to real-world projects (personal, open-source, or professional)?', type: 'mcq', weight: 25,
        options: [
          { value: 10, label: 'No, only academic assignments' },
          { value: 40, label: 'Yes, a few personal/hobby projects' },
          { value: 70, label: 'Yes, open-source contributions or freelance work' },
          { value: 95, label: 'Yes, multiple professional or production-level projects' },
        ],
      },
      {
        id: 'q_communication', text: 'How would you rate your ability to explain technical concepts to non-technical stakeholders?', type: 'scale', weight: 20,
        options: [
          { value: 1, label: 'Poor — I struggle to simplify technical topics' },
          { value: 2, label: 'Fair — I can explain basics but not complex topics' },
          { value: 3, label: 'Good — I can explain most things clearly' },
          { value: 4, label: 'Very good — I regularly present to mixed audiences' },
          { value: 5, label: 'Excellent — I am known for clear technical communication' },
        ],
      },
    ],
  },
];

// ── Main page component ───────────────────────────────────────────────────────
export default function QuestionnairePage() {
  const [step, setStep] = useState(0); // 0 = intro, 1..N = sections, N+1 = result
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const totalSteps = SECTIONS.length;
  const isIntro = step === 0;
  const isResult = step === totalSteps + 1;
  const currentSection = !isIntro && !isResult ? SECTIONS[step - 1] : null;
  const progress = isResult ? 100 : Math.round((step / totalSteps) * 100);

  function setAnswer(id, value) {
    setAnswers((a) => ({ ...a, [id]: value }));
  }

  function canProceed() {
    if (!currentSection) return true;
    return currentSection.questions
      .filter((q) => q.required)
      .every((q) => {
        const v = answers[q.id];
        return v !== undefined && v !== '' && v !== null;
      });
  }

  function handleNext() {
    if (step < totalSteps) { setStep((s) => s + 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }
    else handleSubmit();
  }

  function handleBack() {
    setStep((s) => Math.max(0, s - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleSubmit() {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.post('/questionnaire/submit', { answers });
      setResult(data);
      setStep(totalSteps + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err.response?.data?.message || 'Submission failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  function handleRestart() {
    setAnswers({});
    setResult(null);
    setError('');
    setStep(0);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      {/* Hero */}
      <div className="bg-gradient-to-r from-violet-600 to-primary-600 text-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
          <div className="flex items-center gap-3 mb-1">
            <span className="text-2xl">📋</span>
            <h1 className="text-2xl font-bold">Interview Questionnaire</h1>
          </div>
          <p className="text-violet-100 text-sm">
            Answer a structured set of questions to receive an explainable hiring decision.
          </p>
          {!isIntro && !isResult && (
            <div className="mt-4">
              <div className="flex justify-between text-xs text-violet-200 mb-1.5">
                <span>Section {step} of {totalSteps}</span>
                <span>{progress}% complete</span>
              </div>
              <div className="h-1.5 bg-white/20 rounded-full overflow-hidden">
                <div className="h-full bg-white rounded-full transition-all duration-500" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
        {isIntro && <IntroScreen onStart={() => setStep(1)} />}
        {currentSection && (
          <SectionScreen
            section={currentSection}
            sectionIndex={step - 1}
            totalSections={totalSteps}
            answers={answers}
            onAnswer={setAnswer}
            onNext={handleNext}
            onBack={step > 1 ? handleBack : null}
            canProceed={canProceed()}
            loading={loading}
            isLast={step === totalSteps}
            error={error}
          />
        )}
        {isResult && result && (
          <ResultScreen result={result} onRestart={handleRestart} />
        )}
      </div>
    </div>
  );
}

// ── Intro screen ──────────────────────────────────────────────────────────────
function IntroScreen({ onStart }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="bg-gradient-to-br from-violet-50 to-primary-50 px-8 py-10 text-center border-b border-gray-100">
        <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-violet-500 to-primary-600 flex items-center justify-center text-4xl mx-auto mb-5 shadow-lg">📋</div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Interview Readiness Assessment</h2>
        <p className="text-gray-500 text-sm max-w-md mx-auto leading-relaxed">
          This questionnaire evaluates your fit for a specific job role. Answer all questions honestly to receive a detailed, explainable hiring decision.
        </p>
      </div>
      <div className="px-8 py-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          {[
            { icon: '💼', title: 'Job Requirements', desc: 'Define the role and what it needs' },
            { icon: '👤', title: 'Your Background', desc: 'Share your skills and experience' },
            { icon: '🎯', title: 'Interview Questions', desc: '5 scored questions, auto-evaluated' },
          ].map((s) => (
            <div key={s.title} className="text-center p-4 bg-gray-50 rounded-xl border border-gray-100">
              <div className="text-2xl mb-2">{s.icon}</div>
              <p className="text-sm font-semibold text-gray-700">{s.title}</p>
              <p className="text-xs text-gray-400 mt-1">{s.desc}</p>
            </div>
          ))}
        </div>
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 mb-6 flex items-start gap-3">
          <span className="text-lg flex-shrink-0">💡</span>
          <p className="text-sm text-amber-700 leading-relaxed">
            Your interview score is computed automatically from your answers. The system will explain exactly why you were accepted or rejected based on skills, experience, education, and interview performance.
          </p>
        </div>
        <button onClick={onStart} className="btn-primary">
          Start Assessment →
        </button>
      </div>
    </div>
  );
}

// ── Section screen ────────────────────────────────────────────────────────────
function SectionScreen({ section, sectionIndex, totalSections, answers, onAnswer, onNext, onBack, canProceed, loading, isLast, error }) {
  return (
    <div className="space-y-5">
      {/* Section header */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm px-6 py-5">
        <div className="flex items-center gap-3 mb-1">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-primary-600 flex items-center justify-center text-xl shadow-sm">
            {section.icon}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-violet-500 uppercase tracking-wide">Section {sectionIndex + 1} of {totalSections}</span>
            </div>
            <h2 className="text-lg font-bold text-gray-900">{section.title}</h2>
          </div>
        </div>
        <p className="text-sm text-gray-500 mt-1 ml-13">{section.description}</p>
      </div>

      {/* Questions */}
      {section.questions.map((q, qi) => (
        <QuestionCard
          key={q.id}
          question={q}
          index={qi}
          value={answers[q.id]}
          onChange={(v) => onAnswer(q.id, v)}
        />
      ))}

      {error && (
        <div className="px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm flex items-center gap-2">
          <span>⚠</span> {error}
        </div>
      )}

      {/* Navigation */}
      <div className="flex gap-3 pt-2">
        {onBack && (
          <button onClick={onBack} className="px-5 py-3 rounded-xl border border-gray-200 text-gray-600 text-sm font-medium hover:bg-gray-50 transition-colors">
            ← Back
          </button>
        )}
        <button
          onClick={onNext}
          disabled={!canProceed || loading}
          className="btn-primary flex-1"
        >
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
              </svg>
              Analyzing...
            </span>
          ) : isLast ? '🔍 Submit & Get Results' : 'Next Section →'}
        </button>
      </div>
      {!canProceed && (
        <p className="text-xs text-amber-600 text-center">Please answer all required questions to continue.</p>
      )}
    </div>
  );
}

// ── Question card ─────────────────────────────────────────────────────────────
function QuestionCard({ question: q, index, value, onChange }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm px-6 py-5">
      <div className="flex items-start gap-3 mb-4">
        <span className="w-6 h-6 rounded-full bg-violet-100 text-violet-600 text-xs font-bold flex items-center justify-center flex-shrink-0 mt-0.5">
          {index + 1}
        </span>
        <div>
          <p className="text-sm font-semibold text-gray-800 leading-relaxed">{q.text}</p>
          {q.hint && <p className="text-xs text-gray-400 mt-0.5">{q.hint}</p>}
          {q.required && <span className="text-xs text-red-400">* Required</span>}
        </div>
      </div>

      <div className="ml-9">
        {q.type === 'text' && (
          <input className="input-field" placeholder={q.placeholder} value={value || ''} onChange={(e) => onChange(e.target.value)} />
        )}
        {q.type === 'number' && (
          <input type="number" min={q.min} max={q.max} className="input-field w-40" placeholder={q.placeholder} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />
        )}
        {q.type === 'tags' && (
          <TagInput value={value || ''} onChange={onChange} placeholder={q.placeholder} />
        )}
        {q.type === 'yesno' && (
          <YesNoInput value={value} onChange={onChange} />
        )}
        {q.type === 'scale' && (
          <ScaleInput options={q.options} value={value} onChange={onChange} />
        )}
        {q.type === 'mcq' && (
          <McqInput options={q.options} value={value} onChange={onChange} />
        )}
      </div>
    </div>
  );
}

// ── Input components ──────────────────────────────────────────────────────────
function TagInput({ value, onChange, placeholder }) {
  const tags = value ? value.split(',').map((s) => s.trim()).filter(Boolean) : [];
  return (
    <div>
      <input className="input-field" placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} />
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-2">
          {tags.map((t) => (
            <span key={t} className="px-2.5 py-1 bg-violet-50 text-violet-700 rounded-lg text-xs font-medium border border-violet-100">{t}</span>
          ))}
        </div>
      )}
    </div>
  );
}

function YesNoInput({ value, onChange }) {
  return (
    <div className="flex gap-3">
      {['yes', 'no'].map((opt) => (
        <button
          key={opt}
          type="button"
          onClick={() => onChange(opt)}
          className={`flex-1 py-3 rounded-xl border-2 text-sm font-semibold transition-all ${
            value === opt
              ? opt === 'yes'
                ? 'border-green-500 bg-green-50 text-green-700'
                : 'border-red-400 bg-red-50 text-red-600'
              : 'border-gray-200 text-gray-500 hover:border-gray-300 hover:bg-gray-50'
          }`}
        >
          {opt === 'yes' ? '✓ Yes' : '✗ No'}
        </button>
      ))}
    </div>
  );
}

function ScaleInput({ options, value, onChange }) {
  return (
    <div className="space-y-2">
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(String(opt.value))}
          className={`w-full text-left px-4 py-3 rounded-xl border-2 text-sm transition-all flex items-center gap-3 ${
            String(value) === String(opt.value)
              ? 'border-violet-500 bg-violet-50 text-violet-800'
              : 'border-gray-100 text-gray-600 hover:border-violet-200 hover:bg-violet-50/50'
          }`}
        >
          <span className={`w-6 h-6 rounded-full border-2 flex items-center justify-center text-xs font-bold flex-shrink-0 ${
            String(value) === String(opt.value) ? 'border-violet-500 bg-violet-500 text-white' : 'border-gray-300 text-gray-400'
          }`}>{opt.value}</span>
          <span>{opt.label}</span>
        </button>
      ))}
    </div>
  );
}

function McqInput({ options, value, onChange }) {
  return (
    <div className="space-y-2">
      {options.map((opt, i) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(String(opt.value))}
          className={`w-full text-left px-4 py-3 rounded-xl border-2 text-sm transition-all flex items-center gap-3 ${
            String(value) === String(opt.value)
              ? 'border-violet-500 bg-violet-50 text-violet-800'
              : 'border-gray-100 text-gray-600 hover:border-violet-200 hover:bg-violet-50/50'
          }`}
        >
          <span className={`w-6 h-6 rounded-full border-2 flex items-center justify-center text-xs font-bold flex-shrink-0 ${
            String(value) === String(opt.value) ? 'border-violet-500 bg-violet-500 text-white' : 'border-gray-300 text-gray-400'
          }`}>{String.fromCharCode(65 + i)}</span>
          <span>{opt.label}</span>
        </button>
      ))}
    </div>
  );
}

// ── Result screen ─────────────────────────────────────────────────────────────
function ResultScreen({ result, onRestart }) {
  const rejected = result.decision === 'rejected';
  const [showBreakdown, setShowBreakdown] = useState(false);

  return (
    <div className="space-y-5">
      {/* Decision banner */}
      <div className={`rounded-2xl overflow-hidden border shadow-sm ${rejected ? 'border-red-200' : 'border-green-200'}`}>
        <div className={`px-6 py-6 text-white ${rejected ? 'bg-gradient-to-r from-red-500 to-rose-600' : 'bg-gradient-to-r from-green-500 to-emerald-600'}`}>
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-4">
              <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-4xl ${rejected ? 'bg-red-400/30' : 'bg-green-400/30'}`}>
                {rejected ? '✗' : '✓'}
              </div>
              <div>
                <span className={`inline-block px-3 py-0.5 rounded-full text-xs font-bold uppercase tracking-widest mb-1 ${rejected ? 'bg-red-400/30' : 'bg-green-400/30'}`}>
                  {rejected ? 'Not Selected' : 'Selected'}
                </span>
                <p className="text-xl font-bold">{result.candidateName}</p>
                <p className="text-white/80 text-sm">for {result.jobRole}</p>
              </div>
            </div>
            <div className="text-center bg-white/15 rounded-2xl px-6 py-4">
              <p className="text-4xl font-bold">{result.matchScore}%</p>
              <p className="text-white/70 text-xs mt-0.5">Overall Match</p>
            </div>
          </div>
          <p className="mt-5 text-white/90 text-sm leading-relaxed border-t border-white/20 pt-4">{result.summary}</p>
        </div>

        {/* 4-metric breakdown */}
        <div className="bg-white px-6 py-5 grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'Skills', value: result.breakdown.skills.score, icon: '🛠' },
            { label: 'Experience', value: result.breakdown.experience.score, icon: '⏱' },
            { label: 'Interview', value: result.breakdown.interview.score, icon: '📊' },
            { label: 'Education', value: result.breakdown.education.passed ? 100 : 0, icon: '🎓', binary: true },
          ].map((m) => {
            const color = m.value >= 80 ? 'bg-green-500' : m.value >= 60 ? 'bg-yellow-400' : 'bg-red-500';
            const text = m.value >= 80 ? 'text-green-600' : m.value >= 60 ? 'text-yellow-600' : 'text-red-600';
            return (
              <div key={m.label}>
                <div className="flex justify-between items-center mb-1.5">
                  <span className="text-xs text-gray-500">{m.icon} {m.label}</span>
                  <span className={`text-xs font-bold ${text}`}>{m.binary ? (m.value === 100 ? '✓ Pass' : '✗ Fail') : `${m.value}%`}</span>
                </div>
                <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full transition-all duration-700 ${color}`} style={{ width: `${m.value}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Rejection reasons */}
      {result.reasons.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-50 flex items-center gap-2">
            <span>❌</span>
            <h3 className="text-sm font-semibold text-gray-800">Why You Were Not Selected</h3>
            <span className="ml-auto px-2 py-0.5 bg-red-50 text-red-600 rounded-full text-xs font-semibold">{result.reasons.length} issue{result.reasons.length > 1 ? 's' : ''}</span>
          </div>
          <div className="divide-y divide-gray-50">
            {result.reasons.map((r) => <ReasonCard key={r.id} reason={r} />)}
          </div>
        </div>
      )}

      {/* Skills breakdown */}
      {result.breakdown.skills.required.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-50 flex items-center gap-2">
            <span>🛠</span>
            <h3 className="text-sm font-semibold text-gray-800">Skills Analysis</h3>
            <span className="ml-auto text-xs text-gray-400">
              {result.breakdown.skills.matched.length}/{result.breakdown.skills.required.length} matched
            </span>
          </div>
          <div className="px-5 py-4 space-y-4">
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Required Skills</p>
              <div className="flex flex-wrap gap-2">
                {result.breakdown.skills.required.map((s) => {
                  const ok = result.breakdown.skills.matched.includes(s);
                  return (
                    <span key={s} className={`px-2.5 py-1 rounded-lg text-xs font-medium flex items-center gap-1 border ${ok ? 'bg-green-50 text-green-700 border-green-200' : 'bg-red-50 text-red-600 border-red-200'}`}>
                      {ok ? '✓' : '✗'} {s}
                    </span>
                  );
                })}
              </div>
            </div>
            {result.breakdown.skills.candidate.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Your Skills</p>
                <div className="flex flex-wrap gap-2">
                  {result.breakdown.skills.candidate.map((s) => (
                    <span key={s} className="px-2.5 py-1 rounded-lg text-xs font-medium bg-gray-50 text-gray-600 border border-gray-200">{s}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Interview score breakdown */}
      {result.questionBreakdown?.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <button
            onClick={() => setShowBreakdown((v) => !v)}
            className="w-full px-5 py-4 border-b border-gray-50 flex items-center gap-2 hover:bg-gray-50 transition-colors text-left"
          >
            <span>📊</span>
            <h3 className="text-sm font-semibold text-gray-800">Interview Score Breakdown</h3>
            <span className="ml-auto text-xs text-gray-400 flex items-center gap-1">
              {result.breakdown.interview.raw}/100 {showBreakdown ? '▲' : '▼'}
            </span>
          </button>
          {showBreakdown && (
            <div className="divide-y divide-gray-50">
              {result.questionBreakdown.map((q) => (
                <div key={q.id} className="px-5 py-4">
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <p className="text-sm text-gray-700 leading-relaxed flex-1">{q.question}</p>
                    <span className={`text-xs font-bold flex-shrink-0 px-2 py-0.5 rounded-full ${q.score >= 80 ? 'bg-green-50 text-green-600' : q.score >= 60 ? 'bg-yellow-50 text-yellow-600' : 'bg-red-50 text-red-600'}`}>
                      {q.score}/100
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 italic mb-2">"{q.answer}"</p>
                  <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${q.score >= 80 ? 'bg-green-500' : q.score >= 60 ? 'bg-yellow-400' : 'bg-red-500'}`} style={{ width: `${q.score}%` }} />
                  </div>
                  <p className="text-xs text-gray-400 mt-1">Weight: {q.weight}%</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Warnings */}
      {result.warnings?.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-50 flex items-center gap-2">
            <span>⚠️</span>
            <h3 className="text-sm font-semibold text-gray-800">Recommendations</h3>
          </div>
          <div className="divide-y divide-gray-50">
            {result.warnings.map((r) => <ReasonCard key={r.id} reason={r} type="warning" />)}
          </div>
        </div>
      )}

      {/* Accepted */}
      {result.reasons.length === 0 && (
        <div className="bg-white rounded-2xl border border-green-100 shadow-sm p-8 text-center">
          <div className="text-5xl mb-3">🎉</div>
          <p className="font-bold text-gray-800 text-lg mb-1">Congratulations!</p>
          <p className="text-sm text-gray-500">You meet all the requirements and are recommended to proceed to the next stage.</p>
        </div>
      )}

      {/* Meta + restart */}
      <div className="flex items-center justify-between pt-2">
        <p className="text-xs text-gray-400">
          {result.meta.failedCriteria}/{result.meta.totalCriteria} criteria failed · {new Date(result.meta.evaluatedAt).toLocaleTimeString()}
        </p>
        <button onClick={onRestart} className="px-4 py-2 rounded-xl border border-gray-200 text-sm text-gray-600 hover:bg-gray-50 transition-colors">
          ↺ Start Over
        </button>
      </div>
    </div>
  );
}

// ── Reason card ───────────────────────────────────────────────────────────────
function ReasonCard({ reason, type = 'rejection' }) {
  const isRejection = type === 'rejection';
  const sev = {
    high:   isRejection ? 'bg-red-50 border-red-100 text-red-700' : 'bg-orange-50 border-orange-100 text-orange-700',
    medium: isRejection ? 'bg-orange-50 border-orange-100 text-orange-700' : 'bg-yellow-50 border-yellow-100 text-yellow-700',
    low:    'bg-yellow-50 border-yellow-100 text-yellow-700',
  };
  const icons = { Skills: '🛠', Experience: '⏱', Interview: '📊', Education: '🎓' };
  return (
    <div className="px-5 py-4 flex items-start gap-3">
      <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-base flex-shrink-0 border ${sev[reason.severity]}`}>
        {icons[reason.category] || '⚠'}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap mb-1">
          <p className="text-sm font-semibold text-gray-800">{reason.label}</p>
          <span className={`px-2 py-0.5 rounded-full text-xs font-medium border ${sev[reason.severity]}`}>{reason.severity}</span>
          <span className="text-xs text-gray-400">{reason.category}</span>
        </div>
        <p className="text-sm text-gray-600 leading-relaxed">{reason.explanation}</p>
        {reason.suggestion && (
          <p className="text-xs text-gray-400 mt-1.5 flex items-start gap-1">
            <span className="flex-shrink-0">💡</span><span>{reason.suggestion}</span>
          </p>
        )}
      </div>
    </div>
  );
}
