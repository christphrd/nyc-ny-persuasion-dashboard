/**
 * UI + chart colors checked against WCAG 2.2 on cream/white:
 * - Text AA: ≥4.5:1 (1.4.3)
 * - Chart fills AA: ≥3:1 vs background (1.4.11)
 * Chart hues from Okabe–Ito; skip orange/sky/yellow (fail 3:1 on white).
 * @see https://www.w3.org/TR/WCAG22/
 * @see https://jfly.uni-koeln.de/color/
 */
export const colors = {
  ink: '#141c27',
  muted: '#3d4654',
  accent: '#0a5244',
  accentSoft: '#cfe6df',
  warn: '#8a4a00',
  danger: '#9b1c1c',
  // Okabe–Ito members that pass ≥3:1 on white
  seriesA: '#0072B2', // blue ~5.2:1
  seriesB: '#D55E00', // vermillion ~3.9:1
  seriesC: '#009E73', // bluish green ~3.4:1
  seriesD: '#CC79A7', // reddish purple ~3.1:1 (replaces failing orange #E69F00)
  seriesNeutral: '#4B5563', // gray ~7.6:1
  flipMamdani: '#0072B2',
  flipNon: '#D55E00',
} as const

export const chart = {
  favorable: colors.seriesA,
  unfavorable: colors.seriesB,
  dk: colors.seriesNeutral,
  moderates: colors.seriesA,
  women: colors.seriesC,
  nyc: colors.seriesD,
} as const
