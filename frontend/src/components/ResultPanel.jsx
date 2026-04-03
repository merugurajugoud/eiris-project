import React from 'react';

const icons = {
  experience: '⏱',
  skills: '🛠',
  education: '🎓',
  score: '📊',
};

export default function ResultPanel({ result }) {
  const isRejected = result.decision === 'rejected';

  return (
    <div className="card overflow-hidden">
      {/* Decision header */}
      <div className={`px-6 py-5 ${isRejected ? 'bg-red-50 border-b border-red-100' : 'bg-green-50 border-b border-green-100'}`}>
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg ${isRejected ? 'bg-red-100' : 'bg-green-100'}`}>
            {isRejected ? '✗' : '✓'}
          </div>
          <div>
            <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider mb-0.5 ${
              isRejected ? 'bg-red-200 text-red-700' : 'bg-green-200 text-green-700'
            }`}>
              {isRejected ? 'Rejected' : 'Accepted'}
            </span>
            <p className="text-sm text-gray-600">{result.summary}</p>
          </div>
        </div>
      </div>

      {/* Reasons */}
      <div className="p-6">
        {result.reasons.length === 0 ? (
          <div className="text-center py-6">
            <div className="text-4xl mb-3">🎉</div>
            <p className="text-gray-500 text-sm">All criteria passed. Candidate is recommended for the next stage.</p>
          </div>
        ) : (
          <>
            <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-4">
              Rejection Reasons ({result.reasons.length})
            </h4>
            <div className="space-y-3">
              {result.reasons.map((r) => (
                <div key={r.id} className="flex gap-3 p-4 rounded-xl bg-red-50 border border-red-100">
                  <span className="text-xl flex-shrink-0 mt-0.5">{icons[r.id] || '⚠'}</span>
                  <div>
                    <p className="text-sm font-semibold text-red-700 mb-0.5">{r.label}</p>
                    <p className="text-xs text-red-500 leading-relaxed">{r.explanation}</p>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
