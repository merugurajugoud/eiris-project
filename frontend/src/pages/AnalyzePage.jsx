import React, { useState, useEffect } from 'react';
import Navbar from '../components/Navbar.jsx';
import api from '../api/axios.js';

const EMPTY = {
  candidateName: '', jobRole: '',
  requiredSkills: '', requiredExperience: '',
  candidateSkills: '', candidateExperience: '',
  interviewScore: '', requiresDegree: false, hasDegree: false,
};

function validate(form) {
  const e = {};
  if (!form.jobRole.trim()) e.jobRole = 'Job role is required.';
  if (!form.requiredSkills.trim()) e.requiredSkills = 'At least one required skill is needed.';
  if (form.requiredExperience === '' || isNaN(Number(form.requiredExperience)) || Number(form.requiredExperience) < 0)
    e.requiredExperience = 'Enter a valid number (0 or more).';
  if (!form.candidateSkills.trim()) e.candidateSkills = 'At least one candidate skill is needed.';
  if (form.candidateExperience === '' || isNaN(Number(form.candidateExperience)) || Number(form.candidateExperience) < 0)
    e.candidateExperience = 'Enter a valid number (0 or more).';
  if (form.interviewScore !== '' && (isNaN(Number(form.interviewScore)) || Number(form.interviewScore) < 0 || Number(form.interviewScore) > 100))
    e.interviewScore = 'Score must be between 0 and 100.';
  return e;
}

export default function AnalyzePage() {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState('');
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);

  useEffect(() => {
    api.get('/candidates').then(({ data }) => setHistory(data.candidates || [])).catch(() => {}).finally(() => setHistoryLoading(false));
  }, [result]); // refetch after new submission

  function setField(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: '' }));
    if (serverError) setServerError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const errs = validate(form);
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setErrors({});
    setLoading(true);
    setServerError('');
    setResult(null);
    try {
      const { data } = await api.post('/rejection/analyze', {
        candidateName: form.candidateName.trim() || 'Unknown',
        jobRole: form.jobRole.trim(),
        requiredSkills: form.requiredSkills,
        requiredExperience: form.requiredExperience,
        candidateSkills: form.candidateSkills,
        candidateExperience: form.candidateExperience,
        interviewScore: form.interviewScore,
        requiresDegree: form.requiresDegree,
        hasDegree: form.hasDegree,
      });
      setResult(data);
      setTimeout(() => document.getElementById('result-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    } catch (err) {
      setServerError(err.response?.data?.message || 'Analysis failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  function handleReset() { setForm(EMPTY); setResult(null); setErrors({}); setServerError(''); }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="bg-gradient-to-r from-primary-600 to-indigo-600 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
          <div className="flex items-center gap-3 mb-1">
            <span className="text-2xl">🔍</span>
            <h1 className="text-2xl font-bold">Analyze Candidate</h1>
          </div>
          <p className="text-primary-100 text-sm">Enter job requirements and candidate details to get an explainable hiring decision.</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="grid grid-cols-1 xl:grid-cols-5 gap-8">
          {/* Form */}
          <div className="xl:col-span-2">
            <form onSubmit={handleSubmit} autoComplete="off" noValidate className="space-y-5">
              <FormSection title="Job Details" icon="💼">
                <Field label="Job Role / Position" error={errors.jobRole} required>
                  <input autoComplete="off" name="eiris-jobrole" className={`input-field ${errors.jobRole ? 'border-red-400' : ''}`}
                    placeholder="e.g. Senior Frontend Engineer" value={form.jobRole} onChange={(e) => setField('jobRole', e.target.value)} />
                </Field>
                <Field label="Required Skills" hint="comma-separated" error={errors.requiredSkills} required>
                  <TagInput autoComplete="off" name="eiris-reqskills" value={form.requiredSkills} onChange={(v) => setField('requiredSkills', v)}
                    placeholder="e.g. React, TypeScript, Node.js" hasError={!!errors.requiredSkills} />
                </Field>
                <Field label="Required Experience (years)" error={errors.requiredExperience} required>
                  <input type="number" min="0" max="40" autoComplete="off" name="eiris-reqexp"
                    className={`input-field ${errors.requiredExperience ? 'border-red-400' : ''}`}
                    placeholder="e.g. 5" value={form.requiredExperience} onChange={(e) => setField('requiredExperience', e.target.value)} />
                </Field>
                <Field label="Degree Required?">
                  <Toggle checked={form.requiresDegree} onChange={(v) => setField('requiresDegree', v)} label="This role requires a formal degree" />
                </Field>
              </FormSection>

              <FormSection title="Candidate Details" icon="👤">
                <Field label="Candidate Name">
                  <input autoComplete="off" name="eiris-candname" className="input-field" placeholder="e.g. Jane Doe"
                    value={form.candidateName} onChange={(e) => setField('candidateName', e.target.value)} />
                </Field>
                <Field label="Candidate Skills" hint="comma-separated" error={errors.candidateSkills} required>
                  <TagInput autoComplete="off" name="eiris-candskills" value={form.candidateSkills} onChange={(v) => setField('candidateSkills', v)}
                    placeholder="e.g. React, JavaScript, CSS" hasError={!!errors.candidateSkills} />
                </Field>
                <Field label="Years of Experience" error={errors.candidateExperience} required>
                  <input type="number" min="0" max="40" autoComplete="off" name="eiris-candexp"
                    className={`input-field ${errors.candidateExperience ? 'border-red-400' : ''}`}
                    placeholder="e.g. 3" value={form.candidateExperience} onChange={(e) => setField('candidateExperience', e.target.value)} />
                </Field>
                <Field label="Interview Score" hint="0–100, optional" error={errors.interviewScore}>
                  <div className="relative">
                    <input type="number" min="0" max="100" autoComplete="off" name="eiris-score"
                      className={`input-field pr-14 ${errors.interviewScore ? 'border-red-400' : ''}`}
                      placeholder="e.g. 72" value={form.interviewScore} onChange={(e) => setField('interviewScore', e.target.value)} />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400 font-medium">/ 100</span>
                  </div>
                  {form.interviewScore !== '' && !errors.interviewScore && <ScoreBar value={Number(form.interviewScore)} />}
                </Field>
                <Field label="Candidate has a degree?">
                  <Toggle checked={form.hasDegree} onChange={(v) => setField('hasDegree', v)} label="Candidate holds a formal degree" />
                </Field>
              </FormSection>

              {serverError && (
                <div className="px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm flex items-center gap-2">
                  <span>⚠</span> {serverError}
                </div>
              )}

              <div className="flex gap-3">
                <button type="submit" disabled={loading} className="btn-primary flex-1">
                  {loading ? <Spinner label="Analyzing..." /> : '🔍 Analyze Candidate'}
                </button>
                {result && (
                  <button type="button" onClick={handleReset} className="px-4 py-3 rounded-xl border border-gray-200 text-gray-500 text-sm hover:bg-gray-50 transition-colors">
                    Reset
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* Result */}
          <div className="xl:col-span-3 space-y-6" id="result-section">
            {!result && !loading && <EmptyState />}
            {loading && <LoadingState />}
            {result && !loading && <ResultPanel result={result} />}

            {/* History */}
            <HistoryPanel history={history} loading={historyLoading} />
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Result Panel ──────────────────────────────────────────────────────────────
function ResultPanel({ result }) {
  const rejected = result.decision === 'rejected';
  return (
    <div className="space-y-4">
      {/* Decision banner */}
      <div className={`rounded-2xl overflow-hidden border shadow-sm ${rejected ? 'border-red-200' : 'border-green-200'}`}>
        <div className={`px-6 py-5 text-white ${rejected ? 'bg-gradient-to-r from-red-500 to-rose-600' : 'bg-gradient-to-r from-green-500 to-emerald-600'}`}>
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-4">
              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-3xl ${rejected ? 'bg-red-400/30' : 'bg-green-400/30'}`}>
                {rejected ? '✗' : '✓'}
              </div>
              <div>
                <span className={`inline-block px-3 py-0.5 rounded-full text-xs font-bold uppercase tracking-widest mb-1 ${rejected ? 'bg-red-400/30' : 'bg-green-400/30'}`}>
                  {rejected ? 'Rejected' : 'Accepted'}
                </span>
                <p className="font-bold text-lg">{result.candidateName}</p>
                <p className="text-white/80 text-sm">for {result.jobRole}</p>
              </div>
            </div>
            <div className="text-center bg-white/10 rounded-2xl px-5 py-3">
              <p className="text-3xl font-bold">{result.matchScore}%</p>
              <p className="text-white/70 text-xs mt-0.5">Match Score</p>
            </div>
          </div>
          <p className="mt-4 text-white/90 text-sm leading-relaxed border-t border-white/20 pt-4">{result.summary}</p>
        </div>
        {/* Breakdown bars */}
        <div className="bg-white px-6 py-5 grid grid-cols-2 sm:grid-cols-4 gap-4">
          <BreakdownBar label="Skills" value={result.breakdown.skills.score} icon="🛠" />
          <BreakdownBar label="Experience" value={result.breakdown.experience.score} icon="⏱" />
          <BreakdownBar label="Interview" value={result.breakdown.interview.score} icon="📊" />
          <BreakdownBar label="Education" value={result.breakdown.education.passed ? 100 : 0} icon="🎓" binary />
        </div>
      </div>

      {/* Rejection reasons as bullet points */}
      {result.reasons.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-50 flex items-center gap-2">
            <span>❌</span>
            <h3 className="text-sm font-semibold text-gray-800">Rejection Reasons</h3>
            <span className="ml-auto px-2 py-0.5 bg-red-50 text-red-600 rounded-full text-xs font-semibold">{result.reasons.length}</span>
          </div>
          <ul className="divide-y divide-gray-50">
            {result.reasons.map((r) => (
              <li key={r.id} className="px-5 py-4 flex items-start gap-3">
                <span className={`mt-0.5 w-9 h-9 rounded-xl flex items-center justify-center text-base flex-shrink-0 border ${
                  r.severity === 'high' ? 'bg-red-50 border-red-100 text-red-700' : 'bg-orange-50 border-orange-100 text-orange-700'
                }`}>{categoryIcon(r.category)}</span>
                <div className="flex-1">
                  <div className="flex items-center gap-2 flex-wrap mb-0.5">
                    <p className="text-sm font-semibold text-gray-800">{r.label}</p>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium border ${
                      r.severity === 'high' ? 'bg-red-50 border-red-100 text-red-700' : 'bg-orange-50 border-orange-100 text-orange-700'
                    }`}>{r.severity}</span>
                  </div>
                  <p className="text-sm text-gray-600 leading-relaxed">{r.explanation}</p>
                  {r.suggestion && (
                    <p className="text-xs text-gray-400 mt-1 flex items-start gap-1">
                      <span className="flex-shrink-0">💡</span><span>{r.suggestion}</span>
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Skills breakdown */}
      {result.breakdown.skills.required.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-50 flex items-center gap-2">
            <span>🛠</span>
            <h3 className="text-sm font-semibold text-gray-800">Skills Breakdown</h3>
            <span className="ml-auto text-xs text-gray-400">{result.breakdown.skills.matched.length}/{result.breakdown.skills.required.length} matched</span>
          </div>
          <div className="px-5 py-4 space-y-3">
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
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Candidate Skills</p>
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

      {/* Warnings */}
      {result.warnings?.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-50 flex items-center gap-2">
            <span>⚠️</span>
            <h3 className="text-sm font-semibold text-gray-800">Recommendations</h3>
          </div>
          <ul className="divide-y divide-gray-50">
            {result.warnings.map((r) => (
              <li key={r.id} className="px-5 py-4 flex items-start gap-3">
                <span className="mt-0.5 w-9 h-9 rounded-xl flex items-center justify-center text-base flex-shrink-0 border bg-yellow-50 border-yellow-100 text-yellow-700">{categoryIcon(r.category)}</span>
                <div>
                  <p className="text-sm font-semibold text-gray-800 mb-0.5">{r.label}</p>
                  <p className="text-sm text-gray-600 leading-relaxed">{r.explanation}</p>
                  {r.suggestion && <p className="text-xs text-gray-400 mt-1 flex items-start gap-1"><span>💡</span><span>{r.suggestion}</span></p>}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {result.reasons.length === 0 && (
        <div className="bg-white rounded-2xl border border-green-100 shadow-sm p-6 text-center">
          <div className="text-4xl mb-3">🎉</div>
          <p className="font-semibold text-gray-800 mb-1">All criteria passed</p>
          <p className="text-sm text-gray-500">This candidate is recommended to proceed to the next hiring stage.</p>
        </div>
      )}

      <p className="text-xs text-gray-400 text-right">
        {result.meta.failedCriteria}/{result.meta.totalCriteria} criteria failed · {new Date(result.meta.evaluatedAt).toLocaleTimeString()}
      </p>
    </div>
  );
}

// ── History Panel ─────────────────────────────────────────────────────────────
function HistoryPanel({ history, loading }) {
  if (loading) return null;
  if (!history.length) return null;
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-gray-50 flex items-center gap-2">
        <span>🗂</span>
        <h3 className="text-sm font-semibold text-gray-800">Recent Submissions</h3>
        <span className="ml-auto text-xs text-gray-400">{history.length} total</span>
      </div>
      <div className="divide-y divide-gray-50 max-h-72 overflow-y-auto">
        {history.map((c) => (
          <div key={c._id} className="px-5 py-3 flex items-center gap-3">
            <span className={`w-2 h-2 rounded-full flex-shrink-0 ${c.decision === 'accepted' ? 'bg-green-500' : 'bg-red-500'}`} />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-800 truncate">{c.candidateName} <span className="text-gray-400 font-normal">→ {c.jobRole}</span></p>
              <p className="text-xs text-gray-400">{new Date(c.createdAt).toLocaleDateString()} · {c.source}</p>
            </div>
            <div className="text-right flex-shrink-0">
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${c.decision === 'accepted' ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'}`}>
                {c.matchScore}%
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Shared sub-components ─────────────────────────────────────────────────────
function categoryIcon(cat) {
  return { Skills: '🛠', Experience: '⏱', Interview: '📊', Education: '🎓' }[cat] || '⚠';
}

function BreakdownBar({ label, value, icon, binary }) {
  const color = value >= 80 ? 'bg-green-500' : value >= 60 ? 'bg-yellow-400' : 'bg-red-500';
  const text  = value >= 80 ? 'text-green-600' : value >= 60 ? 'text-yellow-600' : 'text-red-600';
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-xs text-gray-500">{icon} {label}</span>
        <span className={`text-xs font-bold ${text}`}>{binary ? (value === 100 ? '✓' : '✗') : `${value}%`}</span>
      </div>
      <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-700 ${color}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

function ScoreBar({ value }) {
  const color = value >= 80 ? 'bg-green-500' : value >= 60 ? 'bg-yellow-400' : 'bg-red-500';
  const label = value >= 80 ? 'Strong' : value >= 60 ? 'Passing' : 'Below threshold';
  return (
    <div className="mt-2">
      <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${value}%` }} />
      </div>
      <p className="text-xs text-gray-400 mt-1">{label} ({value}/100)</p>
    </div>
  );
}

function Toggle({ checked, onChange, label }) {
  return (
    <label className="flex items-center gap-3 cursor-pointer">
      <div onClick={() => onChange(!checked)}
        className={`relative w-10 h-5 rounded-full transition-colors cursor-pointer flex-shrink-0 ${checked ? 'bg-primary-500' : 'bg-gray-200'}`}>
        <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${checked ? 'translate-x-5' : 'translate-x-0.5'}`} />
      </div>
      <span className="text-sm text-gray-600 select-none">{label}</span>
    </label>
  );
}

function TagInput({ value, onChange, placeholder, hasError, ...rest }) {
  const tags = value ? value.split(',').map((s) => s.trim()).filter(Boolean) : [];
  return (
    <div>
      <input className={`input-field ${hasError ? 'border-red-400' : ''}`} placeholder={placeholder}
        value={value} onChange={(e) => onChange(e.target.value)} {...rest} />
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-2">
          {tags.map((t) => <span key={t} className="px-2 py-0.5 bg-primary-50 text-primary-600 rounded-md text-xs font-medium border border-primary-100">{t}</span>)}
        </div>
      )}
    </div>
  );
}

function FormSection({ title, icon, children }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-gray-50 flex items-center gap-2">
        <span>{icon}</span>
        <h3 className="text-sm font-semibold text-gray-800">{title}</h3>
      </div>
      <div className="px-5 py-4 space-y-4">{children}</div>
    </div>
  );
}

function Field({ label, hint, required, error, children }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
        {label}
        {hint && <span className="normal-case font-normal text-gray-400 ml-1">({hint})</span>}
        {required && <span className="text-red-400 ml-0.5">*</span>}
      </label>
      {children}
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}

function Spinner({ label }) {
  return (
    <span className="flex items-center justify-center gap-2">
      <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
      </svg>
      {label}
    </span>
  );
}

function EmptyState() {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-12 flex flex-col items-center justify-center text-center min-h-[400px]">
      <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-primary-50 to-indigo-50 border border-primary-100 flex items-center justify-center text-4xl mb-5">🔍</div>
      <h3 className="font-semibold text-gray-700 mb-2">Ready to analyze</h3>
      <p className="text-sm text-gray-400 max-w-xs leading-relaxed">
        Fill in the form and click <span className="font-medium text-gray-500">Analyze Candidate</span> to get an explainable decision.
      </p>
      <div className="mt-6 grid grid-cols-2 gap-3 w-full max-w-xs">
        {[{ icon: '🛠', label: 'Skills match' }, { icon: '⏱', label: 'Experience gap' }, { icon: '📊', label: 'Interview score' }, { icon: '🎓', label: 'Education check' }].map((item) => (
          <div key={item.label} className="flex items-center gap-2 px-3 py-2 bg-gray-50 rounded-xl border border-gray-100">
            <span className="text-sm">{item.icon}</span>
            <span className="text-xs text-gray-500">{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-12 flex flex-col items-center justify-center gap-4 min-h-[400px]">
      <svg className="animate-spin h-10 w-10 text-primary-400" viewBox="0 0 24 24" fill="none">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
      </svg>
      <p className="text-gray-400 text-sm">Running inference engine...</p>
    </div>
  );
}
