const utcDay = 24 * 60 * 60 * 1000;

// Saturday 08:00 in Asia/Shanghai corresponds to Saturday 00:00 UTC.
export function scheduleStatus(first, latest, now) {
  const utc = new Date(now);
  const previous = Date.UTC(utc.getUTCFullYear(), utc.getUTCMonth(), utc.getUTCDate()) -
    ((utc.getUTCDay() + 1) % 7) * utcDay;
  return { previous, next: previous + 7 * utcDay, delayed: Boolean(first && latest && previous > first && latest < previous) };
}
