export function sessionBadge(user, securityState) {
  if (!user) return { label: 'Signed out', tone: 'neutral' };
  const states = {
    NORMAL: { label: 'Behavior normal', tone: 'success' },
    WARNING: { label: 'Security warning', tone: 'warning' },
    SUSPICIOUS: { label: 'Verification required', tone: 'warning' },
    LOCKED: { label: 'Session locked', tone: 'danger' },
  };
  return states[securityState] ?? { label: 'Signed in', tone: 'authenticated' };
}
