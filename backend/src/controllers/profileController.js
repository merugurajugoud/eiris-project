import Profile from '../models/Profile.js';

// GET /api/profile
export async function getProfile(req, res) {
  try {
    console.log('[PROFILE] GET profile for user:', req.user.id);
    const profile = await Profile.findOne({ user: req.user.id });
    if (!profile) {
      console.log('[PROFILE] No profile found, returning empty');
      return res.json({ profile: null });
    }
    res.json({ profile });
  } catch (err) {
    console.error('[PROFILE] GET error:', err.message);
    res.status(500).json({ message: 'Failed to fetch profile.' });
  }
}

// POST /api/profile  (create)
export async function createProfile(req, res) {
  try {
    console.log('[PROFILE] POST create profile for user:', req.user.id);
    const existing = await Profile.findOne({ user: req.user.id });
    if (existing) {
      return res.status(409).json({ message: 'Profile already exists. Use PUT to update.' });
    }
    const profile = await Profile.create({ user: req.user.id, ...sanitize(req.body) });
    console.log('[PROFILE] Created profile:', profile._id);
    res.status(201).json({ profile });
  } catch (err) {
    console.error('[PROFILE] POST error:', err.message);
    res.status(500).json({ message: 'Failed to create profile.' });
  }
}

// PUT /api/profile  (upsert)
export async function updateProfile(req, res) {
  try {
    console.log('[PROFILE] PUT upsert profile for user:', req.user.id);
    const data = sanitize(req.body);
    const profile = await Profile.findOneAndUpdate(
      { user: req.user.id },
      { $set: data },
      { new: true, upsert: true, runValidators: true }
    );
    console.log('[PROFILE] Upserted profile:', profile._id);
    res.json({ profile });
  } catch (err) {
    console.error('[PROFILE] PUT error:', err.message);
    res.status(500).json({ message: 'Failed to update profile.' });
  }
}

// Sanitize & normalize incoming body
function sanitize(body) {
  const {
    headline, location, bio, yearsOfExperience,
    skills, education, projects, certifications, socialLinks,
  } = body;

  return {
    ...(headline !== undefined && { headline: String(headline).trim() }),
    ...(location !== undefined && { location: String(location).trim() }),
    ...(bio !== undefined && { bio: String(bio).trim() }),
    ...(yearsOfExperience !== undefined && { yearsOfExperience: Math.max(0, Number(yearsOfExperience) || 0) }),
    ...(skills !== undefined && {
      skills: Array.isArray(skills)
        ? skills.map((s) => String(s).trim()).filter(Boolean)
        : String(skills).split(',').map((s) => s.trim()).filter(Boolean),
    }),
    ...(education !== undefined && { education }),
    ...(projects !== undefined && { projects }),
    ...(certifications !== undefined && { certifications }),
    ...(socialLinks !== undefined && { socialLinks }),
  };
}
