const pacific = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Los_Angeles',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})
function wallClock(timestamp: number) {
  const parts = Object.fromEntries(
    pacific.formatToParts(timestamp).map((part) => [part.type, part.value]),
  )
  return [parts.year, parts.month, parts.day].join('-') + ' ' + parts.hour + ':' + parts.minute
}
export const localDate = (days = 0) => wallClock(Date.now() + days * 86400000).slice(0, 10)
export function instant(day: string, time: string) {
  if (!/^\d{4}-\d\d-\d\d$/.test(day) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return NaN
  // Round-trip both Pacific offsets. Reject missing and ambiguous local minutes.
  const matches = ['-07:00', '-08:00']
    .map((offset) => Date.parse(day + 'T' + time + offset))
    .filter((n) => Number.isFinite(n) && wallClock(n) === day + ' ' + time)
  return matches.length === 1 ? matches[0] : NaN
}
