export function money(n: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(n)
}

export function pct(n: number): string {
  return `${n}%`
}

export function num(n: number): string {
  return new Intl.NumberFormat('en-US').format(n)
}
