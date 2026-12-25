export function istNow(minutes = 0, now = Date.now()) {
  return new Date(now + (330 + minutes) * 60000).toISOString().slice(0, 16)
}
export function arrivalValid(value: string, now = Date.now()) {
  const timestamp = Date.parse(value + '+05:30')
  return Number.isFinite(timestamp) && istNow(0, timestamp) === value && value >= istNow(0, now)
}
export function endTime(arrival: string, hours: number) {
  const start = Date.parse(arrival + '+05:30')
  if (!Number.isFinite(start)) return '—'
  return new Date(start + hours * 3600000).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata',
  })
}
