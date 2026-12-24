import User from '../models/User.js';
import { signToken } from '../utils/jwt.js';

function authResponse(user) {
  return { success: true, token: signToken(user._id), user: user.toSafeObject() };
}

export async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;
    const normalizedEmail = email.toLowerCase().trim();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) return res.status(409).json({ success: false, message: 'Email is already registered' });
    const user = await User.create({ name: name.trim(), email: normalizedEmail, password, role: 'user' });
    res.status(201).json(authResponse(user));
  } catch (error) {
    next(error);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }
    res.json(authResponse(user));
  } catch (error) {
    next(error);
  }
}

export function me(req, res) {
  res.json({ success: true, user: req.user.toSafeObject() });
}

export function logout(req, res) {
  res.json({ success: true, message: 'Logged out successfully' });
}
