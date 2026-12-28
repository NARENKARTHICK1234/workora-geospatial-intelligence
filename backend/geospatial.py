"""Geospatial data formatting and interactive map layer helpers."""
from __future__ import annotations

from typing import Any, Dict, List, Optional

import pandas as pd

from analytics import _aggregate_group, compute_overall_metrics, filter_df
from data_loader import get_clean_df

try:
    import folium
    HAS_FOLIUM = True
except ImportError:
    folium = None
    HAS_FOLIUM = False


def get_geospatial_data(
    region: Optional[str] = None,
    state: Optional[str] = None,
    city: Optional[str] = None,
    min_pen: Optional[float] = None,
    max_pen: Optional[float] = None,
    min_rev: Optional[float] = None,
    max_rev: Optional[float] = None,
    underserved_only: bool = False,
) -> Dict[str, Any]:
    full_df = get_clean_df()
    overall_pen = float(
        full_df["ActiveCustomers"].sum() / (full_df["HouseholdsThousands"].sum() * 1000.0) * 100.0
    )

    filtered = filter_df(
        full_df,
        region=region,
        state=state,
        city=city,
        min_pen=min_pen,
        max_pen=max_pen,
        min_rev=min_rev,
        max_rev=max_rev,
        underserved_only=underserved_only,
        overall_pen=overall_pen,
    )

    mapped = filtered[filtered["IsMapped"]].copy()
    unmapped = filtered[~filtered["IsMapped"]].copy()

    markers: List[Dict[str, Any]] = []
    for _, r in mapped.iterrows():
        pen = float(r["PenetrationPct"])
        is_underserved = pen < overall_pen
        markers.append(
            {
                "territory_id": r["TerritoryID"],
                "city": r["City"],
                "state": r["State"],
                "region": r["Region"],
                "postal_code": r["PostalCodeClean"],
                "postal_status": r["PostalStatus"],
                "coord_status": r["CoordStatus"],
                "lat": round(float(r["Latitude"]), 5),
                "lon": round(float(r["Longitude"]), 5),
                "households_k": round(float(r["HouseholdsThousands"]), 1),
                "active_customers": int(r["ActiveCustomers"]),
                "penetration_pct": round(pen, 3),
                "annual_revenue_inr": round(float(r["AnnualRevenueINR"]), 0),
                "annual_revenue_cr": round(float(r["AnnualRevenueCr"]), 3),
                "revenue_per_hh": round(float(r["RevenuePerHH"]), 2),
                "competitors": int(r["CompetitorsPresent"]),
                "search_demand": int(r["SearchDemandIndex"]),
                "avg_income_index": round(float(r["AvgIncomeIndex"]), 2),
                "is_underserved": is_underserved,
                "is_zero_customer": int(r["ActiveCustomers"]) == 0,
            }
        )

    # State bubble summaries for choropleth-style macro view
    state_df = _aggregate_group(mapped, ["State", "Region"]) if len(mapped) else pd.DataFrame()
    state_bubbles = [
        {
            "state": r["State"],
            "region": r["Region"],
            "territories": int(r["territories"]),
            "households_k": round(float(r["households_k"]), 1),
            "customers": int(r["customers"]),
            "revenue_cr": round(float(r["revenue_cr"]), 2),
            "penetration_pct": round(float(r["penetration_pct"]), 3),
            "lat": round(float(r["lat"]), 4),
            "lon": round(float(r["lon"]), 4),
            "is_underserved": float(r["penetration_pct"]) < overall_pen,
        }
        for _, r in state_df.iterrows()
    ]

    # City bubble summaries
    city_df = _aggregate_group(mapped, ["City", "State", "Region"]) if len(mapped) else pd.DataFrame()
    city_bubbles = [
        {
            "city": r["City"],
            "state": r["State"],
            "region": r["Region"],
            "territories": int(r["territories"]),
            "households_k": round(float(r["households_k"]), 1),
            "customers": int(r["customers"]),
            "revenue_cr": round(float(r["revenue_cr"]), 2),
            "penetration_pct": round(float(r["penetration_pct"]), 3),
            "avg_demand": round(float(r["avg_demand"]), 1),
            "avg_competitors": round(float(r["avg_competitors"]), 1),
            "lat": round(float(r["lat"]), 4),
            "lon": round(float(r["lon"]), 4),
            "is_underserved": float(r["penetration_pct"]) < overall_pen,
        }
        for _, r in city_df.iterrows()
    ]

    rev_min = float(full_df["AnnualRevenueINR"].min())
    rev_max = float(full_df["AnnualRevenueINR"].max())
    pen_min = float(full_df["PenetrationPct"].min())
    pen_max = float(full_df["PenetrationPct"].max())

    return {
        "company_overall_penetration_pct": round(overall_pen, 4),
        "summary": compute_overall_metrics(filtered),
        "mapped_count": int(len(mapped)),
        "unmapped_count": int(len(unmapped)),
        "underserved_count": int(sum(1 for m in markers if m["is_underserved"])),
        "zero_customer_count": int(sum(1 for m in markers if m["is_zero_customer"])),
        "markers": markers,
        "city_bubbles": city_bubbles,
        "state_bubbles": state_bubbles,
        "bounds": {
            "center": [22.5, 79.0],
            "default_zoom": 5,
            "lat_range": [float(mapped["Latitude"].min()), float(mapped["Latitude"].max())] if len(mapped) else [6.0, 37.0],
            "lon_range": [float(mapped["Longitude"].min()), float(mapped["Longitude"].max())] if len(mapped) else [68.0, 98.0],
        },
        "filter_options": {
            "regions": sorted(full_df["Region"].dropna().unique().tolist()),
            "states": sorted(full_df["State"].dropna().unique().tolist()),
            "cities": sorted(full_df["City"].dropna().unique().tolist()),
            "pen_bounds": [round(pen_min, 3), round(pen_max, 3)],
            "rev_bounds": [round(rev_min, 0), round(rev_max, 0)],
        },
        "folium_available": HAS_FOLIUM,
    }


def build_geojson(markers: List[Dict[str, Any]]) -> Dict[str, Any]:
    """Convert cleaned territory markers into a valid GeoJSON FeatureCollection."""
    features = []
    for m in markers:
        features.append(
            {
                "type": "Feature",
                "geometry": {"type": "Point", "coordinates": [m["lon"], m["lat"]]},
                "properties": {k: v for k, v in m.items() if k not in ("lat", "lon")},
            }
        )
    return {"type": "FeatureCollection", "features": features}
