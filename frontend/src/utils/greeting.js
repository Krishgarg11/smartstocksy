export function getFirstName(user) {
  const full = String(user?.name || '').trim();
  if (!full) return '';
  return full.split(/\s+/)[0];
}

export function getTimeGreeting(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function formatTimeGreeting(user, date = new Date()) {
  const greeting = getTimeGreeting(date);
  const first = getFirstName(user);
  return first ? `${greeting}, ${first}!` : `${greeting}!`;
}

export function formatAdminGreeting(user) {
  const first = getFirstName(user);
  return first ? `Welcome to Admin Panel, ${first}!` : 'Welcome to Admin Panel!';
}

export function formatWelcomeBack(user) {
  const first = getFirstName(user);
  return first ? `Welcome back, ${first}!` : 'Welcome back!';
}
