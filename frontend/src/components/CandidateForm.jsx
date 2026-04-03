import React, { useState } from 'react';

const DEFAULT = {
  name: '', yearsOfExperience: '', requiredYears: '',
  skills: '', requiredSkills: '',
  hasDegree: false, requiresDegree: false,
  interviewScore: '',
};

export default function CandidateForm({ onSubmit, loading }) {
  const [form, setForm] = useState(DEFAULT);

  function handleChange(e) {
    const { name, value, type, checked } = e.target;
    setForm((f) => ({ ...f, [name]: type === 'checkbox' ? checked : value }));
  }

  function handleSubmit(e) {
    e.preventDefault();
    onSubmit({
      name: form.name,
      yearsOfExperience: Number(form.yearsOfExperience),
      requiredYears: Number(form.requiredYears),
      skills: form.skills.split(',').map((s) => s.trim()).filter(Boolean),
      requiredSkills: form.requiredSkills.split(',').map((s) => s.trim()).filter(Boolean),
      hasDegree: form.hasDegree,
      requiresDegree: form.requiresDegree,
      interviewScore: form.interviewScore !== '' ? Number(form.interviewScore) : undefined,
    });
  }

  return (
    <div className="card p-6">
      <h3 className="text-base font-semibold text-gray-800 mb-5">Candidate Details</h3>
      <form onSubmit={handleSubmit} className="space-y-4">

        <div>
          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Candidate Name</label>
          <input name="name" className="input-field" placeholder="e.g. Jane Doe" value={form.name} onChange={handleChange} required />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Years of Experience</label>
            <input type="number" name="yearsOfExperience" className="input-field" min="0" placeholder="e.g. 3" value={form.yearsOfExperience} onChange={handleChange} required />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Required Years</label>
            <input type="number" name="requiredYears" className="input-field" min="0" placeholder="e.g. 5" value={form.requiredYears} onChange={handleChange} required />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
            Candidate Skills <span className="normal-case font-normal text-gray-400">(comma-separated)</span>
          </label>
          <input name="skills" className="input-field" placeholder="e.g. React, Node.js, SQL" value={form.skills} onChange={handleChange} />
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
            Required Skills <span className="normal-case font-normal text-gray-400">(comma-separated)</span>
          </label>
          <input name="requiredSkills" className="input-field" placeholder="e.g. React, TypeScript" value={form.requiredSkills} onChange={handleChange} />
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
            Interview Score <span className="normal-case font-normal text-gray-400">(0–100, optional)</span>
          </label>
          <input type="number" name="interviewScore" className="input-field" min="0" max="100" placeholder="e.g. 72" value={form.interviewScore} onChange={handleChange} />
        </div>

        <div className="flex flex-col gap-2 pt-1">
          {[
            { name: 'requiresDegree', label: 'Role requires a degree' },
            { name: 'hasDegree', label: 'Candidate has a degree' },
          ].map((cb) => (
            <label key={cb.name} className="flex items-center gap-2.5 cursor-pointer group">
              <input
                type="checkbox"
                name={cb.name}
                checked={form[cb.name]}
                onChange={handleChange}
                className="w-4 h-4 rounded accent-primary-500 cursor-pointer"
              />
              <span className="text-sm text-gray-600 group-hover:text-gray-800">{cb.label}</span>
            </label>
          ))}
        </div>

        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
              </svg>
              Analyzing...
            </span>
          ) : 'Analyze Candidate'}
        </button>
      </form>
    </div>
  );
}
