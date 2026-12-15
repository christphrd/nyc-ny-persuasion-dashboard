# NYC / NY Persuasion Dashboard

Open-source analytics for a prospective Republican path in the **2029 NYC mayoral** and **2028 NY Senate** races—focused on **who to persuade**, not a voter file.

## Hypothesis (product framing)

Moderate NYC women + Chinese American voters + other more-split Asian ethnicities (e.g. Korean, Filipino), with **public safety** and **affordability** messaging, may be high-value persuasion pools. The app surfaces **published evidence** and clearly labels **unpublished** multi-way crosstabs (never invents cells).

## Run

```bash
npm install
npm run dev
```

## Deploy (GitHub Pages)

Pushes to `main` build and publish via Actions.

Live site: https://christphrd.github.io/nyc-ny-persuasion-dashboard/

```bash
# local production build with the Pages base path
GITHUB_PAGES=true npm run build
npx vite preview
```

## Data

| Path | Contents |
| --- | --- |
| `data/raw/mayor_citywide_ed.csv` | NYC BOE 2025 citywide mayor ED-level results |
| `data/processed/mayor_2025_by_ad.json` | AD aggregates + Chinese-dense priority list |
| `data/polls/crosstabs.json` | Multi-dim crosstabs + messaging implications |
| `data/finance/fundraising.json` | Mamdani CFB + AOC FEC snapshots |
| `src/data/*` | Copies imported by the Vite app |

Refresh mayor geography:

```bash
# re-download citywide ED CSV from vote.nyc if needed
python3 scripts/process_mayor.py
cp data/processed/mayor_2025_by_ad.json src/data/
cp data/polls/crosstabs.json src/data/
cp data/finance/fundraising.json src/data/
```

## Sources

- NYC Board of Elections 2025 General ED results
- AALDEF / AAF 2025 Asian American Exit Poll (public toplines)
- NBC News Decision Desk 2025 NYC mayor exit poll
- Siena Research Institute Dec 2026 NY poll (+ press secondary for some cuts)
- NYC Campaign Finance Board (Mamdani)
- FEC (AOC Senate committee)

## Out of scope

Voter file / microtargeting, fabricating unpublished crosstabs, winner prediction models, campaign CRM, paid pollster raw data.
