import { chart } from '../theme'

type BarShapeProps = {
  x?: number
  y?: number
  width?: number
  height?: number
  fill?: string
  patternId?: string
}

/** Solid fill + optional hatch overlay (patterns alone often blank in Recharts). */
export function PatternBar(props: BarShapeProps) {
  const { x = 0, y = 0, width = 0, height = 0, fill = '#333', patternId } = props
  if (width <= 0 || height <= 0) return null
  return (
    <g>
      <rect x={x} y={y} width={width} height={height} fill={fill} stroke="none" />
      {patternId ? (
        <rect
          x={x}
          y={y}
          width={width}
          height={height}
          fill={`url(#${patternId})`}
          stroke="none"
        />
      ) : null}
    </g>
  )
}

/** Hatch/dot overlays (transparent bg) so series aren’t color-only. */
export function ChartPatterns() {
  return (
    <defs>
      <pattern
        id="pat-favorable"
        patternUnits="userSpaceOnUse"
        width="8"
        height="8"
      >
        {/* solid series — overlay unused for favorable; kept for id stability */}
        <rect width="8" height="8" fill={chart.favorable} fillOpacity="0" />
      </pattern>
      <pattern
        id="pat-unfavorable"
        patternUnits="userSpaceOnUse"
        width="6"
        height="6"
        patternTransform="rotate(45)"
      >
        <line
          x1="0"
          y1="0"
          x2="0"
          y2="6"
          stroke="#ffffff"
          strokeWidth="1.75"
          strokeOpacity="0.55"
        />
      </pattern>
      <pattern id="pat-dk" patternUnits="userSpaceOnUse" width="6" height="6">
        <circle cx="2" cy="2" r="1.1" fill="#ffffff" fillOpacity="0.5" />
      </pattern>
      <pattern id="pat-moderates" patternUnits="userSpaceOnUse" width="8" height="8">
        <rect width="8" height="8" fill={chart.moderates} fillOpacity="0" />
      </pattern>
      <pattern
        id="pat-women"
        patternUnits="userSpaceOnUse"
        width="7"
        height="7"
        patternTransform="rotate(-45)"
      >
        <line
          x1="0"
          y1="0"
          x2="0"
          y2="7"
          stroke="#ffffff"
          strokeWidth="1.5"
          strokeOpacity="0.5"
        />
      </pattern>
      <pattern id="pat-nyc" patternUnits="userSpaceOnUse" width="8" height="8">
        <path
          d="M0 8 L8 0"
          stroke="#ffffff"
          strokeWidth="1.5"
          strokeOpacity="0.55"
        />
      </pattern>
    </defs>
  )
}
