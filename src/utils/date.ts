export function parseLocalDate(date: string, time: string) {
  if (!/^\d{2}\/\d{2}\/\d{4}$/.test(date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return null;
  const [day, month, year] = date.split('/').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  const d = new Date(Date.UTC(year, month - 1, day, hour, minute));
  return d.getUTCDate() === day && d.getUTCMonth() === month - 1 && d.getUTCFullYear() === year
    ? d.getTime() - 7 * 3600000 : null;
}
