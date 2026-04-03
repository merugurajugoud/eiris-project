import React, { useState, useEffect } from 'react';
import Navbar from '../components/Navbar.jsx';
import { useProfile } from '../context/ProfileContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const EMPTY = {
  headline: '', location: '', bio: '', yearsOfExperience: '',
  skills: '',
  education: [{ degree: '', institution: '', year: '' }],
  projects: [{ name: '', description: '', url: '' }],
  certifications: [{ name: '', issuer: '', year: '' }],
  socialLinks: { linkedin: '', github: '', portfolio: '' },
};

function calcCompletion(form) {
  const checks = [
    form.headline?.trim(),
    form.location?.trim(),
    form.bio?.trim(),
    form.yearsOfExperience !== '' && form.yearsOfExperience !== '0',
    form.skills?.trim(),
    form.education?.some((e) => e.degree?.trim()),
    form.projects?.some((p) => p.name?.trim()),
    form.certifications?.some((c) => c.name?.trim()),
    form.socialLinks?.linkedin?.trim() || form.socialLinks?.github?.trim(),
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}

function profileToForm(p) {
  if (!p) return EMPTY;
  return {
    headline: p.headline || '',
    location: p.location || '',
    bio: p.bio || '',
    yearsOfExperience: p.yearsOfExperience ?? '',
    skills: Array.isArray(p.skills) ? p.skills.join(', ') : '',
    education: p.education?.length ? p.education : [{ degree: '', institution: '', year: '' }],
    projects: p.projects?.length ? p.projects : [{ name: '', description: '', url: '' }],
    certifications: p.certifications?.length ? p.certifications : [{ name: '', issuer: '', year: '' }],
    socialLinks: { linkedin: p.socialLinks?.linkedin || '', github: p.socialLinks?.github || '', portfolio: p.socialLinks?.portfolio || '' },
  };
}

export default function ProfilePage() {
  const { user } = useAuth();
  const { profile, profileLoading, saveProfile } = useProfile();
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    setForm(profileToForm(profile));
  }, [profile]);

  function showToast(msg, type = 'success') {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }

  function setField(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function setNested(key, index, field, value) {
    setForm((f) => {
      const arr = [...f[key]];
      arr[index] = { ...arr[index], [field]: value };
      return { ...f, [key]: arr };
    });
  }

  function addRow(key, empty) {
    setForm((f) => ({ ...f, [key]: [...f[key], empty] }));
  }

  function removeRow(key, index) {
    setForm((f) => ({ ...f, [key]: f[key].filter((_, i) => i !== index) }));
  }

  async function handleSave() {
    setSaving(true);
    const payload = {
      ...form,
      yearsOfExperience: Number(form.yearsOfExperience) || 0,
      skills: form.skills.split(',').map((s) => s.trim()).filter(Boolean),
      education: form.education.filter((e) => e.degree?.trim() || e.institution?.trim()),
      projects: form.projects.filter((p) => p.name?.trim()),
      certifications: form.certifications.filter((c) => c.name?.trim()),
    };
    const result = await saveProfile(payload);
    setSaving(false);
    if (result.success) {
      setEditing(false);
      showToast('Profile saved successfully!');
    } else {
      showToast(result.message, 'error');
    }
  }

  const completion = calcCompletion(form);

  if (profileLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex items-center justify-center h-64">
          <div className="flex items-center gap-3 text-gray-400">
            <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
            </svg>
            Loading profile...
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      {/* Toast */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 px-5 py-3 rounded-xl shadow-lg text-sm font-medium flex items-center gap-2 transition-all ${
          toast.type === 'error' ? 'bg-red-500 text-white' : 'bg-green-500 text-white'
        }`}>
          {toast.type === 'error' ? '✕' : '✓'} {toast.msg}
        </div>
      )}

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        {/* Header card */}
        <div className="bg-gradient-to-r from-primary-600 to-indigo-600 rounded-2xl p-6 sm:p-8 mb-6 text-white relative overflow-hidden">
          <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(circle at 80% 50%, white 0%, transparent 60%)' }} />
          <div className="relative flex flex-col sm:flex-row sm:items-center gap-5">
            {/* Avatar */}
            <div className="w-20 h-20 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center text-3xl font-bold border-2 border-white/30 flex-shrink-0">
              {user?.name?.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="text-2xl font-bold">{user?.name}</h1>
              <p className="text-primary-100 text-sm mt-0.5">{user?.email}</p>
              {form.headline && <p className="text-white/90 mt-1 text-sm font-medium">{form.headline}</p>}
              {form.location && (
                <p className="text-primary-200 text-xs mt-1 flex items-center gap-1">
                  <span>📍</span> {form.location}
                </p>
              )}
            </div>
            <div className="flex flex-col items-end gap-3">
              {/* Completion ring */}
              <div className="flex items-center gap-2 bg-white/10 rounded-xl px-4 py-2">
                <div className="relative w-10 h-10">
                  <svg className="w-10 h-10 -rotate-90" viewBox="0 0 36 36">
                    <circle cx="18" cy="18" r="15" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="3" />
                    <circle cx="18" cy="18" r="15" fill="none" stroke="white" strokeWidth="3"
                      strokeDasharray={`${(completion / 100) * 94.2} 94.2`} strokeLinecap="round" />
                  </svg>
                  <span className="absolute inset-0 flex items-center justify-center text-xs font-bold">{completion}%</span>
                </div>
                <div>
                  <p className="text-xs text-primary-200">Profile</p>
                  <p className="text-xs font-semibold">Completion</p>
                </div>
              </div>
              <button
                onClick={() => editing ? handleSave() : setEditing(true)}
                disabled={saving}
                className="px-5 py-2 rounded-xl bg-white text-primary-600 font-semibold text-sm hover:bg-primary-50 transition-colors disabled:opacity-60 shadow-sm"
              >
                {saving ? 'Saving...' : editing ? '💾 Save Profile' : '✏️ Edit Profile'}
              </button>
              {editing && (
                <button onClick={() => { setEditing(false); setForm(profileToForm(profile)); }}
                  className="text-xs text-white/70 hover:text-white transition-colors">
                  Cancel
                </button>
              )}
            </div>
          </div>

          {/* Completion bar */}
          <div className="relative mt-5">
            <div className="flex justify-between text-xs text-primary-200 mb-1">
              <span>Profile strength</span>
              <span>{completion}% complete</span>
            </div>
            <div className="h-1.5 bg-white/20 rounded-full overflow-hidden">
              <div className="h-full bg-white rounded-full transition-all duration-500" style={{ width: `${completion}%` }} />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left column */}
          <div className="space-y-5">
            {/* About */}
            <Section title="About" icon="👤">
              <Field label="Headline" editing={editing}>
                {editing
                  ? <input className="input-field text-sm" placeholder="e.g. Senior Frontend Engineer" value={form.headline} onChange={(e) => setField('headline', e.target.value)} />
                  : <p className="text-sm text-gray-700">{form.headline || <Empty />}</p>}
              </Field>
              <Field label="Location" editing={editing}>
                {editing
                  ? <input className="input-field text-sm" placeholder="e.g. New York, USA" value={form.location} onChange={(e) => setField('location', e.target.value)} />
                  : <p className="text-sm text-gray-700">{form.location || <Empty />}</p>}
              </Field>
              <Field label="Years of Experience" editing={editing}>
                {editing
                  ? <input type="number" min="0" className="input-field text-sm" placeholder="e.g. 5" value={form.yearsOfExperience} onChange={(e) => setField('yearsOfExperience', e.target.value)} />
                  : <p className="text-sm text-gray-700">{form.yearsOfExperience !== '' ? `${form.yearsOfExperience} year(s)` : <Empty />}</p>}
              </Field>
              <Field label="Bio" editing={editing}>
                {editing
                  ? <textarea className="input-field text-sm resize-none" rows={3} placeholder="Brief professional summary..." value={form.bio} onChange={(e) => setField('bio', e.target.value)} />
                  : <p className="text-sm text-gray-700 leading-relaxed">{form.bio || <Empty />}</p>}
              </Field>
            </Section>

            {/* Skills */}
            <Section title="Skills" icon="🛠">
              {editing ? (
                <div>
                  <input className="input-field text-sm" placeholder="React, Node.js, Python, SQL..." value={form.skills} onChange={(e) => setField('skills', e.target.value)} />
                  <p className="text-xs text-gray-400 mt-1">Comma-separated</p>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {form.skills
                    ? form.skills.split(',').map((s) => s.trim()).filter(Boolean).map((s) => (
                        <span key={s} className="px-2.5 py-1 bg-primary-50 text-primary-700 rounded-lg text-xs font-medium border border-primary-100">{s}</span>
                      ))
                    : <Empty />}
                </div>
              )}
            </Section>

            {/* Social Links */}
            <Section title="Social Links" icon="🔗">
              {['linkedin', 'github', 'portfolio'].map((key) => (
                <Field key={key} label={key.charAt(0).toUpperCase() + key.slice(1)} editing={editing}>
                  {editing
                    ? <input className="input-field text-sm" placeholder={`https://${key}.com/...`} value={form.socialLinks[key]} onChange={(e) => setField('socialLinks', { ...form.socialLinks, [key]: e.target.value })} />
                    : form.socialLinks[key]
                      ? <a href={form.socialLinks[key]} target="_blank" rel="noreferrer" className="text-sm text-primary-500 hover:underline truncate block">{form.socialLinks[key]}</a>
                      : <Empty />}
                </Field>
              ))}
            </Section>
          </div>

          {/* Right column */}
          <div className="lg:col-span-2 space-y-5">
            {/* Education */}
            <Section title="Education" icon="🎓"
              action={editing && <AddBtn onClick={() => addRow('education', { degree: '', institution: '', year: '' })} />}>
              {form.education.map((edu, i) => (
                <div key={i} className={`${editing ? 'bg-gray-50 rounded-xl p-4 border border-gray-100' : 'border-b border-gray-50 pb-3 last:border-0 last:pb-0'}`}>
                  {editing ? (
                    <div className="space-y-2">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Entry {i + 1}</span>
                        {form.education.length > 1 && <RemoveBtn onClick={() => removeRow('education', i)} />}
                      </div>
                      <input className="input-field text-sm" placeholder="Degree / Field of Study" value={edu.degree} onChange={(e) => setNested('education', i, 'degree', e.target.value)} />
                      <input className="input-field text-sm" placeholder="Institution" value={edu.institution} onChange={(e) => setNested('education', i, 'institution', e.target.value)} />
                      <input className="input-field text-sm" placeholder="Year (e.g. 2020)" value={edu.year} onChange={(e) => setNested('education', i, 'year', e.target.value)} />
                    </div>
                  ) : edu.degree || edu.institution ? (
                    <div>
                      <p className="text-sm font-semibold text-gray-800">{edu.degree || '—'}</p>
                      <p className="text-sm text-gray-500">{edu.institution}</p>
                      {edu.year && <p className="text-xs text-gray-400 mt-0.5">{edu.year}</p>}
                    </div>
                  ) : null}
                </div>
              ))}
              {!editing && !form.education.some((e) => e.degree || e.institution) && <Empty />}
            </Section>

            {/* Projects */}
            <Section title="Projects" icon="💼"
              action={editing && <AddBtn onClick={() => addRow('projects', { name: '', description: '', url: '' })} />}>
              {form.projects.map((proj, i) => (
                <div key={i} className={`${editing ? 'bg-gray-50 rounded-xl p-4 border border-gray-100' : 'border-b border-gray-50 pb-4 last:border-0 last:pb-0'}`}>
                  {editing ? (
                    <div className="space-y-2">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Project {i + 1}</span>
                        {form.projects.length > 1 && <RemoveBtn onClick={() => removeRow('projects', i)} />}
                      </div>
                      <input className="input-field text-sm" placeholder="Project Name" value={proj.name} onChange={(e) => setNested('projects', i, 'name', e.target.value)} />
                      <textarea className="input-field text-sm resize-none" rows={2} placeholder="Brief description..." value={proj.description} onChange={(e) => setNested('projects', i, 'description', e.target.value)} />
                      <input className="input-field text-sm" placeholder="URL (optional)" value={proj.url} onChange={(e) => setNested('projects', i, 'url', e.target.value)} />
                    </div>
                  ) : proj.name ? (
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-semibold text-gray-800">{proj.name}</p>
                        {proj.url && <a href={proj.url} target="_blank" rel="noreferrer" className="text-xs text-primary-500 hover:underline flex-shrink-0">↗ Link</a>}
                      </div>
                      {proj.description && <p className="text-sm text-gray-500 mt-1 leading-relaxed">{proj.description}</p>}
                    </div>
                  ) : null}
                </div>
              ))}
              {!editing && !form.projects.some((p) => p.name) && <Empty />}
            </Section>

            {/* Certifications */}
            <Section title="Certifications" icon="🏆"
              action={editing && <AddBtn onClick={() => addRow('certifications', { name: '', issuer: '', year: '' })} />}>
              {form.certifications.map((cert, i) => (
                <div key={i} className={`${editing ? 'bg-gray-50 rounded-xl p-4 border border-gray-100' : 'flex items-start gap-3 border-b border-gray-50 pb-3 last:border-0 last:pb-0'}`}>
                  {editing ? (
                    <div className="space-y-2">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Cert {i + 1}</span>
                        {form.certifications.length > 1 && <RemoveBtn onClick={() => removeRow('certifications', i)} />}
                      </div>
                      <input className="input-field text-sm" placeholder="Certification Name" value={cert.name} onChange={(e) => setNested('certifications', i, 'name', e.target.value)} />
                      <input className="input-field text-sm" placeholder="Issuing Organization" value={cert.issuer} onChange={(e) => setNested('certifications', i, 'issuer', e.target.value)} />
                      <input className="input-field text-sm" placeholder="Year" value={cert.year} onChange={(e) => setNested('certifications', i, 'year', e.target.value)} />
                    </div>
                  ) : cert.name ? (
                    <>
                      <div className="w-8 h-8 rounded-lg bg-yellow-50 border border-yellow-100 flex items-center justify-center flex-shrink-0 text-sm">🏅</div>
                      <div>
                        <p className="text-sm font-semibold text-gray-800">{cert.name}</p>
                        <p className="text-xs text-gray-500">{cert.issuer}{cert.year ? ` · ${cert.year}` : ''}</p>
                      </div>
                    </>
                  ) : null}
                </div>
              ))}
              {!editing && !form.certifications.some((c) => c.name) && <Empty />}
            </Section>
          </div>
        </div>

        {/* Sticky save bar when editing */}
        {editing && (
          <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 shadow-lg px-4 py-3 flex items-center justify-between z-40">
            <p className="text-sm text-gray-500">Unsaved changes</p>
            <div className="flex gap-3">
              <button onClick={() => { setEditing(false); setForm(profileToForm(profile)); }}
                className="px-4 py-2 rounded-xl border border-gray-200 text-sm text-gray-600 hover:bg-gray-50 transition-colors">
                Discard
              </button>
              <button onClick={handleSave} disabled={saving}
                className="px-5 py-2 rounded-xl bg-primary-500 text-white text-sm font-semibold hover:bg-primary-600 transition-colors disabled:opacity-60">
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        )}
        {editing && <div className="h-16" />}
      </div>
    </div>
  );
}

// ── Small reusable sub-components ──────────────────────────────────────────

function Section({ title, icon, children, action }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-50">
        <div className="flex items-center gap-2">
          <span className="text-base">{icon}</span>
          <h3 className="text-sm font-semibold text-gray-800">{title}</h3>
        </div>
        {action}
      </div>
      <div className="px-5 py-4 space-y-3">{children}</div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">{label}</p>
      {children}
    </div>
  );
}

function Empty() {
  return <span className="text-sm text-gray-300 italic">Not set</span>;
}

function AddBtn({ onClick }) {
  return (
    <button onClick={onClick} className="text-xs text-primary-500 hover:text-primary-600 font-medium flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-primary-50 transition-colors">
      + Add
    </button>
  );
}

function RemoveBtn({ onClick }) {
  return (
    <button onClick={onClick} className="text-xs text-red-400 hover:text-red-600 font-medium px-2 py-1 rounded-lg hover:bg-red-50 transition-colors">
      Remove
    </button>
  );
}
