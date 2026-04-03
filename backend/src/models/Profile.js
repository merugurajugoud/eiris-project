import mongoose from 'mongoose';

const profileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    headline: { type: String, trim: true, default: '' },
    location: { type: String, trim: true, default: '' },
    bio: { type: String, trim: true, default: '' },
    yearsOfExperience: { type: Number, min: 0, default: 0 },
    skills: { type: [String], default: [] },
    education: [
      {
        degree: { type: String, trim: true },
        institution: { type: String, trim: true },
        year: { type: String, trim: true },
      },
    ],
    projects: [
      {
        name: { type: String, trim: true },
        description: { type: String, trim: true },
        url: { type: String, trim: true },
      },
    ],
    certifications: [
      {
        name: { type: String, trim: true },
        issuer: { type: String, trim: true },
        year: { type: String, trim: true },
      },
    ],
    socialLinks: {
      linkedin: { type: String, trim: true, default: '' },
      github: { type: String, trim: true, default: '' },
      portfolio: { type: String, trim: true, default: '' },
    },
  },
  { timestamps: true }
);

export default mongoose.model('Profile', profileSchema);
