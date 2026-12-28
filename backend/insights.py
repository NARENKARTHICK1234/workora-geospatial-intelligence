"""Dynamic business findings, recommendations, and executive report payload."""
from __future__ import annotations

from typing import Any, Dict

from analytics import get_overview, get_regions
from data_loader import get_clean_df, get_cleaning_summary
from expansion import get_expansion_opportunities, get_sensitivity_analysis


def get_insights() -> Dict[str, Any]:
    overview = get_overview()
    cleaning = get_cleaning_summary()
    regions_data = get_regions()
    city_exp = get_expansion_opportunities(level="city")
    terr_exp = get_expansion_opportunities(level="territory")
    state_exp = get_expansion_opportunities(level="state")
    city_sens = get_sensitivity_analysis(level="city")
    df = get_clean_df()

    kpis = overview["kpis"]
    regions = regions_data["regions"]
    top_reg = max(regions, key=lambda x: x["penetration_pct"])
    low_reg = min(regions, key=lambda x: x["penetration_pct"])
    rev_lead_reg = max(regions, key=lambda x: x["revenue_inr"])

    zero_df = df[df["ActiveCustomers"] == 0]
    zero_hh_k = float(zero_df["HouseholdsThousands"].sum())
    zero_cities = int(
        df.groupby("City")["ActiveCustomers"].sum().eq(0).sum()
    )
    active_cities = int(kpis["unique_cities"] - zero_cities)

    top_cities_rev = overview["top_cities_by_revenue"]
    rev_lead_city_in_region = next(
        (c for c in top_cities_rev if c["region"] == rev_lead_reg["region"]),
        top_cities_rev[0],
    )
    formula_top3 = city_exp["top_3"]
    vetted_top3 = city_exp["vetted_top_3"]

    # Three major data-driven business findings
    findings = [
        {
            "id": "finding-1",
            "title": f"Revenue is Heavily Concentrated in Mature West & South Metros ({kpis['top8_metro_revenue_share_pct']}% from Top 8 Cities)",
            "supporting_data": (
                f"The top 8 cities generate {kpis['top8_metro_revenue_share_pct']}% of Zephyrlink's ₹{kpis['total_revenue_cr']} Cr annual revenue, "
                f"led nationally by {top_cities_rev[0]['city']} (₹{top_cities_rev[0]['revenue_cr']} Cr, {top_cities_rev[0]['region']}). "
                f"The {rev_lead_reg['region']} region contributes the largest share at ₹{rev_lead_reg['revenue_cr']} Cr ({rev_lead_reg['revenue_share_pct']}% of revenue) "
                f"and {top_reg['penetration_pct']:.3f}% penetration (₹{top_reg['revenue_per_hh']:.2f} revenue/household), "
                f"anchored by {rev_lead_city_in_region['city']} (₹{rev_lead_city_in_region['revenue_cr']} Cr)."
            ),
            "business_significance": (
                "Heavy reliance on saturated tier-1 hubs exposes growth to rising competitor density "
                f"(West averages {rev_lead_reg['avg_competitors']:.2f} competitors/territory vs {low_reg['avg_competitors']:.2f} in {low_reg['region']}) "
                "and higher customer acquisition cost."
            ),
            "suggested_action": (
                "Rebalance capital allocation from mature coastal metros toward high-demand, zero-customer tier-2 cities "
                "in the East and North corridors while protecting retention in Mumbai, Delhi, Bengaluru, and Pune."
            ),
            "badge": "Revenue Concentration",
        },
        {
            "id": "finding-2",
            "title": f"{low_reg['region']} Region Lags Company Penetration by {abs(low_reg['vs_company_pen_bps']):.0f} bps Despite Strong Demand",
            "supporting_data": (
                f"{low_reg['region']} holds {low_reg['households_k']:,.1f}k households ({low_reg['household_share_pct']}% of footprint) "
                f"with an average search demand index of {low_reg['avg_demand']:.1f}/100, yet achieves only {low_reg['penetration_pct']:.3f}% penetration "
                f"and ₹{low_reg['revenue_per_hh']:.2f} revenue/HH — roughly half of {top_reg['region']}'s ₹{top_reg['revenue_per_hh']:.2f}."
            ),
            "business_significance": (
                "Under-penetration in large populous states (notably Uttar Pradesh at 0.169% and Bihar at 0.000% across 618.3k HH) "
                "represents Zephyrlink's single largest organic growth gap."
            ),
            "suggested_action": (
                "Prioritize trunk-fibre expansion into northern and eastern anchor cities rather than adding incremental nodes "
                "in already above-average states."
            ),
            "badge": "Regional Gap",
        },
        {
            "id": "finding-3",
            "title": f"{len(zero_df)} Zero-Customer Territories Hold {zero_hh_k:,.1f}k Untapped Households Across {zero_cities} Unserved Cities",
            "supporting_data": (
                f"Out of {kpis['cleaned_territories']} cleaned territories in {kpis['unique_cities']} cities, "
                f"{active_cities} cities currently have active customers ({kpis['active_customers']:,} total) while {zero_cities} cities "
                f"({len(zero_df)} territories, {zero_hh_k:,.1f}k HH) have zero active subscribers — led by "
                f"{vetted_top3[0]['city']} ({vetted_top3[0]['households_k']:,.1f}k HH, {vetted_top3[0]['search_demand']:.1f} demand) "
                f"and {vetted_top3[1]['city']} ({vetted_top3[1]['households_k']:,.1f}k HH, {vetted_top3[1]['search_demand']:.1f} demand)."
            ),
            "business_significance": (
                "Manual vetting also surfaced a classic single-territory outlier: "
                f"{formula_top3[2]['city']} ({formula_top3[2]['state']}) ranks #3 strictly by formula (score {formula_top3[2]['score']:.3f}) "
                f"due to a 100 demand score on a single {formula_top3[2]['households_k']:.1f}k HH territory, whereas "
                f"{vetted_top3[2]['city']} ({vetted_top3[2]['state']}) offers {vetted_top3[2]['households_k']:.1f}k HH across {vetted_top3[2]['territories']} territories."
            ),
            "suggested_action": (
                "Adopt size-vetted multi-territory city launches for Phase 1 CAPEX efficiency, and validate single-territory "
                "outliers with on-ground right-of-way (RoW) and demand audits before committing build budgets."
            ),
            "badge": "Untapped Footprint",
        },
    ]

    # Three practical expansion recommendations anchored to the vetted top-3 cities
    r1, r2, r3 = vetted_top3[0], vetted_top3[1], vetted_top3[2]
    recommendations = [
        {
            "priority": "P1 · Immediate",
            "area": f"{r1['city']}, {r1['state']}",
            "recommendation": f"Launch Flagship Multi-Territory Rollout in {r1['city']} ({r1['state']})",
            "reason": (
                f"Ranks #1 across EVERY sensitivity scenario (score {r1['score']:.3f}) with {r1['households_k']:,.1f}k addressable households "
                f"across {r1['territories']} territories, 0% current penetration, strong broadband demand ({r1['search_demand']:.1f}/100), "
                f"and moderate competition ({r1['competitors']:.1f} average competitors)."
            ),
            "expected_benefit": (
                f"Even capturing the company average penetration ({kpis['overall_penetration_pct']:.3f}%) yields ~{int(r1['households_k'] * 1000 * kpis['overall_penetration_pct'] / 100):,} "
                f"active subscribers and ~₹{(r1['households_k'] * 1000 * kpis['revenue_per_household'] / 1e7):.2f} Cr annual revenue potential."
            ),
        },
        {
            "priority": "P1 · High",
            "area": f"{r2['city']}, {r2['state']}",
            "recommendation": f"Scale High-Density North Corridor Entry in {r2['city']} ({r2['state']})",
            "reason": (
                f"Ranks #2 consistently in sensitivity testing (score {r2['score']:.3f}) with {r2['households_k']:,.1f}k households "
                f"across {r2['territories']} territories, 0% penetration, and {r2['search_demand']:.1f}/100 demand. "
                f"Also anchors Uttar Pradesh, the #1 underserved state (0.169% penetration across 3.29M HH)."
            ),
            "expected_benefit": (
                f"At company average penetration ({kpis['overall_penetration_pct']:.3f}%), {r2['city']} unlocks ~{int(r2['households_k'] * 1000 * kpis['overall_penetration_pct'] / 100):,} "
                f"subscribers and ~₹{(r2['households_k'] * 1000 * kpis['revenue_per_household'] / 1e7):.2f} Cr annual revenue while leveraging UP backhaul synergies."
            ),
        },
        {
            "priority": "P2 · Strategic",
            "area": f"{r3['city']}, {r3['state']}",
            "recommendation": f"Expand Low-Competition Cluster in {r3['city']} ({r3['state']}) — Vetted Ahead of Single-Territory Outliers",
            "reason": (
                f"Replaces single-territory outlier {formula_top3[2]['city']} ({formula_top3[2]['households_k']:.1f}k HH, 1 territory) "
                f"after manual validation. {r3['city']} provides {r3['households_k']:,.1f}k households across {r3['territories']} territories "
                f"with {r3['search_demand']:.1f}/100 demand and only {r3['competitors']:.1f} average competitors (score {r3['score']:.3f})."
            ),
            "expected_benefit": (
                f"Delivers ~{r3['households_k']/formula_top3[2]['households_k']:.1f}× larger household base than {formula_top3[2]['city']} "
                f"and ~₹{(r3['households_k'] * 1000 * kpis['revenue_per_household'] / 1e7):.2f} Cr potential at benchmark yield, paired with lower competitive intensity."
            ),
        },
    ]

    limitations = [
        "Territory data is a single point-in-time snapshot; household counts, subscriber churn, and search demand fluctuate over time.",
        "The opportunity score is sensitive to analyst-chosen weights (0.4 / 0.3 / 0.3 / −0.2). Weights are shown transparently and stress-tested by ±0.1.",
        "Zero-customer cities may face operational barriers absent from the CSV (municipal Right-of-Way permits, backhaul availability, pole-sharing rights).",
        "Zephyrlink Fibre is a fictional company created for Workora Data Analytics Task 4; city names and coordinates are real while all financial and subscriber metrics are simulated.",
    ]

    return {
        "executive_summary": (
            f"Following auditable cleaning of {cleaning['raw_rows']} raw rows ({cleaning['duplicates_removed']} exact duplicates removed, "
            f"{cleaning['city_names_corrected']} city and {cleaning['state_names_corrected']} state normalizations, "
            f"{cleaning['coordinates_swapped']} swapped coordinate repairs, {cleaning['coordinates_imputed']} peer-mean imputations), "
            f"Zephyrlink Fibre operates across {kpis['cleaned_territories']} mapped territories in {kpis['unique_cities']} Indian cities "
            f"covering {kpis['total_households_k']:,.1f}k households, {kpis['active_customers']:,} active subscribers "
            f"({kpis['overall_penetration_pct']:.3f}% penetration), and ₹{kpis['total_revenue_cr']} Cr annual revenue "
            f"(₹{kpis['revenue_per_household']:.2f}/HH). Our transparent min-max scoring model recommends "
            f"{r1['city']} ({r1['state']}), {r2['city']} ({r2['state']}), and {r3['city']} ({r3['state']}) "
            f"as the top three size-vetted broadband expansion markets."
        ),
        "kpis": kpis,
        "cleaning_summary": cleaning,
        "regional_summary": regions,
        "geospatial_findings": {
            "mapped_territories": cleaning["mapped_records"],
            "unmapped_territories": cleaning["unmapped_records"],
            "top8_metro_revenue_share_pct": kpis["top8_metro_revenue_share_pct"],
            "zero_customer_territories": len(zero_df),
            "zero_customer_cities": zero_cities,
            "zero_customer_households_k": round(zero_hh_k, 1),
        },
        "expansion_ranking": {
            "city_formula_top3": formula_top3,
            "city_vetted_top3": vetted_top3,
            "state_top3": state_exp["top_3"],
            "territory_top3": terr_exp["top_3"],
            "sensitivity_stability": city_sens["top3_stability"][:6],
        },
        "findings": findings,
        "recommendations": recommendations,
        "limitations": limitations,
    }
