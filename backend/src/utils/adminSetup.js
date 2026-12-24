import User from '../models/User.js';

/**
 * Idempotently creates or promotes an admin user without duplicating accounts
 * or exposing plaintext credentials.
 */
export async function ensureAdminUser({ name = 'Admin', email, password }) {
  const normalizedEmail = String(email || '').toLowerCase().trim();
  if (!normalizedEmail || !normalizedEmail.includes('@')) {
    throw new Error('A valid admin email is required');
  }

  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    if (existing.role === 'admin') {
      return { status: 'exists', user: existing.toSafeObject() };
    }
    existing.role = 'admin';
    await existing.save();
    return { status: 'promoted', user: existing.toSafeObject() };
  }

  if (!password || String(password).length < 8) {
    throw new Error('Admin password must be at least 8 characters');
  }

  const created = await User.create({
    name: String(name || 'Admin').trim(),
    email: normalizedEmail,
    password: String(password),
    role: 'admin'
  });

  return { status: 'created', user: created.toSafeObject() };
}
