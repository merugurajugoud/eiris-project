import jwt from 'jsonwebtoken';
import User from '../models/User.js';

function signToken(userId) {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

export async function register(req, res) {
  console.log('[AUTH] POST /signup - body:', { ...req.body, password: '***' });
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      console.log('[AUTH] Signup failed: missing fields');
      return res.status(400).json({ message: 'All fields are required.' });
    }

    if (password.length < 6) {
      console.log('[AUTH] Signup failed: password too short');
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      console.log('[AUTH] Signup failed: email already registered -', email);
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const user = await User.create({ name: name.trim(), email: email.toLowerCase().trim(), password });
    const token = signToken(user._id);

    console.log('[AUTH] Signup success - user created:', user.email, '| id:', user._id);
    res.status(201).json({
      token,
      user: { id: user._id, name: user.name, email: user.email },
    });
  } catch (err) {
    console.error('[AUTH] Signup error:', err.message);
    res.status(500).json({ message: 'Registration failed. Please try again.' });
  }
}

export async function login(req, res) {
  console.log('[AUTH] POST /login - email:', req.body.email);
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      console.log('[AUTH] Login failed: missing fields');
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      console.log('[AUTH] Login failed: no user found for email -', email);
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const passwordMatch = await user.comparePassword(password);
    if (!passwordMatch) {
      console.log('[AUTH] Login failed: wrong password for -', email);
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const token = signToken(user._id);
    console.log('[AUTH] Login success -', user.email, '| id:', user._id);

    res.json({
      token,
      user: { id: user._id, name: user.name, email: user.email },
    });
  } catch (err) {
    console.error('[AUTH] Login error:', err.message);
    res.status(500).json({ message: 'Login failed. Please try again.' });
  }
}

export async function getMe(req, res) {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) {
      console.log('[AUTH] getMe: user not found for id -', req.user.id);
      return res.status(404).json({ message: 'User not found.' });
    }
    console.log('[AUTH] getMe success -', user.email);
    res.json({ user });
  } catch (err) {
    console.error('[AUTH] getMe error:', err.message);
    res.status(500).json({ message: 'Failed to fetch user.' });
  }
}
