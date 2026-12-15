import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

type Props = {
  onSelectAd?: (ad: string | null) => void
}

function colorFor(pct: number | null): string {
  if (pct == null) return '#b8b0a0'
  // Single-hue blues: darker = higher non-Mamdani share (CVD-friendlier sequential)
  if (pct >= 60) return '#08306b'
  if (pct >= 50) return '#2171b5'
  if (pct >= 45) return '#6baed6'
  if (pct >= 40) return '#9ecae1'
  return '#deebf7'
}

export function NonMamdaniMap({ onSelectAd }: Props) {
  const ref = useRef<HTMLDivElement | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [hover, setHover] = useState<string>('')

  useEffect(() => {
    if (!ref.current) return
    const map = L.map(ref.current, {
      zoomControl: true,
      scrollWheelZoom: false,
      attributionControl: true,
    }).setView([40.72, -73.95], 10)

    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap &copy; CARTO',
      maxZoom: 16,
    }).addTo(map)

    fetch(`${import.meta.env.BASE_URL}ad_non_mamdani.geojson`)
      .then((r) => r.json())
      .then((geo) => {
        L.geoJSON(geo, {
          style: (feat) => {
            const p = feat?.properties as {
              non_mamdani_pct: number | null
              priority?: boolean
            }
            return {
              color: p?.priority ? '#141c27' : '#ffffff',
              weight: p?.priority ? 2.4 : 0.7,
              dashArray: p?.priority ? '4 3' : undefined,
              fillColor: colorFor(p?.non_mamdani_pct ?? null),
              fillOpacity: 0.88,
            }
          },
          onEachFeature: (feat, lyr) => {
            const p = feat.properties as {
              ad: string
              non_mamdani_pct: number | null
              mamdani_pct: number | null
              cuomo_sliwa_pct: number | null
              label?: string
              priority?: boolean
              total?: number
            }
            const name = p.label
              ? `AD ${p.ad} · ${p.label}`
              : `Assembly District ${p.ad}`
            lyr.on({
              mouseover: () => {
                setHover(
                  `${name}: non-Mamdani ${p.non_mamdani_pct ?? '—'}% (Mamdani ${p.mamdani_pct ?? '—'}%)`,
                )
                ;(lyr as L.Path).setStyle({ weight: 2.5 })
              },
              mouseout: () => {
                setHover('')
                ;(lyr as L.Path).setStyle({
                  weight: p.priority ? 2.4 : 0.7,
                  dashArray: p.priority ? '4 3' : '',
                })
              },
              click: () => {
                setSelected(p.ad)
                onSelectAd?.(p.ad)
              },
            })
            lyr.bindTooltip(
              `${name}<br/>Non-Mamdani ${p.non_mamdani_pct}% · Cuomo+Sliwa ${p.cuomo_sliwa_pct}%`,
              { sticky: true },
            )
          },
        }).addTo(map)
      })
      .catch(() => setHover('Map data failed to load'))

    return () => {
      map.remove()
    }
  }, [onSelectAd])

  return (
    <div>
      <div ref={ref} className="map-frame" />
      <div className="map-legend">
        <span className="swatch" style={{ background: '#08306b' }} /> 60%+ non-Mamdani
        <span className="swatch" style={{ background: '#2171b5' }} /> 50–59%
        <span className="swatch" style={{ background: '#6baed6' }} /> 45–49%
        <span className="swatch" style={{ background: '#9ecae1' }} /> 40–44%
        <span className="swatch" style={{ background: '#deebf7' }} /> &lt;40%
        <span className="swatch outline" /> Chinese-dense AD (dashed outline)
      </div>
      <p className="caption">
        {hover ||
          (selected
            ? `Selected AD ${selected}`
            : 'Click an Assembly District. Darker = higher 2025 non-Mamdani mayor share only—not AOC or Senate preference.')}
      </p>
    </div>
  )
}
