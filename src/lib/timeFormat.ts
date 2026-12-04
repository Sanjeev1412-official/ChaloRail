/**
 * Formats 24-hour railway clock strings (e.g. "05:54", "16:55", "00:25:00")
 * into standard 12-hour time (e.g. "5:54 AM", "4:55 PM", "12:25 AM").
 * Non-empty placeholders ("--", "--:--", "Origin", "Terminus") and
 * already formatted 12-hour strings are normalized or preserved safely.
 */
export function formatStandardTime(
  raw?: string | null,
  fallback = "—",
): string {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (!trimmed) return fallback;

  const match = trimmed.match(
    /^(\d{1,2}):(\d{2})(?::\d{2})?(?:\s*(AM|PM))?$/i,
  );
  if (!match) {
    return trimmed;
  }

  let hour = Number.parseInt(match[1], 10);
  const minute = match[2];
  const minuteNum = Number.parseInt(minute, 10);
  const explicitPeriod = match[3]?.toUpperCase();

  if (
    Number.isNaN(hour) ||
    Number.isNaN(minuteNum) ||
    minuteNum < 0 ||
    minuteNum > 59
  ) {
    return trimmed;
  }

  if (explicitPeriod) {
    if (hour < 1 || hour > 12) {
      return trimmed;
    }
    return `${hour}:${minute} ${explicitPeriod}`;
  }

  if (hour < 0 || hour > 23) {
    return trimmed;
  }

  const period = hour >= 12 ? "PM" : "AM";
  hour = hour % 12;
  if (hour === 0) hour = 12;

  return `${hour}:${minute} ${period}`;
}
