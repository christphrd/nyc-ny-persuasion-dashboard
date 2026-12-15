import { useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import crosstabs from '../data/crosstabs.json'

type Cell = (typeof crosstabs.cells)[number]

function dimKey(cell: Cell): string {
  return Object.entries(cell.dimensions)
    .map(([k, v]) => `${k}:${v}`)
    .join(' · ')
}

const PRESETS = [
  {
    id: 'women-moderate-nyc',
    label: 'Women × Moderate × NYC',
    match: (c: Cell) => c.id === 'nbc-women-moderate-mayor' || c.id === 'siena-aoc-women-moderate-nyc',
  },
  {
    id: 'chinese-safety',
    label: 'Chinese × Public safety',
    match: (c: Cell) => c.id === 'aaldef-chinese-public-safety',
  },
  {
    id: 'moderates',
    label: 'Moderates (NYC mayor)',
    match: (c: Cell) => c.id === 'nbc-moderate-mayor',
  },
  {
    id: 'indep-women',
    label: 'Independent women',
    match: (c: Cell) => c.id === 'nbc-independent-women-mayor',
  },
  {
    id: 'asian-issues',
    label: 'Asian issue priorities',
    match: (c: Cell) => c.id === 'aaldef-issues-overall',
  },
  {
    id: 'aoc-party',
    label: 'AOC × party',
    match: (c: Cell) => c.id === 'siena-aoc-by-party',
  },
  {
    id: 'aoc-region',
    label: 'AOC × region',
    match: (c: Cell) => c.id === 'siena-aoc-by-region',
  },
  {
    id: 'all',
    label: 'All published + gaps',
    match: () => true,
  },
] as const

export function CrosstabExplorer({
  raceFilter,
}: {
  raceFilter?: 'mayor' | 'senate' | 'all'
}) {
  const [preset, setPreset] = useState<(typeof PRESETS)[number]['id']>('women-moderate-nyc')
  const [status, setStatus] = useState<'all' | 'published' | 'not_published'>('all')

  const filtered = useMemo(() => {
    const presetFn = PRESETS.find((p) => p.id === preset)?.match ?? (() => true)
    return crosstabs.cells.filter((c) => {
      if (!presetFn(c) && preset !== 'all') return false
      if (status !== 'all' && c.cell_status !== status) return false
      if (raceFilter === 'mayor') {
        return (
          c.source.toLowerCase().includes('aaldef') ||
          c.source.toLowerCase().includes('nbc') ||
          c.id.includes('mayor')
        )
      }
      if (raceFilter === 'senate') {
        return c.id.includes('siena') || c.id.includes('aoc') || c.id.includes('mamdani-statewide')
      }
      return true
    })
  }, [preset, status, raceFilter])

  const chartCell = filtered.find((c) => c.cell_status === 'published' && c.values.length > 0)
  const chartData =
    chartCell?.values.map((v) => ({
      name: v.choice.length > 28 ? `${v.choice.slice(0, 26)}…` : v.choice,
      pct: v.pct,
    })) ?? []

  return (
    <div className="panel">
      <h2>Crosstab explorer</h2>
      <p className="caption">
        Any valuable published cut—not ethnicity only. Includes gender × ideology × NYC,
        ethnicity × issues, party, region, prior vote. Unpublished intersections stay labeled.
        Source: curated open polls in <span className="mono">data/polls/crosstabs.json</span>.
      </p>

      <div className="filters">
        <label>
          Preset
          <select value={preset} onChange={(e) => setPreset(e.target.value as typeof preset)}>
            {PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Cell status
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as typeof status)}
          >
            <option value="all">All</option>
            <option value="published">Published only</option>
            <option value="not_published">Gaps only</option>
          </select>
        </label>
      </div>

      {chartData.length > 0 && chartCell && (
        <div className="chart-wrap">
          <ResponsiveContainer>
            <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 48 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#d5d0c4" />
              <XAxis dataKey="name" angle={-25} textAnchor="end" interval={0} height={70} tick={{ fontSize: 11 }} />
              <YAxis unit="%" tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="pct" name={`${chartCell.id} (%)`} fill="#0072B2" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      <div style={{ overflowX: 'auto', marginTop: 12 }}>
        <table className="data">
          <thead>
            <tr>
              <th>Status</th>
              <th>Dimensions</th>
              <th>Values / note</th>
              <th>Universe</th>
              <th>Source</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((c) => (
              <tr key={c.id}>
                <td>
                  <span className={`badge ${c.cell_status === 'published' ? 'ok' : 'missing'}`}>
                    {c.cell_status === 'published' ? 'Published' : 'Not published'}
                  </span>
                </td>
                <td>{dimKey(c)}</td>
                <td>
                  {c.cell_status === 'published' && c.values.length > 0 ? (
                    <span className="mono">
                      {c.values.map((v) => `${v.choice} ${v.pct}%`).join(' · ')}
                    </span>
                  ) : (
                    <>
                      <div>{'qualitative' in c ? c.qualitative : '—'}</div>
                      {'nearest_published' in c && c.nearest_published && (
                        <div className="caption" style={{ margin: '6px 0 0' }}>
                          Nearest: {c.nearest_published.join(', ')}
                        </div>
                      )}
                    </>
                  )}
                </td>
                <td>{c.universe}</td>
                <td>
                  <a href={c.source_url} target="_blank" rel="noreferrer">
                    {c.source}
                  </a>
                  <div className="caption" style={{ margin: '4px 0 0' }}>
                    as of {c.as_of}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
