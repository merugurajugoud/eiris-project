import mongoose from 'mongoose';

const candidateSchema = new mongoose.Schema(
  {
    submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    // Job details
    jobRole: { type: String, required: true, trim: true },
    requiredSkills: { type: [String], default: [] },
    requiredExperience: { type: Number, min: 0, default: 0 },
    requiresDegree: { type: Boolean, default: false },
    // Candidate profile
    candidateName: { type: String, trim: true, default: 'Unknown' },
    candidateSkills: { type: [String], default: [] },
    candidateExperience: { type: Number, min: 0, default: 0 },
    interviewScore: { type: Number, min: 0, max: 100, default: null },
    hasDegree: { type: Boolean, default: false },
    // Result
    decision: { type: String, enum: ['accepted', 'rejected'], required: true },
    matchScore: { type: Number, min: 0, max: 100 },
    reasons: { type: Array, default: [] },
    source: { type: String, enum: ['analyze', 'questionnaire'], default: 'analyze' },
  },
  { timestamps: true }
);

export default mongoose.model('Candidate', candidateSchema);
