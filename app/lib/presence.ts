/** Presence "utilisateur actif" basee sur User.lastSeen. */

/** Au-dela de 5 min sans activite, l'utilisateur n'est plus "en ligne". */
export const ONLINE_WINDOW_MS = 5 * 60 * 1000;

export function isOnline(lastSeen: Date | string | null | undefined): boolean {
  if (!lastSeen) return false;
  return Date.now() - new Date(lastSeen).getTime() < ONLINE_WINDOW_MS;
}

/** Date seuil pour un `where: { lastSeen: { gte: onlineSince() } }`. */
export function onlineSince(): Date {
  return new Date(Date.now() - ONLINE_WINDOW_MS);
}
