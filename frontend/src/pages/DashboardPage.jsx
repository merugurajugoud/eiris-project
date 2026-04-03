import React from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';
import { useProfile } from '../context/ProfileContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function DashboardPage() {
  const { user } = useAuth();
  const { profile } = useProfile();

  const skills = profile?.skills?.slice(0, 5) || [];
  const completion = profile ? calcCompletion(profile) : 0;

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      {/* Hero */}
      <div className="bg-gradient-to-r from-primary-600 to-indigo-600 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
          <h2 className="text-2xl font-bold">Welcome back, {user?.name?.split(' ')[0]} 👋</h2>
          <p className="text-primary-100 text-sm mt-1 mb-6">Your hiring intelligence dashboard.</p>
          <Link to="/analyze"
            className="inline-flex items-center gap-2 px-6 py-3 bg-white text-primary-600 font-semibold rounded-xl shadow hover:bg-primary-50 transition-colors text-sm">
            🔍 Analyze a Candidate
          </Link>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">

        {/* Profile summary */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white font-bold text-lg flex-shrink-0 shadow-sm">
            {user?.name?.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="font-semibold text-gray-800">{user?.name}</p>
              {profile?.headline && <span className="text-xs text-gray-400">· {profile.headline}</span>}
            </div>
            {skills.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {skills.map((s) => (
                  <span key={s} className="px-2 py-0.5 bg-primary-50 text-primary-600 rounded-md text-xs font-medium">{s}</span>
                ))}
                {(profile?.skills?.length || 0) > 5 && (
                  <span className="px-2 py-0.5 bg-gray-50 text-gray-400 rounded-md text-xs">+{profile.skills.length - 5} more</span>
                )}
              </div>
            )}
            <div className="mt-3 flex items-center gap-3">
              <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden max-w-[200px]">
                <div className="h-full bg-gradient-to-r from-primary-400 to-primary-600 rounded-full transition-all" style={{ width: `${completion}%` }} />
              </div>
              <span className="text-xs text-gray-400">{completion}% profile complete</span>
            </div>
          </div>
          <Link to="/profile"
            className="flex-shrink-0 px-4 py-2 rounded-xl border border-primary-200 text-primary-600 text-sm font-medium hover:bg-primary-50 transition-colors">
            {completion < 100 ? '✏️ Complete Profile' : '👤 View Profile'}
          </Link>
        </div>

        {/* Quick action cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <QuickCard
            to="/questionnaire"
            icon="📋"
            title="Take Questionnaire"
            desc="Answer structured interview questions and get an explainable decision."
            cta="Start Assessment"
            accent="from-violet-500 to-primary-600"
          />
          <QuickCard
            to="/analyze"
            icon="🔍"
            title="Analyze Candidate"
            desc="Directly input candidate details and run the inference engine."
            cta="Start Analysis"
            accent="from-primary-500 to-indigo-600"
          />
          <QuickCard
            to="/profile"
            icon="👤"
            title="Your Profile"
            desc="Keep your skills and experience up to date."
            cta="Edit Profile"
            accent="from-indigo-500 to-purple-600"
          />
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <div className="text-2xl mb-3">⚙️</div>
            <p className="font-semibold text-gray-800 text-sm mb-1">Inference Engine</p>
            <p className="text-xs text-gray-400 mb-4">Rule-based explainable AI with 4 weighted criteria.</p>
            <div className="space-y-2">
              {[
                { icon: '🛠', label: 'Skills match', weight: '40%' },
                { icon: '⏱', label: 'Experience',   weight: '35%' },
                { icon: '📊', label: 'Interview',    weight: '25%' },
                { icon: '🎓', label: 'Education',    weight: 'gate' },
              ].map((r) => (
                <div key={r.label} className="flex items-center justify-between text-xs">
                  <span className="text-gray-500 flex items-center gap-1.5">{r.icon} {r.label}</span>
                  <span className="font-semibold text-gray-400">{r.weight}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function QuickCard({ to, icon, title, desc, cta, accent }) {
  return (
    <Link to={to} className="group bg-white rounded-2xl border border-gray-100 shadow-sm p-5 hover:shadow-md transition-shadow block">
      <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${accent} flex items-center justify-center text-xl mb-3 shadow-sm`}>
        {icon}
      </div>
      <p className="font-semibold text-gray-800 text-sm mb-1">{title}</p>
      <p className="text-xs text-gray-400 mb-4 leading-relaxed">{desc}</p>
      <span className="text-xs font-semibold text-primary-500 group-hover:text-primary-600 flex items-center gap-1">
        {cta} →
      </span>
    </Link>
  );
}

function calcCompletion(p) {
  const checks = [p.headline, p.location, p.bio, p.yearsOfExperience, p.skills?.length, p.education?.length, p.projects?.length, p.certifications?.length, p.socialLinks?.linkedin || p.socialLinks?.github];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}