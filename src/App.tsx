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

  const aocCuts = useMemo(() => {
    if (aocFamily === 'All') return siena.aoc.cuts
    return siena.aoc.cuts.filter((c) => c.family === aocFamily)
  }, [aocFamily])

  const aocChart = useMemo(
    () =>
      aocCuts.map((c) => ({
        name: c.label,
        Favorable: c.fav,
        Unfavorable: c.unfav,
        DK: c.dk,
      })),
    [aocCuts],
  )

  /** Family spans for Siena-style banner header row. */
  const aocBannerFamilies = useMemo(() => {
    const spans: { family: string; count: number }[] = []
    for (const c of aocCuts) {
      const last = spans[spans.length - 1]
      if (last && last.family === c.family) last.count += 1
      else spans.push({ family: c.family, count: 1 })
    }
    return spans
  }, [aocCuts])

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

  async function handlePrint() {
    setAocFamily('All')
    setMapSort(null)
    document.body.classList.add('is-printing')
    if (printIncludeVisuals) {
      document.body.classList.add('print-with-visuals')
    } else {
      document.body.classList.remove('print-with-visuals')
    }
    // Lazy images below the fold often never fetch before print → blank PDFs.
    const imgs = [
      ...document.querySelectorAll<HTMLImageElement>('.infographic img'),
    ]
    await Promise.all(
      imgs.map(async (img) => {
        if (img.loading === 'lazy') img.loading = 'eager'
        if (!img.complete || img.naturalWidth === 0) {
          await new Promise<void>((resolve) => {
            img.addEventListener('load', () => resolve(), { once: true })
            img.addEventListener('error', () => resolve(), { once: true })
            // Re-trigger fetch if the browser deferred it.
            if (img.src) img.src = img.src
          })
        }
        try {
          await img.decode()
        } catch {
          /* still attempt print */
        }
      }),
    )
    // Extra delay when baking static charts/map into the print layout.
    window.setTimeout(() => window.print(), printIncludeVisuals ? 400 : 80)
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
            <YAxis
              type="category"
              dataKey="name"
              width={120}
              tick={{ fontSize: 8 }}
              interval={0}
            />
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
            style={{
              height:
                aocFamily === 'All'
                  ? Math.max(560, aocChart.length * 22 + 72)
                  : Math.max(280, aocChart.length * 36 + 72),
            }}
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
                  interval={0}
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
        <p className="caption no-print" style={{ marginTop: 10 }}>
          Layout mirrors Siena crosstab banners: response rows × demographic columns (scroll
          horizontally on small screens).
        </p>
        <p className="caption print-only">
          AOC fav / unfav / DK / net for every published Siena group (print layout uses rows
          so nothing is clipped off the page edge).
        </p>
        <div className="crosstab-scroll no-print">
          <table className="data crosstab">
            <thead>
              <tr className="crosstab-family">
                <th scope="col" className="crosstab-stub">
                  Q11 AOC
                </th>
                {aocBannerFamilies.map((f) => (
                  <th key={f.family} colSpan={f.count} scope="colgroup">
                    {f.family}
                  </th>
                ))}
              </tr>
              <tr className="crosstab-banner">
                <th scope="col" className="crosstab-stub">
                  %
                </th>
                {aocCuts.map((c) => (
                  <th key={c.id} scope="col">
                    {c.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row" className="crosstab-stub">
                  Favorable
                </th>
                {aocCuts.map((c) => (
                  <td key={`${c.id}-fav`}>{c.fav}</td>
                ))}
              </tr>
              <tr>
                <th scope="row" className="crosstab-stub">
                  Unfavorable
                </th>
                {aocCuts.map((c) => (
                  <td key={`${c.id}-unfav`}>{c.unfav}</td>
                ))}
              </tr>
              <tr>
                <th scope="row" className="crosstab-stub">
                  DK / no opinion
                </th>
                {aocCuts.map((c) => (
                  <td key={`${c.id}-dk`}>{c.dk}</td>
                ))}
              </tr>
              <tr className="crosstab-net">
                <th scope="row" className="crosstab-stub">
                  Net
                </th>
                {aocCuts.map((c) => (
                  <td key={`${c.id}-net`} className="mono">
                    {c.net > 0 ? '+' : ''}
                    {c.net}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
        <div className="print-only crosstab-print-wrap">
          <table className="data crosstab-print">
            <thead>
              <tr>
                <th>Family</th>
                <th>Group</th>
                <th className="num">Favorable</th>
                <th className="num">Unfavorable</th>
                <th className="num">DK / no opinion</th>
                <th className="num">Net</th>
              </tr>
            </thead>
            <tbody>
              {aocCuts.map((c, i) => {
                const prev = aocCuts[i - 1]
                const familyStart = !prev || prev.family !== c.family
                const familySpan = familyStart
                  ? aocBannerFamilies.find((f) => f.family === c.family)?.count ?? 1
                  : 0
                return (
                  <tr
                    key={`print-${c.id}`}
                    className={familyStart ? 'family-start' : undefined}
                  >
                    {familyStart ? (
                      <td className="family-cell" rowSpan={familySpan}>
                        {c.family}
                      </td>
                    ) : null}
                    <td>{c.label}</td>
                    <td className="num">{c.fav}%</td>
                    <td className="num">{c.unfav}%</td>
                    <td className="num">{c.dk}%</td>
                    <td className="num mono">
                      {c.net > 0 ? '+' : ''}
                      {c.net}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <div className="implication" style={{ marginTop: 12 }}>
          <h3>Gap in this crosstab: no Asian column</h3>
          <p>
            Siena’s Ethnicity banner here is only <strong>White</strong>,{' '}
            <strong>Black / Afr Amer</strong>, and <strong>Latino</strong>. There is{' '}
            <strong>no Asian</strong> (or Chinese / Korean / Filipino / South Asian) cut for
            AOC fav / unfav / DK. That is a published gap in this poll—not an omission on
            this page. For Asian NYC mayor patterns, use AALDEF/AAF exit toplines below;
            AOC-by-Asian-ethnicity still requires commissioned viability polling.
          </p>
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
          share (Cuomo + Sliwa + others). Dashed outlines mark curated Chinese-dense ADs
          (method below)—not measured Asian or Chinese vote in that district. Do not read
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
        <div className="implication" style={{ marginTop: 12 }}>
          <h3>How “Chinese-dense” ADs are identified</h3>
          <p>
            <strong>Step 1 — published neighborhood concentrations (not ADs):</strong> NYC
            Department of City Planning’s{' '}
            <em>Newest New Yorkers 2026</em> (ACS 2019–2023) ranks top NTAs for the
            China-born population—led by Flushing–Murray Hill, Sunset Park, Bensonhurst, and
            Chinatown–Two Bridges, with a southern Brooklyn corridor (Sunset Park → Dyker
            Heights / Bensonhurst / Gravesend). The Asian American Federation’s Chinese
            profile likewise names Chinatown, Flushing / Bayside / Elmhurst, and Bensonhurst /
            Sheepshead Bay / Sunset Park as large Chinese neighborhoods.
          </p>
          <p style={{ marginTop: 8 }}>
            <strong>Step 2 — hand map those places onto Assembly Districts:</strong> This
            brief flags 10 ADs that overlap those neighborhoods (e.g. Queens 25/26/40
            Flushing area; Kings 51 Sunset Park; New York 65 Chinatown/LES; Kings 47
            Bensonhurst). That crosswalk is a judgment call—NTA ≠ AD, and we did{' '}
            <em>not</em> apply a Census Chinese-% threshold by AD or use voter-file ethnicity.
          </p>
          <p style={{ marginTop: 8 }}>
            <strong>Step 3 — join BOE mayor tallies:</strong> Table rank is by 2025
            non-Mamdani share among those flagged ADs only—not by Chinese population size.
            Dashed outlines = discussion geography, not “Asian ballots in that AD.”
          </p>
          <p className="caption" style={{ marginTop: 8 }}>
            Sources:{' '}
            <a
              href="https://www.nyc.gov/assets/planning/newest-new-yorkers-2026/Ch3.html"
              target="_blank"
              rel="noreferrer"
            >
              NYC DCP — Newest New Yorkers 2026, Ch. 3 (China-born NTA table / maps)
            </a>
            ;{' '}
            <a
              href="https://www.aafederation.org/wp-content/uploads/2020/12/2019ch.pdf"
              target="_blank"
              rel="noreferrer"
            >
              AAF — Profile of NYC’s Chinese Americans (neighborhood list)
            </a>
            ;{' '}
            <a
              href="https://www.aafederation.org/wp-content/uploads/2025/05/2025CityCouncilBrief.pdf"
              target="_blank"
              rel="noreferrer"
            >
              AAF — Asian communities in NYC Council districts (2025)
            </a>
            .
          </p>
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
          <div className="implication" style={{ marginTop: 14 }}>
            <h3>Discussion: Bensonhurst homeless shelter (Kings 47)</h3>
            <p>
              Southern Brooklyn’s Chinese community has organized long-running opposition to
              a proposed <strong>150-bed men’s homeless shelter</strong> at{' '}
              <strong>86th Street &amp; 25th Avenue</strong> in Bensonhurst—citing proximity
              to schools, a senior center, and the subway, plus public-safety / quality-of-life
              concerns. Documented reported a sustained protest encampment and described the
              fight as a defining civic-engagement issue for the area; 2026 coverage notes
              stop-work / asbestos and permitting disputes while opposition continues. Maps to
              Chinese-dense <strong>AD 47</strong> (and nearby south Brooklyn corridor). Local
              salience for safety messaging—not a Senate ballot finding.
            </p>
            <p className="caption" style={{ marginTop: 8 }}>
              Sources:{' '}
              <a
                href="https://documentedny.com/2025/08/01/mamdani-won-big-with-chinese-communities-in-south-brooklyn-but-faces-a-tough-road-ahead/"
                target="_blank"
                rel="noreferrer"
              >
                Documented (Bensonhurst shelter protests)
              </a>
              ;{' '}
              <a
                href="https://www.bkreader.com/policy-government/proposed-bensonhurst-shelter-faces-renewed-opposition-over-safety-concerns-13115178"
                target="_blank"
                rel="noreferrer"
              >
                BK Reader (Dec 2026 renewal / stop-work)
              </a>
              .
            </p>
          </div>
          <div className="implication" style={{ marginTop: 14 }}>
            <h3>Discussion: Flushing / Willets Point casino (Queens 25–26)</h3>
            <p>
              Asian Flushing residents and groups have opposed the proposed{' '}
              <strong>Metropolitan Park</strong> casino near Citi Field / Willets Point—citing
              congestion, public safety, gambling addiction, displacement, and weak community
              input. A MinKwon/AALDEF-linked Flushing survey reported most local Asian
              respondents opposed or were shut out of the Community Advisory Committee process.
              Geography ties to Chinese-dense Flushing ADs (<strong>25 / 26 / 40</strong>).
              Salience hypothesis for exploratory work—not measured Senate preference.
            </p>
            <p className="caption" style={{ marginTop: 8 }}>
              Sources:{' '}
              <a
                href="https://documentedny.com/2025/11/20/asian-community-opposes-nyc-casinos/"
                target="_blank"
                rel="noreferrer"
              >
                Documented (Asian Flushing casino opposition)
              </a>
              ;{' '}
              <a
                href="https://www.theguardian.com/us-news/2026/jul/24/new-yorks-chinatown-casino-fears"
                target="_blank"
                rel="noreferrer"
              >
                The Guardian (Flushing casino / displacement fears)
              </a>
              .
            </p>
          </div>
          <div className="implication" style={{ marginTop: 14 }}>
            <h3>Discussion: Congestion pricing &amp; Chinatown small business (AD 65)</h3>
            <p>
              Since the Manhattan congestion toll zone took effect (at/below 60th Street),
              Chinatown merchants have told reporters that drive-in customers and foot traffic
              fell and that some diners shifted to Brooklyn or Flushing to avoid the charge.
              Distinct from the jail fight, but same Lower Manhattan /{' '}
              <strong>AD 65</strong> geography: costs of doing business + City/state policy
              trust. Hypothesis for message tests among Chinese small-business owners—not a
              published AOC crosstab.
            </p>
            <p className="caption" style={{ marginTop: 8 }}>
              Source:{' '}
              <a
                href="https://documentedny.com/2025/09/02/mamdani-small-business-chinatown-trump/"
                target="_blank"
                rel="noreferrer"
              >
                Documented (Chinatown merchants on congestion pricing)
              </a>
              .
            </p>
          </div>
          <div className="implication" style={{ marginTop: 14 }}>
            <h3>Discussion: Commercial rent &amp; displacement (Flushing + Chinatown)</h3>
            <p>
              Flushing food-court / mall vendors have reported steep rent hikes and additional
              “tea money” fees that threaten closures; Chinatown reporting similarly stresses
              thin restaurant margins and scarce affordable commercial space. Ties
              affordability / jobs messaging to Chinese-dense commercial corridors (Flushing
              ADs; AD 65)—parallel to Siena/AALDEF economy-first issue rankings, but still a
              local hypothesis until surveyed against a named ballot.
            </p>
            <p className="caption" style={{ marginTop: 8 }}>
              Sources:{' '}
              <a
                href="https://documentedny.com/2026/12/02/flushing-new-world-mall-food-court-rent-tea-money/"
                target="_blank"
                rel="noreferrer"
              >
                Documented (Flushing New World Mall rents)
              </a>
              ;{' '}
              <a
                href="https://documentedny.com/2025/09/02/mamdani-small-business-chinatown-trump/"
                target="_blank"
                rel="noreferrer"
              >
                Documented (Chinatown small-business costs)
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
          registered voters). Separately, AALDEF’s Asian exit poll: economy/jobs led overall;
          Cuomo voters skewed toward public safety, Mamdani voters toward democracy and
          housing (directional only—no published % by candidate, no Sliwa issue cut, no
          ethnicity×issue matrix).
        </p>
        <div className="implication" style={{ marginBottom: 12 }}>
          <h3>AALDEF / AAF 2025 Asian American Exit Poll — languages</h3>
          <p>
            Nonpartisan, multilingual Election Day poll (n=1,268) in{' '}
            <strong>English, Arabic, Bengali, Chinese, Gujarati, Hindi, Korean, Punjabi,
            Tagalog, Urdu, and Vietnamese</strong>. Volunteers interviewed voters exiting
            poll sites in <strong>Manhattan, Queens, Brooklyn, and the Bronx</strong>
            —not Staten Island (not listed in the public release). Full crosstab matrix not
            published—only press toplines (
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
              src={`${import.meta.env.BASE_URL}aaldef/asian-vote-share.jpg`}
              alt="AALDEF/AAF chart: Asian American mayoral vote share — Mamdani 49.1%, Cuomo 33.8%"
              loading="eager"
              decoding="async"
            />
            <figcaption>
              Exit-poll topline (~49% Mamdani) masks a large subgroup gap:{' '}
              <span className="caption-callout">
                South Asians broke 87.2% for Mamdani
              </span>{' '}
              in a separate published cut. Chinese / Korean / Filipino shares were not
              released publicly—so the even topline should not be read as uniform across
              Asian ethnicities.
            </figcaption>
          </figure>
          <figure className="infographic">
            <img
              src={`${import.meta.env.BASE_URL}aaldef/trump-to-mamdani.jpg`}
              alt="AALDEF/AAF chart: 20% of 2024 Trump voters in the Asian exit poll backed Mamdani for mayor"
              loading="eager"
              decoding="async"
            />
            <figcaption>
              2024 presidential recall → 2025 mayor: 20% of Trump voters in this Asian sample
              backed Mamdani; 65% backed Cuomo (press topline).
            </figcaption>
          </figure>
          <figure className="infographic">
            <img
              src={`${import.meta.env.BASE_URL}aaldef/top-issues.jpg`}
              alt="AALDEF/AAF chart: top issues for Asian American voters — economy/jobs 50.2%, public safety 31.9%"
              loading="eager"
              decoding="async"
            />
            <figcaption>
              Overall (multiple allowed): economy/jobs 50.2%, public safety 31.9%, democracy
              28%, housing 25.2%, healthcare 25.2%. Economy and healthcare mattered across
              vote choice.{' '}
              <span className="caption-callout">
                Cuomo voters → public safety; Mamdani voters → democracy &amp; housing
              </span>{' '}
              (press direction only—exact % not published; Sliwa not broken out).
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
            other—AOC fav/unfav/DK and Senate ballot. AALDEF published South Asian mayor
            share (87.2% Mamdani) but not Chinese/Korean/Filipino mayor %; nothing on AOC
            by Asian ethnicity.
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
            <strong>Message tests:</strong> mirror AALDEF’s directional mayor split—jobs /
            wages and public safety vs democracy / housing frames—among soft groups the
            sample can support. Optional local salience probes in Chinese-dense ADs:
            Chinatown jail, Bensonhurst shelter, Flushing casino, congestion pricing,
            commercial rent (hypotheses only until tested).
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
