"""Transparent expansion opportunity scoring and sensitivity analysis.

Strictly implements the methodology from 1-geo-analysis-guide.pdf:
1. Overall company penetration = Sum(ActiveCustomers) / (Sum(HouseholdsThousands) * 1000) * 100
2. Keep ONLY areas with penetration strictly below overall company penetration.
3. Min-max normalize all four measures on THAT SAME filtered population to [0, 1]:
   - Households (thousands)
   - Search Demand Index
   - Room to Grow = 1 - normalized(Penetration)
   - Competitors Present
4. Score = w_hh * norm_hh + w_dem * norm_dem + w_room * (1 - norm_pen) - w_comp * norm_comp
   Default weights: w_hh = 0.4, w_dem = 0.3, w_room = 0.3, w_comp = 0.2
"""
from __future__ import annotations

from typing import Any, Dict, List

import numpy as np
import pandas as pd
from scipy.stats import spearmanr

from data_loader import get_clean_df

DEFAULT_WEIGHTS = {
    "households": 0.4,
    "demand": 0.3,
    "room_to_grow": 0.3,
    "competitors": 0.2,
}


def _min_max_scale(s: pd.Series) -> pd.Series:
    rng = s.max() - s.min()
    if rng == 0 or pd.isna(rng):
        return pd.Series(np.zeros(len(s)), index=s.index)
    return (s - s.min()) / rng


def _build_level_df(df: pd.DataFrame, level: str) -> pd.DataFrame:
    lvl = level.lower()
    if lvl == "state":
        grp = df.groupby(["State", "Region"], as_index=False).agg(
            territories=("TerritoryID", "count"),
            cities=("City", "nunique"),
            households_k=("HouseholdsThousands", "sum"),
            customers=("ActiveCustomers", "sum"),
            revenue_inr=("AnnualRevenueINR", "sum"),
            demand=("SearchDemandIndex", "mean"),
            competitors=("CompetitorsPresent", "mean"),
            income=("AvgIncomeIndex", "mean"),
            lat=("Latitude", "mean"),
            lon=("Longitude", "mean"),
        )
        grp["area_label"] = grp["State"]
        grp["city"] = grp["cities"].astype(str) + " cities"
        grp["state"] = grp["State"]
        grp["region"] = grp["Region"]
        grp["id"] = grp["State"]
    elif lvl == "territory":
        grp = df.copy()
        grp["area_label"] = grp["TerritoryID"] + " · " + grp["City"]
        grp["city"] = grp["City"]
        grp["state"] = grp["State"]
        grp["region"] = grp["Region"]
        grp["id"] = grp["TerritoryID"]
        grp["territories"] = 1
        grp["cities"] = 1
        grp["households_k"] = grp["HouseholdsThousands"]
        grp["customers"] = grp["ActiveCustomers"]
        grp["revenue_inr"] = grp["AnnualRevenueINR"]
        grp["demand"] = grp["SearchDemandIndex"].astype(float)
        grp["competitors"] = grp["CompetitorsPresent"].astype(float)
        grp["income"] = grp["AvgIncomeIndex"].astype(float)
        grp["lat"] = grp["Latitude"]
        grp["lon"] = grp["Longitude"]
    else:
        # Default: city level (recommended for actionable broadband rollouts)
        grp = df.groupby(["City", "State", "Region"], as_index=False).agg(
            territories=("TerritoryID", "count"),
            households_k=("HouseholdsThousands", "sum"),
            customers=("ActiveCustomers", "sum"),
            revenue_inr=("AnnualRevenueINR", "sum"),
            demand=("SearchDemandIndex", "mean"),
            competitors=("CompetitorsPresent", "mean"),
            income=("AvgIncomeIndex", "mean"),
            lat=("Latitude", "mean"),
            lon=("Longitude", "mean"),
        )
        grp["area_label"] = grp["City"] + ", " + grp["State"]
        grp["city"] = grp["City"]
        grp["state"] = grp["State"]
        grp["region"] = grp["Region"]
        grp["id"] = grp["City"] + ", " + grp["State"]
        grp["cities"] = 1

    grp["households"] = grp["households_k"] * 1000.0
    grp["penetration_pct"] = np.where(
        grp["households"] > 0, (grp["customers"] / grp["households"]) * 100.0, 0.0
    )
    grp["revenue_per_hh"] = np.where(
        grp["households"] > 0, grp["revenue_inr"] / grp["households"], 0.0
    )
    return grp


def _score_population(
    under: pd.DataFrame,
    w_hh: float,
    w_dem: float,
    w_room: float,
    w_comp: float,
) -> pd.DataFrame:
    scored = under.copy()
    scored["norm_households"] = _min_max_scale(scored["households_k"])
    scored["norm_demand"] = _min_max_scale(scored["demand"])
    scored["norm_penetration"] = _min_max_scale(scored["penetration_pct"])
    scored["room_to_grow"] = 1.0 - scored["norm_penetration"]
    scored["norm_competitors"] = _min_max_scale(scored["competitors"])
    scored["score"] = (
        w_hh * scored["norm_households"]
        + w_dem * scored["norm_demand"]
        + w_room * scored["room_to_grow"]
        - w_comp * scored["norm_competitors"]
    )
    scored = scored.sort_values(
        ["score", "households_k", "demand"], ascending=[False, False, False]
    ).reset_index(drop=True)
    scored["rank"] = scored.index + 1
    return scored


def get_expansion_opportunities(
    level: str = "city",
    w_hh: float = 0.4,
    w_dem: float = 0.3,
    w_room: float = 0.3,
    w_comp: float = 0.2,
) -> Dict[str, Any]:
    df = get_clean_df()
    overall_hh_k = float(df["HouseholdsThousands"].sum())
    overall_cust = int(df["ActiveCustomers"].sum())
    overall_pen = overall_cust / (overall_hh_k * 1000.0) * 100.0

    lvl = level.lower() if level.lower() in ("territory", "city", "state") else "city"
    all_areas = _build_level_df(df, lvl)
    under = all_areas[all_areas["penetration_pct"] < overall_pen].copy()
    excluded_count = int(len(all_areas) - len(under))

    scored = _score_population(under, w_hh, w_dem, w_room, w_comp)
    median_hh_under = float(scored["households_k"].median()) if len(scored) else 0.0

    # Normalization reference ranges (same population used for all 4 measures)
    norm_stats = {
        "population_count": int(len(under)),
        "households_k": {"min": round(float(under["households_k"].min()), 1), "max": round(float(under["households_k"].max()), 1)},
        "demand": {"min": round(float(under["demand"].min()), 2), "max": round(float(under["demand"].max()), 2)},
        "penetration_pct": {"min": round(float(under["penetration_pct"].min()), 3), "max": round(float(under["penetration_pct"].max()), 3)},
        "competitors": {"min": round(float(under["competitors"].min()), 2), "max": round(float(under["competitors"].max()), 2)},
    }

    items: List[Dict[str, Any]] = []
    for _, r in scored.iterrows():
        single_terr_flag = (lvl != "territory") and (int(r["territories"]) == 1) and (float(r["households_k"]) < median_hh_under)
        items.append(
            {
                "rank": int(r["rank"]),
                "id": r["id"],
                "area_label": r["area_label"],
                "city": r["city"],
                "state": r["state"],
                "region": r["region"],
                "territories": int(r["territories"]),
                "households_k": round(float(r["households_k"]), 1),
                "customers": int(r["customers"]),
                "penetration_pct": round(float(r["penetration_pct"]), 3),
                "revenue_inr": round(float(r["revenue_inr"]), 0),
                "revenue_per_hh": round(float(r["revenue_per_hh"]), 2),
                "search_demand": round(float(r["demand"]), 2),
                "competitors": round(float(r["competitors"]), 2),
                "avg_income_index": round(float(r["income"]), 2),
                "norm_households": round(float(r["norm_households"]), 3),
                "norm_demand": round(float(r["norm_demand"]), 3),
                "room_to_grow": round(float(r["room_to_grow"]), 3),
                "norm_competitors": round(float(r["norm_competitors"]), 3),
                "score": round(float(r["score"]), 4),
                "lat": round(float(r["lat"]), 4),
                "lon": round(float(r["lon"]), 4),
                "small_sample_caution": single_terr_flag,
                "caution_note": (
                    f"Single-territory market ({r['households_k']:.1f}k HH) — verify extreme demand ({r['demand']:.0f}) before prioritizing over multi-territory hubs."
                    if single_terr_flag
                    else None
                ),
            }
        )

    # Raw territory validation rows for the top 5 ranked areas
    validation_records: Dict[str, List[Dict[str, Any]]] = {}
    for top_item in items[:5]:
        if lvl == "territory":
            rows = df[df["TerritoryID"] == top_item["id"]]
        elif lvl == "state":
            rows = df[df["State"] == top_item["state"]]
        else:
            rows = df[(df["City"] == top_item["city"]) & (df["State"] == top_item["state"])]
        validation_records[top_item["id"]] = [
            {
                "territory_id": rr["TerritoryID"],
                "city": rr["City"],
                "state": rr["State"],
                "postal_code": rr["PostalCodeClean"],
                "households_k": round(float(rr["HouseholdsThousands"]), 1),
                "active_customers": int(rr["ActiveCustomers"]),
                "search_demand": int(rr["SearchDemandIndex"]),
                "competitors": int(rr["CompetitorsPresent"]),
                "avg_income_index": round(float(rr["AvgIncomeIndex"]), 2),
                "lat": round(float(rr["Latitude"]), 4),
                "lon": round(float(rr["Longitude"]), 4),
            }
            for _, rr in rows.iterrows()
        ]

    # Score distribution histogram
    bins = np.linspace(float(scored["score"].min()), float(scored["score"].max()), 8) if len(scored) else []
    distribution = []
    if len(bins) >= 2:
        for i in range(len(bins) - 1):
            lo, hi = float(bins[i]), float(bins[i + 1])
            if i == len(bins) - 2:
                cnt = int(((scored["score"] >= lo) & (scored["score"] <= hi)).sum())
            else:
                cnt = int(((scored["score"] >= lo) & (scored["score"] < hi)).sum())
            distribution.append({"range": f"{lo:.2f}–{hi:.2f}", "count": cnt})

    # Size-vetted top 3 (excludes single-territory small-sample outliers if present)
    vetted_top_3 = [it for it in items if not it["small_sample_caution"]][:3]
    top_3_formula = items[:3]

    return {
        "level": lvl,
        "weights": {
            "households": w_hh,
            "demand": w_dem,
            "room_to_grow": w_room,
            "competitors": w_comp,
        },
        "default_weights": DEFAULT_WEIGHTS,
        "formula": f"Score = {w_hh:.1f} × Norm(HH) + {w_dem:.1f} × Norm(Demand) + {w_room:.1f} × (1 − Norm(Penetration)) − {w_comp:.1f} × Norm(Competitors)",
        "overall_penetration_pct": round(overall_pen, 4),
        "total_areas": int(len(all_areas)),
        "eligible_underserved_count": int(len(under)),
        "excluded_above_avg_count": excluded_count,
        "median_underserved_hh_k": round(median_hh_under, 1),
        "normalization_stats": norm_stats,
        "top_3": top_3_formula,
        "vetted_top_3": vetted_top_3,
        "has_small_sample_in_top3": any(it["small_sample_caution"] for it in top_3_formula),
        "ranked": items,
        "score_distribution": distribution,
        "manual_validation": validation_records,
    }


def get_sensitivity_analysis(level: str = "city", delta: float = 0.1) -> Dict[str, Any]:
    """Perturb each weight by ±0.1 (9 scenarios including baseline) and measure top-3 stability."""
    df = get_clean_df()
    overall_pen = float(df["ActiveCustomers"].sum() / (df["HouseholdsThousands"].sum() * 1000.0) * 100.0)
    lvl = level.lower() if level.lower() in ("territory", "city", "state") else "city"

    all_areas = _build_level_df(df, lvl)
    under = all_areas[all_areas["penetration_pct"] < overall_pen].copy()

    baseline_df = _score_population(under, **{"w_hh": 0.4, "w_dem": 0.3, "w_room": 0.3, "w_comp": 0.2})
    base_ranks = baseline_df.set_index("id")["rank"]
    base_top3 = baseline_df.head(3)["id"].tolist()

    scenario_defs = [
        ("Baseline (0.4 / 0.3 / 0.3 / 0.2)", 0.4, 0.3, 0.3, 0.2),
        (f"Households +{delta:.1f}", round(0.4 + delta, 2), 0.3, 0.3, 0.2),
        (f"Households −{delta:.1f}", round(0.4 - delta, 2), 0.3, 0.3, 0.2),
        (f"Demand +{delta:.1f}", 0.4, round(0.3 + delta, 2), 0.3, 0.2),
        (f"Demand −{delta:.1f}", 0.4, round(0.3 - delta, 2), 0.3, 0.2),
        (f"Room to Grow +{delta:.1f}", 0.4, 0.3, round(0.3 + delta, 2), 0.2),
        (f"Room to Grow −{delta:.1f}", 0.4, 0.3, round(0.3 - delta, 2), 0.2),
        (f"Competition Penalty +{delta:.1f}", 0.4, 0.3, 0.3, round(0.2 + delta, 2)),
        (f"Competition Penalty −{delta:.1f}", 0.4, 0.3, 0.3, round(0.2 - delta, 2)),
    ]

    scenarios = []
    appearance_counts: Dict[str, int] = {}

    for label, wh, wd, wr, wc in scenario_defs:
        sc_df = _score_population(under, wh, wd, wr, wc)
        top3_ids = sc_df.head(3)["id"].tolist()
        for aid in top3_ids:
            appearance_counts[aid] = appearance_counts.get(aid, 0) + 1
        sc_ranks = sc_df.set_index("id")["rank"].reindex(base_ranks.index)
        corr = float(spearmanr(base_ranks, sc_ranks).statistic)
        overlap = len(set(top3_ids) & set(base_top3))
        scenarios.append(
            {
                "scenario": label,
                "weights": {"households": wh, "demand": wd, "room_to_grow": wr, "competitors": wc},
                "rank_1": sc_df.iloc[0]["area_label"],
                "rank_1_score": round(float(sc_df.iloc[0]["score"]), 3),
                "rank_2": sc_df.iloc[1]["area_label"] if len(sc_df) > 1 else None,
                "rank_2_score": round(float(sc_df.iloc[1]["score"]), 3) if len(sc_df) > 1 else None,
                "rank_3": sc_df.iloc[2]["area_label"] if len(sc_df) > 2 else None,
                "rank_3_score": round(float(sc_df.iloc[2]["score"]), 3) if len(sc_df) > 2 else None,
                "top3_overlap": overlap,
                "spearman_corr": round(corr, 4),
            }
        )

    stability = sorted(
        [
            {
                "id": k,
                "top3_appearances": v,
                "total_scenarios": len(scenarios),
                "stability_pct": round(v / len(scenarios) * 100.0, 1),
            }
            for k, v in appearance_counts.items()
        ],
        key=lambda x: (-x["top3_appearances"], x["id"]),
    )

    return {
        "level": lvl,
        "delta": delta,
        "baseline_top3": baseline_df.head(3)["area_label"].tolist(),
        "scenarios": scenarios,
        "top3_stability": stability,
    }
