/**
 * Format duration in seconds into a readable label (e.g. "12m 30s" or "1h 05m").
 */
export function formatDuration(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;

  if (hours > 0) {
    return `${hours}h ${String(minutes).padStart(2, '0')}m`;
  }
  if (minutes > 0) {
    return `${minutes}m ${String(seconds).padStart(2, '0')}s`;
  }
  return `${seconds}s`;
}

/**
 * Clamp and format a completion ratio (0..1 or 0..100) as a percentage string.
 */
export function formatProgress(value: number, isRatio = false): string {
  const percent = isRatio ? value * 100 : value;
  const clamped = Math.min(100, Math.max(0, Math.round(percent)));
  return `${clamped}%`;
}

/**
 * Join conditional class names for NativeWind without extra dependencies.
 */
export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ');
}
