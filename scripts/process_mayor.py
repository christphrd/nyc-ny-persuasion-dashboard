#!/usr/bin/env python3
"""Process NYC BOE citywide mayor ED CSV into AD aggregates + Chinese-dense priority list."""

from __future__ import annotations

import csv
import json
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data/raw/mayor_citywide_ed.csv"
OUT = ROOT / "data/processed/mayor_2025_by_ad.json"

CHINESE_ADS = {
    ("Queens", "25"): {
        "label": "Flushing / Murray Hill",
        "chinese_share_note": "High Chinese concentration (Flushing)",
        "tier": 1,
    },
    ("Queens", "26"): {
        "label": "Flushing / Auburndale / Bayside",
        "chinese_share_note": "High Chinese concentration",
        "tier": 1,
    },
    ("Queens", "40"): {
        "label": "Flushing / Queensboro Hill",
        "chinese_share_note": "High Chinese concentration",
        "tier": 1,
    },
    ("Queens", "34"): {
        "label": "Elmhurst / Jackson Heights edge",
        "chinese_share_note": "Elevated Asian; mixed Chinese/other",
        "tier": 2,
    },
    ("Queens", "35"): {
        "label": "Elmhurst / Corona",
        "chinese_share_note": "Elevated Asian; mixed",
        "tier": 2,
    },
    ("Kings", "51"): {
        "label": "Sunset Park",
        "chinese_share_note": "High Chinese concentration (Sunset Park)",
        "tier": 1,
    },
    ("Kings", "47"): {
        "label": "Bensonhurst / Bath Beach",
        "chinese_share_note": "High Chinese concentration",
        "tier": 1,
    },
    ("Kings", "49"): {
        "label": "Homecrest / Sheepshead / Gravesend",
        "chinese_share_note": "Elevated Chinese",
        "tier": 2,
    },
    ("Kings", "46"): {
        "label": "Bay Ridge / Dyker Heights",
        "chinese_share_note": "Elevated Chinese / Asian",
        "tier": 2,
    },
    ("New York", "65"): {
        "label": "Lower Manhattan / Chinatown / LES",
        "chinese_share_note": "Historic Chinatown; high Chinese",
        "tier": 1,
    },
}


def classify(unit: str) -> str | None:
    u = unit.lower()
    if "mamdani" in u:
        return "mamdani"
    if "cuomo" in u:
        return "cuomo"
    if "sliwa" in u:
        return "sliwa"
    if "eric" in u and "adams" in u:
        return "adams"
    if any(
        x in u
        for x in (
            "public counter",
            "absentee",
            "affidavit",
            "federal",
            "manually",
            "scattered",
            "write-in",
        )
    ):
        return None
    return "other"


def pack(d: dict) -> dict:
    total = sum(d.values())
    out = {k: d.get(k, 0) for k in ("mamdani", "cuomo", "sliwa", "adams", "other")}
    out["total"] = total
    if total:
        out["mamdani_pct"] = round(100 * out["mamdani"] / total, 1)
        out["cuomo_pct"] = round(100 * out["cuomo"] / total, 1)
        out["sliwa_pct"] = round(100 * out["sliwa"] / total, 1)
        out["non_mamdani_pct"] = round(100 * (total - out["mamdani"]) / total, 1)
        out["cuomo_sliwa_pct"] = round(100 * (out["cuomo"] + out["sliwa"]) / total, 1)
    return out


def main() -> None:
    by_ad: dict[str, dict[str, int]] = defaultdict(lambda: defaultdict(int))
    by_county: dict[str, dict[str, int]] = defaultdict(lambda: defaultdict(int))
    city: dict[str, int] = defaultdict(int)

    with RAW.open(newline="", encoding="utf-8") as f:
        for r in csv.reader(f):
            vals = r[11:22] if len(r) >= 22 else r if len(r) == 11 else None
            if not vals:
                continue
            ad, _ed, county, status, _event, _party, _office, _dist, _vf, unit, tally = vals
            if status != "IN-PLAY":
                continue
            try:
                tally_n = int(tally)
            except ValueError:
                continue
            key = classify(unit.strip())
            if key is None:
                continue
            ad_z = ad.zfill(2) if ad.isdigit() else ad
            by_ad[f"{county}|{ad_z}"][key] += tally_n
            by_county[county][key] += tally_n
            city[key] += tally_n

    city_pack = pack(city)
    ad_rows = []
    for k, d in by_ad.items():
        county, ad = k.split("|")
        row = {"county": county, "ad": ad, **pack(d)}
        meta = CHINESE_ADS.get((county, ad))
        if meta:
            row.update(meta)
            row["priority_asian_geography"] = True
        else:
            row["priority_asian_geography"] = False
        ad_rows.append(row)

    ad_rows.sort(key=lambda x: (-x.get("cuomo_sliwa_pct", 0), -x["total"]))
    priority = [a for a in ad_rows if a.get("priority_asian_geography") and a["total"] >= 1500]
    priority.sort(key=lambda x: (-x["cuomo_sliwa_pct"], -x["total"]))
    for i, a in enumerate(priority, 1):
        a["persuasion_rank"] = i
        lift = a["cuomo_sliwa_pct"] - city_pack["cuomo_sliwa_pct"]
        a["persuasion_score"] = round(
            max(0, min(100, 50 + lift + (5 if a.get("tier") == 1 else 0))), 1
        )

    out = {
        "source": "https://www.vote.nyc/page/election-results-summary-2025",
        "file": "00000100000Citywide Mayor Citywide EDLevel.csv",
        "contest": "2025 NYC Mayor General",
        "as_of": "2025-11-04",
        "notes": (
            "Fusion lines summed by candidate. COMBINED INTO EDs excluded. "
            "Chinese-dense AD labels curated from known Chinese population centers "
            "(geography proxies—not vote ethnicity)."
        ),
        "citywide": city_pack,
        "by_county": {c: pack(d) for c, d in sorted(by_county.items())},
        "by_ad": ad_rows,
        "priority_chinese_asian_ads": priority,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(out, indent=2))
    print(f"Wrote {OUT} citywide={city_pack} priority_ads={len(priority)}")


if __name__ == "__main__":
    main()
