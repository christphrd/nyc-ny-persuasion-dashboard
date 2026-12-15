import { useEffect, useMemo, useState } from 'react'

type Props = {
  width?: number
  height?: number
}

type GeoProps = {
  ad: string
  non_mamdani_pct: number | null
  priority?: boolean
  label?: string
}

type Feature = {
  type: 'Feature'
  properties: GeoProps
  geometry: {
    type: 'Polygon' | 'MultiPolygon'
    coordinates: number[][][] | number[][][][]
  }
}

function colorFor(pct: number | null): string {
  if (pct == null) return '#b8b0a0'
  if (pct >= 60) return '#08306b'
  if (pct >= 50) return '#2171b5'
  if (pct >= 45) return '#6baed6'
  if (pct >= 40) return '#9ecae1'
  return '#deebf7'
}

function mercator([lng, lat]: number[]): [number, number] {
  const x = ((lng + 180) / 360) * 256
  const sin = Math.sin((lat * Math.PI) / 180)
  const y =
    (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * 256
  return [x, y]
}

function ringToPath(
  ring: number[][],
  project: (c: number[]) => [number, number],
): string {
  return (
    ring
      .map((c, i) => {
        const [x, y] = project(c)
        return `${i === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`
      })
      .join(' ') + ' Z'
  )
}

function featurePath(
  feat: Feature,
  project: (c: number[]) => [number, number],
): string {
  const g = feat.geometry
  if (g.type === 'Polygon') {
    return (g.coordinates as number[][][])
      .map((ring) => ringToPath(ring, project))
      .join(' ')
  }
  return (g.coordinates as number[][][][])
    .map((poly) => poly.map((ring) => ringToPath(ring, project)).join(' '))
    .join(' ')
}

function collectCoords(feat: Feature): number[][] {
  const out: number[][] = []
  const g = feat.geometry
  if (g.type === 'Polygon') {
    for (const ring of g.coordinates as number[][][]) {
      for (const c of ring) out.push(c)
    }
  } else {
    for (const poly of g.coordinates as number[][][][]) {
      for (const ring of poly) {
        for (const c of ring) out.push(c)
      }
    }
  }
  return out
}

/** Tile-free SVG choropleth for print/PDF. */
export function PrintStaticMap({ width = 680, height = 420 }: Props) {
  const [features, setFeatures] = useState<Feature[] | null>(null)

  useEffect(() => {
    let cancelled = false
    fetch(`${import.meta.env.BASE_URL}ad_non_mamdani.geojson`)
      .then((r) => r.json())
      .then((geo: { features: Feature[] }) => {
        if (!cancelled) setFeatures(geo.features)
      })
      .catch(() => {
        if (!cancelled) setFeatures([])
      })
    return () => {
      cancelled = true
    }
  }, [])

  const projected = useMemo(() => {
    if (!features?.length) return null
    const all = features.flatMap(collectCoords).map(mercator)
    let minX = Infinity
    let minY = Infinity
    let maxX = -Infinity
    let maxY = -Infinity
    for (const [x, y] of all) {
      minX = Math.min(minX, x)
      minY = Math.min(minY, y)
      maxX = Math.max(maxX, x)
      maxY = Math.max(maxY, y)
    }
    const pad = 12
    const spanX = Math.max(maxX - minX, 1e-9)
    const spanY = Math.max(maxY - minY, 1e-9)
    const scale = Math.min((width - pad * 2) / spanX, (height - pad * 2) / spanY)
    const ox = (width - spanX * scale) / 2
    const oy = (height - spanY * scale) / 2
    const project = (c: number[]): [number, number] => {
      const [x, y] = mercator(c)
      return [ox + (x - minX) * scale, oy + (y - minY) * scale]
    }
    return features.map((f) => ({
      key: f.properties.ad,
      d: featurePath(f, project),
      fill: colorFor(f.properties.non_mamdani_pct),
      stroke: f.properties.priority ? '#141c27' : '#ffffff',
      strokeWidth: f.properties.priority ? 1.6 : 0.45,
      strokeDasharray: f.properties.priority ? '4 2' : undefined,
    }))
  }, [features, width, height])

  if (!features) {
    return <p className="caption">Loading static map…</p>
  }
  if (!projected?.length) {
    return <p className="caption">Static map unavailable.</p>
  }

  return (
    <div className="print-static-map">
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Assembly districts shaded by 2025 non-Mamdani mayor vote share"
      >
        {projected.map((p) => (
          <path
            key={p.key}
            d={p.d}
            fill={p.fill}
            stroke={p.stroke}
            strokeWidth={p.strokeWidth}
            strokeDasharray={p.strokeDasharray}
          />
        ))}
      </svg>
      <div className="map-legend print-map-legend">
        <span>Non-Mamdani share</span>
        <span className="swatch" style={{ background: '#deebf7' }} />
        <span>&lt;40%</span>
        <span className="swatch" style={{ background: '#9ecae1' }} />
        <span>40+</span>
        <span className="swatch" style={{ background: '#6baed6' }} />
        <span>45+</span>
        <span className="swatch" style={{ background: '#2171b5' }} />
        <span>50+</span>
        <span className="swatch" style={{ background: '#08306b' }} />
        <span>60+</span>
        <span style={{ marginLeft: 8 }}>Dashed outline = curated Chinese-dense AD</span>
      </div>
    </div>
  )
}
