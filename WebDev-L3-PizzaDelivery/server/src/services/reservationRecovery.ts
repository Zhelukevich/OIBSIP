export function reservationRetry(attempts: number, now: number) {
  // Continue reconciliation to avoid abandoning paid reservations, but bound its frequency.
  const delay = Math.min(60 * 60_000, 60_000 * 2 ** Math.min(Math.max(attempts - 1, 0), 6));
  return { nextAttemptAt: new Date(now + delay), requiresAction: attempts >= 5 };
}
