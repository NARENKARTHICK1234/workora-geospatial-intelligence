"""Core aggregation and analytical functions for Zephyrlink GeoIntelligence.

CRITICAL RULE: Always aggregate sums FIRST, then compute penetration and revenue per household
from aggregated totals. Never average territory-level penetration percentages.
"""
from __future__ import annotations

from typing import Any, Dict, List, Optional

import numpy as np
import pandas as pd

from data_loader import get_clean_df, get_cleaning_summary

PENETRATION_TIERS = {
    "zero": "Zero Customers",
    "low": "Low (< 0.15%)",
    "medium": "Medium (0.15% – 0.30%)",
    "high": "High (≥ 0.30%)",
}


def compute_overall_metrics(df: pd.DataFrame) -> Dict[str, Any]:
    """Compute exact company-wide aggregated metrics from a territory DataFrame."""
    total_hh_k = float(df["HouseholdsThousands"].sum())
    total_hh = total_hh_k * 1000.0
    total_customers = int(df["ActiveCustomers"].sum())
    total_revenue_inr = float(df["AnnualRevenueINR"].sum())
    overall_pen = (total_customers / total_hh * 100.0) if total_hh > 0 else 0.0
    rev_per_hh = (total_revenue_inr / total_hh) if total_hh > 0 else 0.0
    arpu = (total_revenue_inr / total_customers) if total_customers > 0 else 0.0

    return {
        "territories": int(len(df)),
        "unique_cities": int(df["City"].nunique()),
        "unique_states": int(df["State"].nunique()),
        "unique_regions": int(df["Region"].nunique()),
        "total_households_k": round(total_hh_k, 1),
        "total_households": int(round(total_hh)),
        "active_customers": total_customers,
        "overall_penetration_pct": round(overall_pen, 4),
        "total_revenue_inr": round(total_revenue_inr, 0),
        "total_revenue_cr": round(total_revenue_inr / 1e7, 2),
        "revenue_per_household": round(rev_per_hh, 2),
        "avg_revenue_per_customer": round(arpu, 2),
        "avg_search_demand": round(float(df["SearchDemandIndex"].mean()), 2) if len(df) else 0.0,
        "avg_competitors": round(float(df["CompetitorsPresent"].mean()), 2) if len(df) else 0.0,
        "avg_income_index": round(float(df["AvgIncomeIndex"].mean()), 3) if len(df) else 0.0,
        "zero_customer_territories": int((df["ActiveCustomers"] == 0).sum()),
    }


def _aggregate_group(df: pd.DataFrame, group_cols: List[str]) -> pd.DataFrame:
    agg = df.groupby(group_cols, as_index=False).agg(
        territories=("TerritoryID", "count"),
        households_k=("HouseholdsThousands", "sum"),
        customers=("ActiveCustomers", "sum"),
        revenue_inr=("AnnualRevenueINR", "sum"),
        avg_demand=("SearchDemandIndex", "mean"),
        avg_competitors=("CompetitorsPresent", "mean"),
        avg_income=("AvgIncomeIndex", "mean"),
        zero_cust_territories=("ActiveCustomers", lambda s: int((s == 0).sum())),
        lat=("Latitude", "mean"),
        lon=("Longitude", "mean"),
    )
    agg["households"] = agg["households_k"] * 1000.0
    agg["penetration_pct"] = np.where(
        agg["households"] > 0, (agg["customers"] / agg["households"]) * 100.0, 0.0
    )
    agg["revenue_per_hh"] = np.where(
        agg["households"] > 0, agg["revenue_inr"] / agg["households"], 0.0
    )
    agg["revenue_cr"] = agg["revenue_inr"] / 1e7
    return agg


def filter_df(
    df: pd.DataFrame,
    region: Optional[str] = None,
    state: Optional[str] = None,
    city: Optional[str] = None,
    search: Optional[str] = None,
    min_pen: Optional[float] = None,
    max_pen: Optional[float] = None,
    min_rev: Optional[float] = None,
    max_rev: Optional[float] = None,
    underserved_only: bool = False,
    zero_only: bool = False,
    overall_pen: Optional[float] = None,
) -> pd.DataFrame:
    res = df.copy()
    if region and region.lower() != "all":
        res = res[res["Region"].str.lower() == region.lower()]
    if state and state.lower() != "all":
        res = res[res["State"].str.lower() == state.lower()]
    if city and city.lower() != "all":
        res = res[res["City"].str.lower() == city.lower()]
    if search and search.strip():
        q = search.strip().lower()
        mask = (
            res["TerritoryID"].str.lower().str.contains(q, regex=False)
            | res["City"].str.lower().str.contains(q, regex=False)
            | res["State"].str.lower().str.contains(q, regex=False)
            | res["PostalCodeClean"].fillna("").str.contains(q, regex=False)
        )
        res = res[mask]
    if min_pen is not None:
        res = res[res["PenetrationPct"] >= min_pen]
    if max_pen is not None:
        res = res[res["PenetrationPct"] <= max_pen]
    if min_rev is not None:
        res = res[res["AnnualRevenueINR"] >= min_rev]
    if max_rev is not None:
        res = res[res["AnnualRevenueINR"] <= max_rev]
    if underserved_only:
        threshold = overall_pen if overall_pen is not None else float(
            df["ActiveCustomers"].sum() / (df["HouseholdsThousands"].sum() * 1000.0) * 100.0
        )
        res = res[res["PenetrationPct"] < threshold]
    if zero_only:
        res = res[res["ActiveCustomers"] == 0]
    return res


def get_overview() -> Dict[str, Any]:
    df = get_clean_df()
    cleaning = get_cleaning_summary()
    overall = compute_overall_metrics(df)

    # Region breakdown
    reg_df = _aggregate_group(df, ["Region"]).sort_values("revenue_inr", ascending=False)
    total_rev = overall["total_revenue_inr"]
    total_hh = overall["total_households_k"]
    total_cust = overall["active_customers"]

    regions = []
    for _, r in reg_df.iterrows():
        regions.append(
            {
                "region": r["Region"],
                "territories": int(r["territories"]),
                "households_k": round(float(r["households_k"]), 1),
                "customers": int(r["customers"]),
                "revenue_inr": round(float(r["revenue_inr"]), 0),
                "revenue_cr": round(float(r["revenue_cr"]), 2),
                "penetration_pct": round(float(r["penetration_pct"]), 3),
                "revenue_per_hh": round(float(r["revenue_per_hh"]), 2),
                "avg_demand": round(float(r["avg_demand"]), 2),
                "avg_competitors": round(float(r["avg_competitors"]), 2),
                "revenue_share_pct": round(float(r["revenue_inr"]) / total_rev * 100.0, 2) if total_rev else 0.0,
                "household_share_pct": round(float(r["households_k"]) / total_hh * 100.0, 2) if total_hh else 0.0,
                "customer_share_pct": round(float(r["customers"]) / total_cust * 100.0, 2) if total_cust else 0.0,
            }
        )

    # Customers by state (top 15)
    st_df = _aggregate_group(df, ["State", "Region"]).sort_values("customers", ascending=False)
    customers_by_state = [
        {
            "state": r["State"],
            "region": r["Region"],
            "customers": int(r["customers"]),
            "households_k": round(float(r["households_k"]), 1),
            "revenue_cr": round(float(r["revenue_cr"]), 2),
            "penetration_pct": round(float(r["penetration_pct"]), 3),
        }
        for _, r in st_df.head(15).iterrows()
    ]

    # Top 10 cities by revenue
    city_df = _aggregate_group(df, ["City", "State", "Region"]).sort_values("revenue_inr", ascending=False)
    top_cities = [
        {
            "city": r["City"],
            "state": r["State"],
            "region": r["Region"],
            "territories": int(r["territories"]),
            "households_k": round(float(r["households_k"]), 1),
            "customers": int(r["customers"]),
            "revenue_inr": round(float(r["revenue_inr"]), 0),
            "revenue_cr": round(float(r["revenue_cr"]), 2),
            "penetration_pct": round(float(r["penetration_pct"]), 3),
            "revenue_per_hh": round(float(r["revenue_per_hh"]), 2),
            "lat": round(float(r["lat"]), 4),
            "lon": round(float(r["lon"]), 4),
        }
        for _, r in city_df.head(10).iterrows()
    ]

    top8_share = (
        float(city_df.head(8)["revenue_inr"].sum()) / total_rev * 100.0 if total_rev else 0.0
    )

    # Lightweight India point cloud for 3D overview map
    city_points = [
        {
            "city": r["City"],
            "state": r["State"],
            "region": r["Region"],
            "lat": round(float(r["lat"]), 4),
            "lon": round(float(r["lon"]), 4),
            "households_k": round(float(r["households_k"]), 1),
            "customers": int(r["customers"]),
            "revenue_cr": round(float(r["revenue_cr"]), 2),
            "penetration_pct": round(float(r["penetration_pct"]), 3),
        }
        for _, r in city_df.iterrows()
    ]

    return {
        "kpis": {
            "total_raw_records": cleaning["raw_rows"],
            "duplicates_removed": cleaning["duplicates_removed"],
            "cleaned_territories": overall["territories"],
            "unique_cities": overall["unique_cities"],
            "unique_states": overall["unique_states"],
            "unique_regions": overall["unique_regions"],
            "total_households_k": overall["total_households_k"],
            "total_households": overall["total_households"],
            "active_customers": overall["active_customers"],
            "overall_penetration_pct": overall["overall_penetration_pct"],
            "total_revenue_inr": overall["total_revenue_inr"],
            "total_revenue_cr": overall["total_revenue_cr"],
            "revenue_per_household": overall["revenue_per_household"],
            "avg_revenue_per_customer": overall["avg_revenue_per_customer"],
            "avg_search_demand": overall["avg_search_demand"],
            "avg_competitors": overall["avg_competitors"],
            "zero_customer_territories": overall["zero_customer_territories"],
            "top8_metro_revenue_share_pct": round(top8_share, 1),
            "mapped_records": cleaning["mapped_records"],
        },
        "regions": regions,
        "customers_by_state": customers_by_state,
        "top_cities_by_revenue": top_cities,
        "city_points": city_points,
        "footprint_summary": {
            "cities_with_active_service": int((city_df["customers"] > 0).sum()),
            "cities_with_zero_customers": int((city_df["customers"] == 0).sum()),
            "states_with_active_service": int((st_df["customers"] > 0).sum()),
            "states_with_zero_customers": int((st_df["customers"] == 0).sum()),
            "leading_region_revenue": regions[0]["region"] if regions else None,
            "lowest_penetration_region": min(regions, key=lambda x: x["penetration_pct"])["region"]
            if regions
            else None,
            "highest_penetration_region": max(regions, key=lambda x: x["penetration_pct"])["region"]
            if regions
            else None,
        },
    }


def serialize_territory(r: pd.Series) -> Dict[str, Any]:
    return {
        "territory_id": r["TerritoryID"],
        "city": r["City"],
        "state": r["State"],
        "region": r["Region"],
        "postal_code": r["PostalCodeClean"],
        "raw_postal_code": None if pd.isna(r["RawPostalCode"]) else str(r["RawPostalCode"]),
        "postal_zone": r["PostalZone"],
        "postal_status": r["PostalStatus"],
        "latitude": round(float(r["Latitude"]), 4) if pd.notna(r["Latitude"]) else None,
        "longitude": round(float(r["Longitude"]), 4) if pd.notna(r["Longitude"]) else None,
        "coord_status": r["CoordStatus"],
        "is_mapped": bool(r["IsMapped"]),
        "households_k": round(float(r["HouseholdsThousands"]), 1),
        "active_customers": int(r["ActiveCustomers"]),
        "penetration_pct": round(float(r["PenetrationPct"]), 3),
        "annual_revenue_inr": round(float(r["AnnualRevenueINR"]), 0),
        "annual_revenue_cr": round(float(r["AnnualRevenueCr"]), 3),
        "revenue_per_hh": round(float(r["RevenuePerHH"]), 2),
        "competitors": int(r["CompetitorsPresent"]),
        "search_demand": int(r["SearchDemandIndex"]),
        "avg_income_index": round(float(r["AvgIncomeIndex"]), 2),
    }


def get_territories(
    region: Optional[str] = None,
    state: Optional[str] = None,
    city: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: str = "annual_revenue_inr",
    sort_dir: str = "desc",
    page: int = 1,
    page_size: int = 20,
    min_pen: Optional[float] = None,
    max_pen: Optional[float] = None,
    min_rev: Optional[float] = None,
    max_rev: Optional[float] = None,
    underserved_only: bool = False,
    zero_only: bool = False,
) -> Dict[str, Any]:
    df = get_clean_df()
    overall_pen = float(df["ActiveCustomers"].sum() / (df["HouseholdsThousands"].sum() * 1000.0) * 100.0)

    filtered = filter_df(
        df,
        region=region,
        state=state,
        city=city,
        search=search,
        min_pen=min_pen,
        max_pen=max_pen,
        min_rev=min_rev,
        max_rev=max_rev,
        underserved_only=underserved_only,
        zero_only=zero_only,
        overall_pen=overall_pen,
    )

    sort_map = {
        "territory_id": "TerritoryID",
        "city": "City",
        "state": "State",
        "region": "Region",
        "households_k": "HouseholdsThousands",
        "households": "HouseholdsThousands",
        "active_customers": "ActiveCustomers",
        "customers": "ActiveCustomers",
        "annual_revenue_inr": "AnnualRevenueINR",
        "revenue": "AnnualRevenueINR",
        "penetration_pct": "PenetrationPct",
        "penetration": "PenetrationPct",
        "competitors": "CompetitorsPresent",
        "search_demand": "SearchDemandIndex",
        "avg_income_index": "AvgIncomeIndex",
        "revenue_per_hh": "RevenuePerHH",
    }
    col = sort_map.get(sort_by.lower(), "AnnualRevenueINR")
    ascending = sort_dir.lower() == "asc"
    filtered_sorted = filtered.sort_values(col, ascending=ascending)

    total = int(len(filtered_sorted))
    page = max(1, page)
    page_size = max(1, min(500, page_size))
    start = (page - 1) * page_size
    end = start + page_size
    page_rows = [serialize_territory(r) for _, r in filtered_sorted.iloc[start:end].iterrows()]

    # Top performers in filtered slice for mini-charts
    top_by_rev = [serialize_territory(r) for _, r in filtered.sort_values("AnnualRevenueINR", ascending=False).head(12).iterrows()]
    top_by_hh = [serialize_territory(r) for _, r in filtered.sort_values("HouseholdsThousands", ascending=False).head(12).iterrows()]

    return {
        "items": page_rows,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": max(1, int(np.ceil(total / page_size))),
        "summary": compute_overall_metrics(filtered),
        "charts": {
            "top_by_revenue": top_by_rev,
            "top_by_households": top_by_hh,
        },
        "filter_options": {
            "regions": sorted(df["Region"].dropna().unique().tolist()),
            "states": sorted(df["State"].dropna().unique().tolist()),
            "cities": sorted(df["City"].dropna().unique().tolist()),
        },
    }


def get_regions() -> Dict[str, Any]:
    df = get_clean_df()
    overall = compute_overall_metrics(df)
    reg_df = _aggregate_group(df, ["Region"]).sort_values("penetration_pct", ascending=True)

    region_states = df.groupby("Region")["State"].apply(lambda s: sorted(s.unique().tolist())).to_dict()
    region_cities = df.groupby("Region")["City"].nunique().to_dict()

    items = []
    for _, r in reg_df.iterrows():
        reg = r["Region"]
        items.append(
            {
                "region": reg,
                "states": region_states.get(reg, []),
                "state_count": len(region_states.get(reg, [])),
                "city_count": int(region_cities.get(reg, 0)),
                "territories": int(r["territories"]),
                "zero_customer_territories": int(r["zero_cust_territories"]),
                "households_k": round(float(r["households_k"]), 1),
                "customers": int(r["customers"]),
                "revenue_inr": round(float(r["revenue_inr"]), 0),
                "revenue_cr": round(float(r["revenue_cr"]), 2),
                "penetration_pct": round(float(r["penetration_pct"]), 3),
                "revenue_per_hh": round(float(r["revenue_per_hh"]), 2),
                "avg_demand": round(float(r["avg_demand"]), 2),
                "avg_competitors": round(float(r["avg_competitors"]), 2),
                "avg_income": round(float(r["avg_income"]), 3),
                "vs_company_pen_bps": round((float(r["penetration_pct"]) - overall["overall_penetration_pct"]) * 100.0, 2),
                "revenue_share_pct": round(float(r["revenue_inr"]) / overall["total_revenue_inr"] * 100.0, 2),
                "household_share_pct": round(float(r["households_k"]) / overall["total_households_k"] * 100.0, 2),
                "customer_share_pct": round(float(r["customers"]) / overall["active_customers"] * 100.0, 2),
            }
        )

    return {
        "overall": overall,
        "regions": items,
        "methodology": "Penetration = Sum(ActiveCustomers) / (Sum(HouseholdsThousands) × 1,000) × 100. Revenue per HH = Sum(AnnualRevenueINR) / (Sum(HouseholdsThousands) × 1,000).",
    }


def get_states(region: Optional[str] = None) -> Dict[str, Any]:
    df = get_clean_df()
    if region and region.lower() != "all":
        df = df[df["Region"].str.lower() == region.lower()]
    st_df = _aggregate_group(df, ["State", "Region"]).sort_values("revenue_inr", ascending=False)
    cities_per_state = df.groupby("State")["City"].nunique().to_dict()

    items = [
        {
            "state": r["State"],
            "region": r["Region"],
            "city_count": int(cities_per_state.get(r["State"], 0)),
            "territories": int(r["territories"]),
            "zero_customer_territories": int(r["zero_cust_territories"]),
            "households_k": round(float(r["households_k"]), 1),
            "customers": int(r["customers"]),
            "revenue_inr": round(float(r["revenue_inr"]), 0),
            "revenue_cr": round(float(r["revenue_cr"]), 2),
            "penetration_pct": round(float(r["penetration_pct"]), 3),
            "revenue_per_hh": round(float(r["revenue_per_hh"]), 2),
            "avg_demand": round(float(r["avg_demand"]), 2),
            "avg_competitors": round(float(r["avg_competitors"]), 2),
            "avg_income": round(float(r["avg_income"]), 3),
            "lat": round(float(r["lat"]), 4),
            "lon": round(float(r["lon"]), 4),
        }
        for _, r in st_df.iterrows()
    ]
    return {"states": items, "total": len(items), "overall": compute_overall_metrics(df)}


def get_cities(region: Optional[str] = None, state: Optional[str] = None) -> Dict[str, Any]:
    df = get_clean_df()
    if region and region.lower() != "all":
        df = df[df["Region"].str.lower() == region.lower()]
    if state and state.lower() != "all":
        df = df[df["State"].str.lower() == state.lower()]
    c_df = _aggregate_group(df, ["City", "State", "Region"]).sort_values("revenue_inr", ascending=False)

    items = [
        {
            "city": r["City"],
            "state": r["State"],
            "region": r["Region"],
            "territories": int(r["territories"]),
            "zero_customer_territories": int(r["zero_cust_territories"]),
            "households_k": round(float(r["households_k"]), 1),
            "customers": int(r["customers"]),
            "revenue_inr": round(float(r["revenue_inr"]), 0),
            "revenue_cr": round(float(r["revenue_cr"]), 2),
            "penetration_pct": round(float(r["penetration_pct"]), 3),
            "revenue_per_hh": round(float(r["revenue_per_hh"]), 2),
            "avg_demand": round(float(r["avg_demand"]), 2),
            "avg_competitors": round(float(r["avg_competitors"]), 2),
            "avg_income": round(float(r["avg_income"]), 3),
            "lat": round(float(r["lat"]), 4),
            "lon": round(float(r["lon"]), 4),
        }
        for _, r in c_df.iterrows()
    ]
    return {"cities": items, "total": len(items), "overall": compute_overall_metrics(df)}


def get_penetration(
    region: Optional[str] = None,
    state: Optional[str] = None,
    city: Optional[str] = None,
) -> Dict[str, Any]:
    full_df = get_clean_df()
    company_overall_pen = float(
        full_df["ActiveCustomers"].sum() / (full_df["HouseholdsThousands"].sum() * 1000.0) * 100.0
    )

    df = filter_df(full_df, region=region, state=state, city=city)
    overall = compute_overall_metrics(df)

    # Tier breakdown across territories
    def classify(p: float) -> str:
        if p == 0:
            return "Zero Customers"
        if p < 0.15:
            return "Low (<0.15%)"
        if p < 0.30:
            return "Medium (0.15–0.30%)"
        return "High (≥0.30%)"

    tier_order = ["Zero Customers", "Low (<0.15%)", "Medium (0.15–0.30%)", "High (≥0.30%)"]
    tiers_series = df["PenetrationPct"].apply(classify)
    tier_counts = [
        {
            "tier": t,
            "territories": int((tiers_series == t).sum()),
            "households_k": round(float(df.loc[tiers_series == t, "HouseholdsThousands"].sum()), 1),
            "customers": int(df.loc[tiers_series == t, "ActiveCustomers"].sum()),
        }
        for t in tier_order
    ]

    # Distribution histogram bins (0%, 0-0.1, 0.1-0.2, 0.2-0.3, 0.3-0.4, 0.4+)
    bin_defs = [
        ("0%", lambda s: s == 0),
        ("0.01–0.10%", lambda s: (s > 0) & (s < 0.10)),
        ("0.10–0.20%", lambda s: (s >= 0.10) & (s < 0.20)),
        ("0.20–0.30%", lambda s: (s >= 0.20) & (s < 0.30)),
        ("0.30–0.40%", lambda s: (s >= 0.30) & (s < 0.40)),
        ("≥0.40%", lambda s: s >= 0.40),
    ]
    histogram = [
        {
            "bucket": label,
            "count": int(fn(df["PenetrationPct"]).sum()),
            "households_k": round(float(df.loc[fn(df["PenetrationPct"]), "HouseholdsThousands"].sum()), 1),
        }
        for label, fn in bin_defs
    ]

    # City-level aggregations
    city_df = _aggregate_group(df, ["City", "State", "Region"])
    top_10_highest = [
        {
            "city": r["City"],
            "state": r["State"],
            "region": r["Region"],
            "territories": int(r["territories"]),
            "households_k": round(float(r["households_k"]), 1),
            "customers": int(r["customers"]),
            "penetration_pct": round(float(r["penetration_pct"]), 3),
            "revenue_per_hh": round(float(r["revenue_per_hh"]), 2),
        }
        for _, r in city_df.sort_values(["penetration_pct", "customers"], ascending=[False, False]).head(10).iterrows()
    ]
    # Lowest penetration cities (sorted by penetration asc, then households desc so major untapped cities appear clearly)
    top_10_lowest = [
        {
            "city": r["City"],
            "state": r["State"],
            "region": r["Region"],
            "territories": int(r["territories"]),
            "households_k": round(float(r["households_k"]), 1),
            "customers": int(r["customers"]),
            "penetration_pct": round(float(r["penetration_pct"]), 3),
            "avg_demand": round(float(r["avg_demand"]), 1),
            "avg_competitors": round(float(r["avg_competitors"]), 1),
        }
        for _, r in city_df.sort_values(["penetration_pct", "households_k"], ascending=[True, False]).head(10).iterrows()
    ]

    # High household but low penetration territories (HH >= median and pen < overall company pen)
    median_hh = float(full_df["HouseholdsThousands"].median())
    high_hh_low_pen = df[
        (df["HouseholdsThousands"] >= median_hh) & (df["PenetrationPct"] < company_overall_pen)
    ].sort_values(["HouseholdsThousands", "PenetrationPct"], ascending=[False, True])

    zero_df = df[df["ActiveCustomers"] == 0].sort_values("HouseholdsThousands", ascending=False)
    zero_cities_df = city_df[city_df["customers"] == 0].sort_values("households_k", ascending=False)

    scatter = [
        {
            "territory_id": r["TerritoryID"],
            "city": r["City"],
            "state": r["State"],
            "region": r["Region"],
            "households_k": round(float(r["HouseholdsThousands"]), 1),
            "customers": int(r["ActiveCustomers"]),
            "penetration_pct": round(float(r["PenetrationPct"]), 3),
            "revenue_per_hh": round(float(r["RevenuePerHH"]), 2),
            "demand": int(r["SearchDemandIndex"]),
            "tier": classify(float(r["PenetrationPct"])),
        }
        for _, r in df.iterrows()
    ]

    return {
        "company_overall_penetration_pct": round(company_overall_pen, 4),
        "overall": overall,
        "median_household_k": round(median_hh, 1),
        "tiers": tier_counts,
        "histogram": histogram,
        "top_10_highest_cities": top_10_highest,
        "top_10_lowest_cities": top_10_lowest,
        "scatter": scatter,
        "zero_customer_summary": {
            "territories": int(len(zero_df)),
            "cities": int(len(zero_cities_df)),
            "households_k": round(float(zero_df["HouseholdsThousands"].sum()), 1),
            "avg_demand": round(float(zero_df["SearchDemandIndex"].mean()), 2) if len(zero_df) else 0.0,
            "avg_competitors": round(float(zero_df["CompetitorsPresent"].mean()), 2) if len(zero_df) else 0.0,
            "top_territories": [serialize_territory(r) for _, r in zero_df.head(15).iterrows()],
            "top_cities": [
                {
                    "city": r["City"],
                    "state": r["State"],
                    "region": r["Region"],
                    "territories": int(r["territories"]),
                    "households_k": round(float(r["households_k"]), 1),
                    "avg_demand": round(float(r["avg_demand"]), 1),
                    "avg_competitors": round(float(r["avg_competitors"]), 1),
                }
                for _, r in zero_cities_df.head(12).iterrows()
            ],
        },
        "high_hh_low_pen_count": int(len(high_hh_low_pen)),
        "high_hh_low_pen_territories": [serialize_territory(r) for _, r in high_hh_low_pen.head(15).iterrows()],
        "filter_options": {
            "regions": sorted(full_df["Region"].dropna().unique().tolist()),
            "states": sorted(full_df["State"].dropna().unique().tolist()),
            "cities": sorted(full_df["City"].dropna().unique().tolist()),
        },
    }
