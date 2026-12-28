"""Flask API server for Zephyrlink GeoIntelligence."""
from __future__ import annotations

import io
from typing import Optional

import pandas as pd
from flask import Flask, Response, jsonify, request, send_file
from flask_cors import CORS

from analytics import (
    get_cities,
    get_overview,
    get_penetration,
    get_regions,
    get_states,
    get_territories,
    filter_df,
)
from data_loader import get_clean_df, get_cleaning_summary
from expansion import get_expansion_opportunities, get_sensitivity_analysis
from geospatial import build_geojson, get_geospatial_data
from insights import get_insights
from report_generator import generate_pdf_report

app = Flask(__name__)
CORS(app)


def _float_arg(name: str) -> Optional[float]:
    val = request.args.get(name)
    if val is None or val == "":
        return None
    try:
        return float(val)
    except ValueError:
        return None


def _int_arg(name: str, default: int) -> int:
    val = request.args.get(name)
    if val is None or val == "":
        return default
    try:
        return int(val)
    except ValueError:
        return default


def _bool_arg(name: str) -> bool:
    return request.args.get(name, "").lower() in ("1", "true", "yes")


@app.errorhandler(ValueError)
def handle_value_error(err):
    return jsonify({"error": str(err)}), 400


@app.errorhandler(FileNotFoundError)
def handle_file_not_found(err):
    return jsonify({"error": str(err)}), 404


@app.errorhandler(Exception)
def handle_unexpected_error(err):
    return jsonify({"error": f"Internal server error: {err}"}), 500


@app.get("/api/health")
def health():
    return jsonify({"status": "ok", "service": "zephyrlink-geointelligence-api"})


@app.get("/api/overview")
def api_overview():
    return jsonify(get_overview())


@app.get("/api/cleaning-summary")
def api_cleaning_summary():
    return jsonify(get_cleaning_summary())


@app.get("/api/territories")
def api_territories():
    data = get_territories(
        region=request.args.get("region"),
        state=request.args.get("state"),
        city=request.args.get("city"),
        search=request.args.get("search"),
        sort_by=request.args.get("sort_by", "annual_revenue_inr"),
        sort_dir=request.args.get("sort_dir", "desc"),
        page=_int_arg("page", 1),
        page_size=_int_arg("page_size", 20),
        min_pen=_float_arg("min_pen"),
        max_pen=_float_arg("max_pen"),
        min_rev=_float_arg("min_rev"),
        max_rev=_float_arg("max_rev"),
        underserved_only=_bool_arg("underserved_only"),
        zero_only=_bool_arg("zero_only"),
    )
    return jsonify(data)


@app.get("/api/regions")
def api_regions():
    return jsonify(get_regions())


@app.get("/api/states")
def api_states():
    return jsonify(get_states(region=request.args.get("region")))


@app.get("/api/cities")
def api_cities():
    return jsonify(get_cities(region=request.args.get("region"), state=request.args.get("state")))


@app.get("/api/penetration")
def api_penetration():
    return jsonify(
        get_penetration(
            region=request.args.get("region"),
            state=request.args.get("state"),
            city=request.args.get("city"),
        )
    )


@app.get("/api/geospatial")
def api_geospatial():
    return jsonify(
        get_geospatial_data(
            region=request.args.get("region"),
            state=request.args.get("state"),
            city=request.args.get("city"),
            min_pen=_float_arg("min_pen"),
            max_pen=_float_arg("max_pen"),
            min_rev=_float_arg("min_rev"),
            max_rev=_float_arg("max_rev"),
            underserved_only=_bool_arg("underserved_only"),
        )
    )


@app.get("/api/expansion-opportunities")
def api_expansion():
    level = request.args.get("level", "city")
    w_hh = _float_arg("w_hh")
    w_dem = _float_arg("w_dem")
    w_room = _float_arg("w_room")
    w_comp = _float_arg("w_comp")
    return jsonify(
        get_expansion_opportunities(
            level=level,
            w_hh=0.4 if w_hh is None else w_hh,
            w_dem=0.3 if w_dem is None else w_dem,
            w_room=0.3 if w_room is None else w_room,
            w_comp=0.2 if w_comp is None else w_comp,
        )
    )


@app.get("/api/sensitivity-analysis")
def api_sensitivity():
    level = request.args.get("level", "city")
    delta = _float_arg("delta")
    return jsonify(get_sensitivity_analysis(level=level, delta=0.1 if delta is None else delta))


@app.get("/api/insights")
def api_insights():
    return jsonify(get_insights())


@app.get("/api/export")
def api_export():
    fmt = request.args.get("format", "csv").lower()
    scope = request.args.get("scope", "territories").lower()

    if fmt == "pdf" or scope == "report":
        pdf_bytes = generate_pdf_report()
        return send_file(
            io.BytesIO(pdf_bytes),
            mimetype="application/pdf",
            as_attachment=True,
            download_name="zephyrlink-spatial-analysis-report.pdf",
        )

    if fmt == "geojson":
        geo = get_geospatial_data(
            region=request.args.get("region"),
            state=request.args.get("state"),
            city=request.args.get("city"),
            underserved_only=_bool_arg("underserved_only"),
        )
        return jsonify(build_geojson(geo["markers"]))

    # CSV exports
    if scope == "regions":
        df = pd.DataFrame(get_regions()["regions"])
        filename = "zephyrlink_regions.csv"
    elif scope == "states":
        df = pd.DataFrame(get_states(region=request.args.get("region"))["states"])
        filename = "zephyrlink_states.csv"
    elif scope == "cities":
        df = pd.DataFrame(get_cities(region=request.args.get("region"), state=request.args.get("state"))["cities"])
        filename = "zephyrlink_cities.csv"
    elif scope == "expansion":
        level = request.args.get("level", "city")
        df = pd.DataFrame(get_expansion_opportunities(level=level)["ranked"])
        filename = f"zephyrlink_expansion_{level}.csv"
    elif scope == "cleaning":
        df = pd.DataFrame(get_cleaning_summary()["audit_log"])
        filename = "zephyrlink_cleaning_audit.csv"
    else:
        raw_clean = get_clean_df()
        filtered = filter_df(
            raw_clean,
            region=request.args.get("region"),
            state=request.args.get("state"),
            city=request.args.get("city"),
            search=request.args.get("search"),
            min_pen=_float_arg("min_pen"),
            max_pen=_float_arg("max_pen"),
            min_rev=_float_arg("min_rev"),
            max_rev=_float_arg("max_rev"),
            underserved_only=_bool_arg("underserved_only"),
            zero_only=_bool_arg("zero_only"),
        )
        cols = [
            "TerritoryID", "City", "State", "Region", "PostalCodeClean", "PostalZone",
            "PostalStatus", "Latitude", "Longitude", "CoordStatus",
            "HouseholdsThousands", "ActiveCustomers", "PenetrationPct",
            "AnnualRevenueINR", "RevenuePerHH", "CompetitorsPresent",
            "SearchDemandIndex", "AvgIncomeIndex",
        ]
        df = filtered[cols].rename(columns={"PostalCodeClean": "PostalCode"})
        filename = "zephyrlink_territories_filtered.csv"

    csv_data = df.to_csv(index=False)
    return Response(
        csv_data,
        mimetype="text/csv; charset=utf-8",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=False)
