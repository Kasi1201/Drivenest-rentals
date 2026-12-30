export function calculateRentalPrice(
  price6h: number,
  price12h: number,
  price24h: number,
  hours: number
): number {
  const safeHours = Math.max(1, Math.ceil(hours))
  if (safeHours <= 6) return Number(price6h)
  if (safeHours <= 12) return Number(price12h)
  if (safeHours <= 24) return Number(price24h)

  const fullDays = Math.floor(safeHours / 24)
  const remainder = safeHours % 24
  let total = fullDays * Number(price24h)
  if (remainder > 0 && remainder <= 6) total += Number(price6h)
  else if (remainder > 6 && remainder <= 12) total += Number(price12h)
  else if (remainder > 12) total += Number(price24h)

  return total
}

export function hoursToLabel(hours: number): string {
  if (hours === 6) return '6 hours'
  if (hours === 12) return '12 hours'
  if (hours === 24) return '1 day (24 hrs)'
  if (hours === 48) return '2 days (48 hrs)'
  if (hours % 24 === 0) return `${hours / 24} days`
  return `${hours} hours`
}
