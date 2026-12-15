import { useEffect, useMemo, useState } from 'react'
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
import { ChartPatterns, PatternBar } from './components/ChartPatterns'
import { NonMamdaniMap } from './components/NonMamdaniMap'
import { PrintStaticMap } from './components/PrintStaticMap'
import mayor from './data/mayor_2025_by_ad.json'
import siena from './data/siena_dec2026_aoc.json'
import sources from './data/sources.json'
import { chart } from './theme'
import './App.css'

function App() {
  const [ad, setAd] = useState<string | null>(null)
  const [printIncludeVisuals, setPrintIncludeVisuals] = useState(false)
  const families = siena.aoc.families ?? [
    'Overall',
    'Party',
    'Gender',
    'Ideology',
    'Union HH',
    'Region',
    'Ethnicity',
    'Age',
    'Religion',
    'Income',
  ]
  const [aocFamily, setAocFamily] = useState<string>('All')
  type AocSortKey = 'fav' | 'unfav' | 'dk' | 'net'
  const [aocSort, setAocSort] = useState<{ key: AocSortKey; dir: 'asc' | 'desc' } | null>(
    null,
  )

  const aocCuts = useMemo(() => {
    if (aocFamily === 'All') return siena.aoc.cuts
    return siena.aoc.cuts.filter((c) => c.family === aocFamily)
  }, [aocFamily])

  const aocSortedCuts = useMemo(() => {
    if (!aocSort) return aocCuts
    const rows = [...aocCuts]
    rows.sort((a, b) => {
      const av = a[aocSort.key]
      const bv = b[aocSort.key]
      return aocSort.dir === 'asc' ? av - bv : bv - av
    })
    return rows
  }, [aocCuts, aocSort])

  const aocChart = useMemo(
    () =>
      aocSortedCuts.map((c) => ({
        name: c.label,
        Favorable: c.fav,
        Unfavorable: c.unfav,
        DK: c.dk,
      })),
    [aocSortedCuts],
  )

  function toggleAocSort(key: AocSortKey) {
    setAocSort((prev) => {
      if (!prev || prev.key !== key) return { key, dir: 'desc' }
      if (prev.dir === 'desc') return { key, dir: 'asc' }
      return null
    })
  }

  function sortMark(key: AocSortKey) {
    if (!aocSort || aocSort.key !== key) return ' ↕'
    return aocSort.dir === 'asc' ? ' ↑' : ' ↓'
  }

  type MapSortKey =
    | 'persuasion_rank'
    | 'non_mamdani_pct'
    | 'cuomo_pct'
    | 'sliwa_pct'
    | 'mamdani_pct'
  const [mapSort, setMapSort] = useState<{ key: MapSortKey; dir: 'asc' | 'desc' } | null>(
    null,
  )

  const priorityAds = useMemo(() => {
    const rows = [...mayor.priority_chinese_asian_ads]
    if (!mapSort) {
      rows.sort((a, b) => a.persuasion_rank - b.persuasion_rank)
      return rows
    }
    rows.sort((a, b) => {
      const av = a[mapSort.key]
      const bv = b[mapSort.key]
      return mapSort.dir === 'asc' ? av - bv : bv - av
    })
    return rows
  }, [mapSort])

  function toggleMapSort(key: MapSortKey) {
    setMapSort((prev) => {
      if (!prev || prev.key !== key) return { key, dir: 'desc' }
      if (prev.dir === 'desc') return { key, dir: 'asc' }
      return null
    })
  }

  function mapSortMark(key: MapSortKey) {
    if (!mapSort || mapSort.key !== key) return ' ↕'
    return mapSort.dir === 'asc' ? ' ↑' : ' ↓'
  }

  useEffect(() => {
    const clear = () => {
      document.body.classList.remove('is-printing')
      document.body.classList.remove('print-with-visuals')
    }
    window.addEventListener('afterprint', clear)
    return () => window.removeEventListener('afterprint', clear)
  }, [])

  function handlePrint() {
    setAocFamily('All')
    setAocSort(null)
    setMapSort(null)
    document.body.classList.add('is-printing')
    if (printIncludeVisuals) {
      document.body.classList.add('print-with-visuals')
    } else {
      document.body.classList.remove('print-with-visuals')
    }
    // Extra delay when baking static charts/map into the print layout.
    window.setTimeout(() => window.print(), printIncludeVisuals ? 400 : 150)
  }

  const selected = mayor.by_ad.find((a) => a.ad === ad?.padStart(2, '0') || a.ad === ad)

  const flipMath = useMemo(() => {
    const mamdani = mayor.citywide.mamdani
    const non = mayor.citywide.total - mamdani
    const margin = mamdani - non
    // Each Mamdani→opponent switch moves the margin by 2.
    const switchesToFlip = margin > 0 ? Math.ceil((margin + 1) / 2) : 0
    const switchShareOfMamdani =
      mamdani > 0 ? (100 * switchesToFlip) / mamdani : 0
    return {
      mamdani,
      non,
      margin,
      switchesToFlip,
      switchShareOfMamdani,
      mamdaniPct: mayor.citywide.mamdani_pct,
      nonPct: mayor.citywide.non_mamdani_pct,
    }
  }, [])

  const issueChart = siena.issues.for_messaging.map((i) => ({
    name: i.issue.replace(' (utility, food, insurance)', ''),
    Moderates: i.top_mod,
    Women: i.top_female,
    NYC: i.top_nyc,
  }))

  return (
    <div className="app-shell">
      <header className="hero">
        <div className="hero-top">
          <p className="eyebrow">2028 NY Senate · Exploratory path briefing</p>
          <div className="print-controls no-print">
            <label className="print-toggle">
              <input
                type="checkbox"
                checked={printIncludeVisuals}
                onChange={(e) => setPrintIncludeVisuals(e.target.checked)}
              />
              Include static charts &amp; map in PDF
            </label>
            <button type="button" className="print-btn" onClick={handlePrint}>
              Print / Save PDF
            </button>
          </div>
        </div>
        <h1>What public data show—and what they don’t—about AOC</h1>
        <p className="lede">
          For a possible Republican candidate weighing whether to form an{' '}
          <strong>exploratory committee</strong> and then commission{' '}
          <strong>viability polling</strong>. Below: published Siena fav/unfav/DK cuts, 2025
          NYC mayor results by Assembly District, and Asian exit-poll toplines. Hypotheses
          and poll asks are labeled separately from the numbers.
        </p>
      </header>

      <section className="panel verdict">
        <h2>Read the data this way</h2>
        <ol>
          <li>
            <strong>What Siena published (Dec 2026):</strong> AOC is 41% fav / 40% unfav /
            19% DK statewide. Women 39/33/28; moderates 38/36/26; Ind/Other 30/39/31; NYC
            57/31/12. These are one-way cuts among registered voters—not a Senate ballot and
            not multi-way crosstabs.
          </li>
          <li>
            <strong>What is missing:</strong> Siena has no Asian ethnicity breakout and no
            Women×Moderate, Women×NYC, or Moderate×NYC cells. AALDEF’s 2025 Asian exit poll
            published toplines (and South Asian mayor vote) but not a full crosstab matrix
            or Chinese/Korean/Filipino percentages.
          </li>
          <li>
            <strong>What the mayor map is:</strong> Official 2025 NYC mayor results by AD.
            High non-Mamdani share is <em>not</em> the same as Republican Senate support or
            AOC unfavorability. Chinese-dense labels are geography notes, not the ethnicity
            of who cast those ballots.
          </li>
          <li>
            <strong>Suggested path:</strong> Open sources here can support a decision to
            form an exploratory committee (test waters, raise limited funds, hire a
            pollster). The committee’s first research product should be viability polling.
            Public data leave named ballot, soft subgroups, and Asian ethnicity × AOC
            unanswered—only a designed survey can close those gaps.
          </li>
        </ol>
      </section>

      <section className="panel">
        <h2>AOC favorability · unfavorability · DK — all Siena groups</h2>
        <p className="caption">
          Full Q11 crosstab from{' '}
          <a href={siena.source_url} target="_blank" rel="noreferrer">
            {siena.source}
          </a>
          . {siena.universe}. {siena.note} No Asian ethnicity column in this poll.
        </p>
        <div className="filters">
          <label>
            Crosstab family
            <select value={aocFamily} onChange={(e) => setAocFamily(e.target.value)}>
              <option value="All">All groups ({siena.aoc.cuts.length})</option>
              {families.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="caption print-only print-tables-only">
          Chart omitted in PDF (tables-only mode). Full fav / unfav / DK table follows.
        </p>
        <p className="caption chart-legend-hint no-print">
          Chart: blue = favorable · orange hatch = unfavorable · gray dots = DK/no opinion
          (not color-only).
        </p>
        <div className="print-only print-visuals print-chart">
          <BarChart
            width={700}
            height={Math.max(280, aocChart.length * 18 + 60)}
            data={aocChart}
            layout="vertical"
            margin={{ top: 8, right: 16, left: 8, bottom: 8 }}
          >
            <ChartPatterns />
            <CartesianGrid strokeDasharray="3 3" stroke="#c9c3b5" />
            <XAxis type="number" unit="%" tick={{ fontSize: 9 }} domain={[0, 100]} />
            <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 8 }} />
            <Legend wrapperStyle={{ fontSize: 9 }} />
            <Bar
              dataKey="Favorable"
              stackId="a"
              fill={chart.favorable}
              shape={(props) => <PatternBar {...props} patternId="pat-favorable" />}
              isAnimationActive={false}
            />
            <Bar
              dataKey="Unfavorable"
              stackId="a"
              fill={chart.unfavorable}
              shape={(props) => <PatternBar {...props} patternId="pat-unfavorable" />}
              isAnimationActive={false}
            />
            <Bar
              dataKey="DK"
              stackId="a"
              fill={chart.dk}
              shape={(props) => <PatternBar {...props} patternId="pat-dk" />}
              isAnimationActive={false}
            />
          </BarChart>
        </div>
        <div className="no-print">
          <div
            className="chart-wrap"
            style={{ height: aocFamily === 'All' ? 520 : 320 }}
          >
            <ResponsiveContainer>
              <BarChart
                data={aocChart}
                layout="vertical"
                margin={{ top: 8, right: 12, left: 8, bottom: 8 }}
              >
                <ChartPatterns />
                <CartesianGrid strokeDasharray="3 3" stroke="#c9c3b5" />
                <XAxis type="number" unit="%" tick={{ fontSize: 11 }} domain={[0, 100]} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={aocFamily === 'All' ? 130 : 150}
                  tick={{ fontSize: 11 }}
                />
                <Tooltip />
                <Legend />
                <Bar
                  dataKey="Favorable"
                  stackId="a"
                  fill={chart.favorable}
                  shape={(props) => <PatternBar {...props} patternId="pat-favorable" />}
                />
                <Bar
                  dataKey="Unfavorable"
                  stackId="a"
                  fill={chart.unfavorable}
                  shape={(props) => <PatternBar {...props} patternId="pat-unfavorable" />}
                />
                <Bar
                  dataKey="DK"
                  stackId="a"
                  fill={chart.dk}
                  shape={(props) => <PatternBar {...props} patternId="pat-dk" />}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div style={{ overflowX: 'auto', marginTop: 12 }}>
          <table className="data">
            <thead>
              <tr>
                <th>Family</th>
                <th>Group</th>
                <th>
                  <button
                    type="button"
                    className={`sort-th${aocSort?.key === 'fav' ? ' active' : ''}`}
                    onClick={() => toggleAocSort('fav')}
                  >
                    Favorable{sortMark('fav')}
                  </button>
                </th>
                <th>
                  <button
                    type="button"
                    className={`sort-th${aocSort?.key === 'unfav' ? ' active' : ''}`}
                    onClick={() => toggleAocSort('unfav')}
                  >
                    Unfavorable{sortMark('unfav')}
                  </button>
                </th>
                <th>
                  <button
                    type="button"
                    className={`sort-th${aocSort?.key === 'dk' ? ' active' : ''}`}
                    onClick={() => toggleAocSort('dk')}
                  >
                    DK / no opinion{sortMark('dk')}
                  </button>
                </th>
                <th>
                  <button
                    type="button"
                    className={`sort-th${aocSort?.key === 'net' ? ' active' : ''}`}
                    onClick={() => toggleAocSort('net')}
                  >
                    Net{sortMark('net')}
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              {aocSortedCuts.map((c) => (
                <tr key={c.id}>
                  <td>{c.family}</td>
                  <td>{c.label}</td>
                  <td>{c.fav}%</td>
                  <td>{c.unfav}%</td>
                  <td>{c.dk}%</td>
                  <td className="mono">
                    {c.net > 0 ? '+' : ''}
                    {c.net}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="caption" style={{ marginTop: 14 }}>
          Notes on selected one-way cuts (fav / unfav / DK)—not campaign targeting claims:
        </p>
        <div className="card-list">
          {siena.aoc.priority_signals.map((s) => (
            <div className="implication" key={s.id}>
              <h3>
                {s.id === 'women' && 'Women'}
                {s.id === 'moderates' && 'Moderates'}
                {s.id === 'ind' && 'Ind / Other'}
                {s.id === 'nyc-caveat' && 'NYC'}
                <span className="mono">
                  {' '}
                  · {s.fav}/{s.unfav}/{s.dk}
                </span>
              </h3>
              <p>{s.why}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="panel">
        <h2>Map: 2025 NYC mayor results by Assembly District</h2>
        <p className="caption">
          Source: NYC BOE ED-level mayor results rolled to AD. Choropleth = non-Mamdani vote
          share (Cuomo + Sliwa + others). Green outlines mark curated Chinese-population
          geographies for reference only—not measured Asian vote in that AD. Do not read
          this map as AOC favorability or Republican Senate support.
        </p>
        <p className="caption print-only print-tables-only">
          Interactive map omitted in PDF (tables-only mode). Use the AD table below for
          Chinese-dense district mayor results.
        </p>
        <div className="print-only print-visuals">
          <p className="caption">
            Static choropleth (no map tiles)—non-Mamdani 2025 mayor share by AD.
          </p>
          <PrintStaticMap />
        </div>
        <div className="no-print">
          <NonMamdaniMap onSelectAd={setAd} />
        </div>
        {selected && (
          <div className="stat" style={{ marginTop: 10 }}>
            <div className="label">
              AD {selected.ad}
              {selected.label ? ` · ${selected.label}` : ''}
            </div>
            <div className="value">
              Non-Mamdani {selected.non_mamdani_pct}% · Mamdani {selected.mamdani_pct}%
            </div>
            <div className="sub">
              Cuomo {selected.cuomo_pct}% · Sliwa {selected.sliwa_pct}% · n=
              {selected.total.toLocaleString()}
              {selected.priority_asian_geography ? ' · curated Chinese-dense geography' : ''}
            </div>
          </div>
        )}
        <div style={{ overflowX: 'auto', marginTop: 12 }}>
          <table className="data">
            <thead>
              <tr>
                <th>
                  <button
                    type="button"
                    className={`sort-th${mapSort?.key === 'persuasion_rank' ? ' active' : ''}`}
                    onClick={() => toggleMapSort('persuasion_rank')}
                  >
                    Rank{mapSortMark('persuasion_rank')}
                  </button>
                </th>
                <th>AD</th>
                <th>Chinese-dense area</th>
                <th>
                  <button
                    type="button"
                    className={`sort-th${mapSort?.key === 'non_mamdani_pct' ? ' active' : ''}`}
                    onClick={() => toggleMapSort('non_mamdani_pct')}
                  >
                    Non-Mamdani{mapSortMark('non_mamdani_pct')}
                  </button>
                </th>
                <th>
                  <button
                    type="button"
                    className={`sort-th${mapSort?.key === 'cuomo_pct' ? ' active' : ''}`}
                    onClick={() => toggleMapSort('cuomo_pct')}
                  >
                    Cuomo{mapSortMark('cuomo_pct')}
                  </button>
                </th>
                <th>
                  <button
                    type="button"
                    className={`sort-th${mapSort?.key === 'sliwa_pct' ? ' active' : ''}`}
                    onClick={() => toggleMapSort('sliwa_pct')}
                  >
                    Sliwa{mapSortMark('sliwa_pct')}
                  </button>
                </th>
                <th>
                  <button
                    type="button"
                    className={`sort-th${mapSort?.key === 'mamdani_pct' ? ' active' : ''}`}
                    onClick={() => toggleMapSort('mamdani_pct')}
                  >
                    Mamdani{mapSortMark('mamdani_pct')}
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              {priorityAds.map((a) => (
                <tr key={`${a.county}-${a.ad}`}>
                  <td>{a.persuasion_rank}</td>
                  <td className="mono">
                    {a.county} {a.ad}
                  </td>
                  <td>{a.label}</td>
                  <td>{a.non_mamdani_pct}%</td>
                  <td>{a.cuomo_pct}%</td>
                  <td>{a.sliwa_pct}%</td>
                  <td>{a.mamdani_pct}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flip-block">
          <h3>Illustrative: citywide votes to flip (2025 mayor math)</h3>
          <p className="caption">
            Not a 2028 Senate forecast. Arithmetic only: treat 2025 mayor as a two-bloc
            contest—Mamdani vs all others consolidated. Cuomo was a Democrat; consolidating
            that bloc behind a Republican is a large assumption. Each Mamdani ballot that
            switches to the other bloc moves the margin by two votes.
          </p>
          <div className="flip-bar" aria-hidden="true">
            <div
              className="flip-seg mamdani"
              style={{ flexGrow: flipMath.mamdaniPct }}
              title={`Mamdani ${flipMath.mamdani.toLocaleString()}`}
            >
              Mamdani {flipMath.mamdaniPct}%
            </div>
            <div
              className="flip-seg non"
              style={{ flexGrow: flipMath.nonPct }}
              title={`Non-Mamdani ${flipMath.non.toLocaleString()}`}
            >
              Non-Mamdani {flipMath.nonPct}%
            </div>
          </div>
          <div className="flip-stats">
            <div className="stat">
              <div className="label">Citywide margin</div>
              <div className="value">
                {flipMath.margin.toLocaleString()} votes
              </div>
              <div className="sub">
                Mamdani {flipMath.mamdani.toLocaleString()} · others{' '}
                {flipMath.non.toLocaleString()}
              </div>
            </div>
            <div className="stat highlight">
              <div className="label">Mamdani→other switches to flip plurality</div>
              <div className="value">
                ~{flipMath.switchesToFlip.toLocaleString()}
              </div>
              <div className="sub">
                {flipMath.switchShareOfMamdani.toFixed(1)}% of Mamdani’s 2025 ballots
                (holding turnout fixed)
              </div>
            </div>
          </div>
          <div
            className="switch-meter"
            title={`${flipMath.switchShareOfMamdani.toFixed(1)}% of Mamdani ballots`}
          >
            <div className="switch-meter-track">
              <div
                className="switch-meter-fill"
                style={{ width: `${Math.min(100, flipMath.switchShareOfMamdani)}%` }}
              />
            </div>
            <p className="caption" style={{ marginTop: 6 }}>
              Share of 2025 Mamdani ballots that would need to switch under this toy model (
              {flipMath.switchShareOfMamdani.toFixed(1)}%).
            </p>
          </div>
          <div className="implication" style={{ marginTop: 14 }}>
            <h3>Discussion scale: Jacky Liang memorial marches (Dec 2026)</h3>
            <p>
              Press reports put NYPD’s estimate for the Dec. 5 Brooklyn Bridge “Justice for
              Jacky” march at about <strong>~10,000 people</strong>—not a voter file, not
              ethnicity-verified, and not campaign turnout. Dec. 12 vigils/rallies were
              described only as “thousands.” For scale only: that ~10k crowd is about{' '}
              <strong>
                {((10000 / flipMath.switchesToFlip) * 100).toFixed(0)}%
              </strong>{' '}
              of the ~{flipMath.switchesToFlip.toLocaleString()} citywide switches in the toy
              model above—if every attendee were a convertible 2025 Mamdani voter (they are
              not). Rough mobilization reference for safety salience in Asian NYC
              communities; not evidence of Republican vote share.
            </p>
            <p className="caption" style={{ marginTop: 8 }}>
              Sources:{' '}
              <a
                href="https://www.newsweek.com/wheres-mamdani-chants-at-ny-subway-attack-protests-asian-lives-matter-12798085"
                target="_blank"
                rel="noreferrer"
              >
                Newsweek (NYPD ~10,000)
              </a>
              ;{' '}
              <a
                href="https://gothamist.com/news/thousands-of-asian-new-yorkers-attend-rallies-and-vigils-for-slain-chef-jie-cai-liang"
                target="_blank"
                rel="noreferrer"
              >
                Gothamist (Dec. 12 vigils)
              </a>
              .
            </p>
          </div>
          <div className="implication" style={{ marginTop: 14 }}>
            <h3>Discussion: Chinatown borough-based jail (Manhattan Detention Center)</h3>
            <p>
              NYC is rebuilding a large jail on the former Tombs / Manhattan Detention
              Complex site at <strong>124–125 White Street in Chinatown</strong>—part of the
              borough-based jails plan to replace Rikers. City materials schedule the
              Manhattan facility for roughly <strong>2032</strong> completion; reporting puts
              cost near <strong>~$3.8–3.9B</strong>, with earthwork/excavation underway after
              demolition. Local opposition has long framed it as a “jailscraper” in a dense
              immigrant neighborhood (construction impacts, land use, trust in City Hall)—a
              live civic grievance that can intersect with safety and quality-of-life
              messaging in Lower Manhattan / AD 65, distinct from subway-attack protests.
              Not a Senate ballot finding; useful as a local salience hypothesis to test in
              exploratory / viability work.
            </p>
            <p className="caption" style={{ marginTop: 8 }}>
              Sources:{' '}
              <a
                href="https://closerikers.nyc.gov/nyc-borough-based-jails/"
                target="_blank"
                rel="noreferrer"
              >
                NYC Close Rikers — Manhattan facility
              </a>
              ;{' '}
              <a
                href="https://www.cityandstateny.com/policy/2026/03/where-does-each-borough-based-jail-project-stand/412468/"
                target="_blank"
                rel="noreferrer"
              >
                City &amp; State (status / cost / 2032)
              </a>
              ;{' '}
              <a
                href="https://newyorkyimby.com/2026/07/earthwork-underway-for-manhattan-detention-center-in-chinatown-manhattan.html"
                target="_blank"
                rel="noreferrer"
              >
                NY YIMBY (earthwork underway)
              </a>
              .
            </p>
          </div>
        </div>
      </section>

      <section className="panel">
        <h2>Issue priorities in the source polls</h2>
        <p className="caption">
          Chart: Siena “top priority for 2027” among moderates, women, and NYC (statewide
          registered voters). Separately, AALDEF’s Asian exit toplines listed economy/jobs
          first and public safety second; Cuomo voters were more likely to cite safety
          (directional in the press release—not a full issue×ethnicity matrix).
        </p>
        <div className="implication" style={{ marginBottom: 12 }}>
          <h3>AALDEF / AAF 2025 Asian American Exit Poll — languages</h3>
          <p>
            Nonpartisan, multilingual Election Day poll (n=1,268) in{' '}
            <strong>English, Arabic, Bengali, Chinese, Gujarati, Hindi, Korean, Punjabi,
            Tagalog, Urdu, and Vietnamese</strong>. Full crosstab matrix not published—only
            press toplines (
            <a
              href="https://www.aaldef.org/press-release/2025-nyc-asian-american-exit-poll-asian-american-voters-favored-mamdani-cited-economy-as-most/"
              target="_blank"
              rel="noreferrer"
            >
              AALDEF release
            </a>
            ). Graphics below are the published exit-poll charts as carried by{' '}
            <a
              href="https://documentedny.com/2025/11/06/nyc-asian-american-voters-mamdani/"
              target="_blank"
              rel="noreferrer"
            >
              Documented
            </a>
            ; credit AALDEF/AAF.
          </p>
        </div>
        <div className="infographic-grid">
          <figure className="infographic">
            <img
              src="/aaldef/asian-vote-share.jpg"
              alt="AALDEF/AAF chart: Asian American mayoral vote share — Mamdani 49.1%, Cuomo 33.8%"
              loading="lazy"
            />
            <figcaption>
              Asian American mayor vote share (exit poll topline). South Asian breakout
              published separately (87.2% Mamdani); Chinese/Korean/Filipino % not in the
              public release.
            </figcaption>
          </figure>
          <figure className="infographic">
            <img
              src="/aaldef/trump-to-mamdani.jpg"
              alt="AALDEF/AAF chart: 20% of 2024 Trump voters in the Asian exit poll backed Mamdani for mayor"
              loading="lazy"
            />
            <figcaption>
              2024 presidential recall → 2025 mayor: 20% of Trump voters in this Asian sample
              backed Mamdani; 65% backed Cuomo (press topline).
            </figcaption>
          </figure>
          <figure className="infographic">
            <img
              src="/aaldef/top-issues.jpg"
              alt="AALDEF/AAF chart: top issues for Asian American voters — economy/jobs 50.2%, public safety 31.9%"
              loading="lazy"
            />
            <figcaption>
              Top issues (multiple allowed): economy/jobs 50.2%, public safety 31.9%,
              democracy 28%, housing 25.2%, healthcare 25.2%. Cuomo voters more likely to cite
              safety (directional).
            </figcaption>
          </figure>
        </div>
        <p className="caption print-only print-tables-only">
          Issue chart omitted in PDF. Siena top-priority shares (moderates / women / NYC):
          everyday expenses 86/85/84; safety 66/64/68; middle-class tax cuts 74/72/66;
          housing supply 54/56/66.
        </p>
        <p className="caption chart-legend-hint no-print">
          Chart: blue = moderates · green hatch = women · purple cross = NYC (not color-only).
        </p>
        <div className="print-only print-visuals print-chart">
          <BarChart
            width={700}
            height={260}
            data={issueChart}
            layout="vertical"
            margin={{ left: 24, right: 16, top: 8, bottom: 8 }}
          >
            <ChartPatterns />
            <CartesianGrid strokeDasharray="3 3" stroke="#c9c3b5" />
            <XAxis type="number" unit="%" tick={{ fontSize: 9 }} />
            <YAxis type="category" dataKey="name" width={150} tick={{ fontSize: 9 }} />
            <Legend wrapperStyle={{ fontSize: 9 }} />
            <Bar
              dataKey="Moderates"
              fill={chart.moderates}
              shape={(props) => <PatternBar {...props} patternId="pat-moderates" />}
              isAnimationActive={false}
            />
            <Bar
              dataKey="Women"
              fill={chart.women}
              shape={(props) => <PatternBar {...props} patternId="pat-women" />}
              isAnimationActive={false}
            />
            <Bar
              dataKey="NYC"
              fill={chart.nyc}
              shape={(props) => <PatternBar {...props} patternId="pat-nyc" />}
              isAnimationActive={false}
            />
          </BarChart>
        </div>
        <div className="no-print">
          <div className="chart-wrap tall">
            <ResponsiveContainer>
              <BarChart data={issueChart} layout="vertical" margin={{ left: 24, right: 12 }}>
                <ChartPatterns />
                <CartesianGrid strokeDasharray="3 3" stroke="#c9c3b5" />
                <XAxis type="number" unit="%" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" width={160} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar
                  dataKey="Moderates"
                  fill={chart.moderates}
                  shape={(props) => <PatternBar {...props} patternId="pat-moderates" />}
                />
                <Bar
                  dataKey="Women"
                  fill={chart.women}
                  shape={(props) => <PatternBar {...props} patternId="pat-women" />}
                />
                <Bar
                  dataKey="NYC"
                  fill={chart.nyc}
                  shape={(props) => <PatternBar {...props} patternId="pat-nyc" />}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="implication" style={{ marginTop: 12 }}>
          <h3>Hypothesis to test (not proven by these sources)</h3>
          <p>
            A jobs/higher-wages + safety message may fit soft targets better than a generic
            “everyday expenses” frame—because Siena shows high priority for costs and safety,
            and AALDEF lists economy/jobs and safety as top Asian issues—but no open source
            tests those messages against AOC or a Republican. Documented interviews suggest
            some young Chinese voters responded to affordability/optimism for Mamdani; that
            is qualitative, not a crosstab. Message-test under exploratory / viability work
            rather than assume.
          </p>
        </div>
      </section>

      <section className="panel vendor">
        <h2>After exploratory: questions viability polling must answer</h2>
        <p className="caption">
          These are gaps in public data—not findings. Sequence for the candidate:{' '}
          <em>form exploratory committee → field viability poll → go / no-go on a full
          campaign.</em>{' '}
          Agree thresholds with the pollster before fielding.
        </p>
        <ol className="vendor-list">
          <li>
            <strong>Named ballot:</strong> generic (then named) Republican vs AOC, plus
            undecided—cut by groups of interest. Public sources have no head-to-head.
          </li>
          <li>
            <strong>AOC fav / unfav / DK</strong> for intersections Siena did not publish:
            e.g. NYC women × ideology (moderate); NYC moderates—three columns, not net only.
          </li>
          <li>
            <strong>Asian ethnicity (NYC):</strong> Chinese, Korean, Filipino, South Asian,
            other—AOC fav/unfav/DK and ballot. AALDEF did not release Chinese/Korean/Filipino
            mayor % publicly.
          </li>
          <li>
            <strong>Chinese × age</strong> on AOC and ballot—to check whether youth patterns
            differ (Documented interviews are not substitutes for survey cells).
          </li>
          <li>
            <strong>2025 mayor recall</strong> × AOC image × Senate ballot—to test whether
            non-Mamdani geography correlates with Senate preference (unknown today).
          </li>
          <li>
            <strong>Message tests:</strong> better jobs / higher wages and safety vs
            alternative frames—among whatever soft groups the sample can support.
          </li>
          <li>
            <strong>Sample notes for the RFP:</strong> statewide with NYC oversample; optional
            boosts in high non-Mamdani / Chinese-dense ADs if studying those geographies;
            publish MoE per key cell.
          </li>
        </ol>
        <div className="implication" style={{ marginTop: 14 }}>
          <h3>Practical next step</h3>
          <p>
            If open sources justify exploring: form an exploratory committee, then share
            this brief with 2–3 pollsters for a scoped viability memo and cost. Use their
            design—not this page—as the research plan. Treat the poll as the committee’s
            go / no-go gate before a full campaign committee.
          </p>
        </div>
        <p className="caption" style={{ marginTop: 12 }}>
          Documented gaps: {siena.aoc.missing_cuts.join(' · ')}
        </p>
      </section>

      <section className="panel">
        <h2>Sources</h2>
        <p className="caption">
          Every open source used in this brief. Click through to verify figures before
          sharing with counsel, an exploratory committee, or a pollster.
        </p>
        <ul className="sources-list">
          {sources.sources.map((s) => (
            <li key={s.id}>
              <a href={s.url} target="_blank" rel="noreferrer">
                {s.title}
              </a>
              <span className="caption" style={{ display: 'block', margin: '2px 0 0' }}>
                {s.used_for}
              </span>
              {'languages' in s && Array.isArray(s.languages) && (
                <span className="caption" style={{ display: 'block', margin: '4px 0 0' }}>
                  Languages: {s.languages.join(', ')}
                </span>
              )}
            </li>
          ))}
        </ul>
      </section>

      <p className="footer-note">
        Compilation of open sources to support a decision about{' '}
        <strong>whether to form an exploratory committee and commission viability
        polling</strong>. Not a prediction, path-to-victory model, legal advice, or
        substitute for a designed poll. Chinese-dense AD labels are curated geography notes,
        not voter ethnicity.
      </p>
    </div>
  )
}

export default App
