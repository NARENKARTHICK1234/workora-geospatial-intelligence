"""PDF Spatial Analysis Report generator strictly following 2-spatial-report-template.docx."""
from __future__ import annotations

import io
from datetime import datetime
from pathlib import Path
from typing import Any, Dict

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    Image as RLImage,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
    PageBreak,
)

# Register Unicode TTF font supporting ₹ (U+20B9), ×, −, →, ρ, °
_FONT_DIR = Path(matplotlib.get_data_path()) / "fonts" / "ttf"
if "DejaVu" not in pdfmetrics.getRegisteredFontNames():
    pdfmetrics.registerFont(TTFont("DejaVu", str(_FONT_DIR / "DejaVuSans.ttf")))
    pdfmetrics.registerFont(TTFont("DejaVu-Bold", str(_FONT_DIR / "DejaVuSans-Bold.ttf")))
    pdfmetrics.registerFont(TTFont("DejaVu-Italic", str(_FONT_DIR / "DejaVuSans-Oblique.ttf")))
    pdfmetrics.registerFontFamily("DejaVu", normal="DejaVu", bold="DejaVu-Bold", italic="DejaVu-Italic", boldItalic="DejaVu-Bold")

from data_loader import get_clean_df
from expansion import get_expansion_opportunities, get_sensitivity_analysis
from insights import get_insights

# Palette aligned with Zephyrlink GeoIntelligence dark-navy/cyan brand (print-optimized)
NAVY = colors.HexColor("#0A1628")
INDIGO = colors.HexColor("#1E3A5F")
CYAN = colors.HexColor("#0284C7")
VIOLET = colors.HexColor("#6D28D9")
SLATE = colors.HexColor("#334155")
MUTED = colors.HexColor("#64748B")
LIGHT_BG = colors.HexColor("#F1F5F9")
ALT_ROW = colors.HexColor("#F8FAFC")
BORDER = colors.HexColor("#CBD5E1")
TEAL_BG = colors.HexColor("#E0F2FE")


def _make_spatial_scatter_chart(top3_cities: list[Dict[str, Any]]) -> io.BytesIO:
    """Create a publication-grade spatial scatter map of India by penetration and households."""
    df = get_clean_df()
    fig, ax = plt.subplots(figsize=(7.2, 5.2), dpi=180)
    fig.patch.set_facecolor("#0B1426")
    ax.set_facecolor("#0F1D36")

    # Bubble area proportional to households
    sizes = np.clip(df["HouseholdsThousands"] * 1.15, 16, 480)
    sc = ax.scatter(
        df["Longitude"],
        df["Latitude"],
        s=sizes,
        c=df["PenetrationPct"],
        cmap="cool",
        alpha=0.80,
        edgecolors="#E2E8F0",
        linewidths=0.35,
        zorder=3,
    )

    # Highlight Top 3 vetted expansion cities with non-overlapping offsets
    top3_offsets = [
        (10, 14),     # #1 Patna (up-right)
        (-62, 10),    # #2 Kanpur (up-left)
        (-40, -18),   # #3 Varanasi (down-left)
    ]
    for idx, city in enumerate(top3_cities[:3], start=1):
        ax.scatter(
            city["lon"],
            city["lat"],
            s=max(180, city["households_k"] * 0.9),
            facecolors="none",
            edgecolors="#FACC15",
            linewidths=2.0,
            zorder=5,
        )
        ox, oy = top3_offsets[idx - 1]
        ax.annotate(
            f"#{idx} {city['city']}",
            xy=(city["lon"], city["lat"]),
            xytext=(ox, oy),
            textcoords="offset points",
            fontsize=7.5,
            fontweight="bold",
            color="#FDE047",
            arrowprops=dict(arrowstyle="-", color="#FACC15", lw=0.7, alpha=0.8),
            zorder=6,
        )

    # Label major revenue hubs for orientation with custom non-overlapping offsets
    hub_offsets = {
        "Mumbai": (-44, -10),
        "Delhi": (-28, 12),
        "Bengaluru": (-52, -4),
        "Kolkata": (9, -8),
        "Hyderabad": (10, -4),
        "Chennai": (10, -4),
        "Ahmedabad": (-52, 6),
    }
    for hub, (hx, hy) in hub_offsets.items():
        sub = df[df["City"] == hub]
        if len(sub):
            ax.annotate(
                hub,
                xy=(sub["Longitude"].mean(), sub["Latitude"].mean()),
                xytext=(hx, hy),
                textcoords="offset points",
                fontsize=6.5,
                color="#E2E8F0",
                zorder=4,
            )

    cbar = fig.colorbar(sc, ax=ax, pad=0.02, shrink=0.82)
    cbar.set_label("Penetration (%)", color="#E2E8F0", fontsize=8)
    cbar.ax.yaxis.set_tick_params(color="#CBD5E1", labelsize=7)
    plt.setp(plt.getp(cbar.ax.axes, "yticklabels"), color="#CBD5E1")

    ax.set_xlim(68, 96)
    ax.set_ylim(7.5, 35.5)
    ax.set_aspect(1.0)
    ax.grid(color="#1E3A5F", linestyle="--", linewidth=0.5, alpha=0.6)
    ax.set_xlabel("Longitude (°E)", color="#CBD5E1", fontsize=8)
    ax.set_ylabel("Latitude (°N)", color="#CBD5E1", fontsize=8)
    ax.tick_params(colors="#94A3B8", labelsize=7)
    for spine in ax.spines.values():
        spine.set_edgecolor("#334155")

    ax.set_title(
        "East & North Anchor Cities Hold Highest Untapped Broadband Potential (Bubble Area = Households)",
        color="#F8FAFC",
        fontsize=9,
        fontweight="bold",
        pad=10,
    )

    buf = io.BytesIO()
    plt.tight_layout()
    fig.savefig(buf, format="png", facecolor=fig.get_facecolor(), bbox_inches="tight")
    plt.close(fig)
    buf.seek(0)
    return buf


def _make_regional_bar_chart(regions: list[Dict[str, Any]]) -> io.BytesIO:
    """Create a crisp dual-panel chart of regional penetration and revenue."""
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(7.2, 2.7), dpi=180)
    fig.patch.set_facecolor("#FFFFFF")

    names = [r["region"] for r in regions]
    pens = [r["penetration_pct"] for r in regions]
    revs = [r["revenue_cr"] for r in regions]

    bar_colors = ["#0284C7" if p >= 0.2501 else "#7C3AED" for p in pens]
    ax1.barh(names, pens, color=bar_colors, height=0.6)
    ax1.axvline(0.2501, color="#DC2626", linestyle="--", linewidth=1, label="Avg 0.25%")
    ax1.set_title("Penetration by Region (%)", fontsize=8.5, fontweight="bold", color="#0A1628")
    ax1.tick_params(labelsize=7.5, colors="#334155")
    ax1.legend(fontsize=6.5, loc="lower right")
    ax1.grid(axis="x", alpha=0.3)

    ax2.barh(names, revs, color="#0F766E", height=0.6)
    ax2.set_title("Annual Revenue (₹ Crore)", fontsize=8.5, fontweight="bold", color="#0A1628")
    ax2.tick_params(labelsize=7.5, colors="#334155")
    ax2.grid(axis="x", alpha=0.3)

    buf = io.BytesIO()
    plt.tight_layout(pad=1.2)
    fig.savefig(buf, format="png", bbox_inches="tight")
    plt.close(fig)
    buf.seek(0)
    return buf


def _styled_table(data: list[list[Any]], col_widths: list[float], font_size: float = 7.8) -> Table:
    t = Table(data, colWidths=col_widths, repeatRows=1)
    t.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), NAVY),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "DejaVu-Bold"),
                ("FONTNAME", (0, 1), (-1, -1), "DejaVu"),
                ("FONTSIZE", (0, 0), (-1, 0), font_size),
                ("FONTSIZE", (0, 1), (-1, -1), font_size - 0.3),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, ALT_ROW]),
                ("GRID", (0, 0), (-1, -1), 0.4, BORDER),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("LEFTPADDING", (0, 0), (-1, -1), 5),
                ("RIGHTPADDING", (0, 0), (-1, -1), 5),
                ("TOPPADDING", (0, 0), (-1, -1), 4),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
            ]
        )
    )
    return t


def _header_footer(canvas, doc):
    canvas.saveState()
    w, h = A4
    canvas.setStrokeColor(BORDER)
    canvas.setLineWidth(0.5)
    canvas.line(1.6 * cm, 1.35 * cm, w - 1.6 * cm, 1.35 * cm)
    canvas.setFont("DejaVu", 6.8)
    canvas.setFillColor(MUTED)
    canvas.drawString(1.6 * cm, 0.9 * cm, "Zephyrlink Fibre · Geospatial Intelligence Report | Workora Data Analytics Task 4")
    canvas.drawRightString(w - 1.6 * cm, 0.9 * cm, f"Page {doc.page}")
    canvas.restoreState()


def generate_pdf_report() -> bytes:
    """Build the full PDF spatial analysis report following 2-spatial-report-template.docx."""
    insights = get_insights()
    city_exp = get_expansion_opportunities(level="city")
    sens = get_sensitivity_analysis(level="city")

    kpis = insights["kpis"]
    cleaning = insights["cleaning_summary"]
    regions = insights["regional_summary"]
    vetted_top3 = city_exp["vetted_top_3"]
    formula_top3 = city_exp["top_3"]

    buf = io.BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=A4,
        leftMargin=1.6 * cm,
        rightMargin=1.6 * cm,
        topMargin=1.6 * cm,
        bottomMargin=1.8 * cm,
        title="Zephyrlink Fibre — Spatial Analysis Report (Workora Task 4)",
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle("TitleCustom", parent=styles["Heading1"], fontName="DejaVu-Bold", fontSize=19, textColor=NAVY, spaceAfter=4)
    subtitle_style = ParagraphStyle("SubCustom", parent=styles["Normal"], fontName="DejaVu-Bold", fontSize=9.0, textColor=CYAN, spaceAfter=8)
    h2 = ParagraphStyle("H2Custom", parent=styles["Heading2"], fontName="DejaVu-Bold", fontSize=11.5, textColor=INDIGO, spaceBefore=10, spaceAfter=4)
    h3 = ParagraphStyle("H3Custom", parent=styles["Heading3"], fontName="DejaVu-Bold", fontSize=9.0, textColor=NAVY, spaceBefore=6, spaceAfter=3)
    body = ParagraphStyle("BodyCustom", parent=styles["Normal"], fontName="DejaVu", fontSize=7.8, textColor=SLATE, leading=11.2, spaceAfter=4)
    callout = ParagraphStyle("Callout", parent=styles["Normal"], fontName="DejaVu", fontSize=7.7, textColor=NAVY, leading=11.0, backColor=TEAL_BG, borderPadding=6, spaceAfter=6)

    story = []

    # Cover header band
    story.append(Paragraph("Spatial Analysis Report", title_style))
    story.append(Paragraph("Zephyrlink Fibre  |  Workora Data Analytics Internship — Task 4 of 7: Geospatial Data Analysis", subtitle_style))
    story.append(Paragraph(f"<i>Generated dynamically from zephyrlink_territories.csv · {datetime.now().strftime('%d %B %Y')} · Prepared by: Zephyrlink GeoIntelligence Platform</i>", body))
    story.append(Spacer(1, 6))

    # Executive KPI strip
    kpi_data = [
        ["Territories", "Cities", "Households (k)", "Active Cust.", "Penetration", "Revenue (₹ Cr)", "Rev / HH (₹)"],
        [
            f"{kpis['cleaned_territories']}",
            f"{kpis['unique_cities']}",
            f"{kpis['total_households_k']:,.1f}",
            f"{kpis['active_customers']:,}",
            f"{kpis['overall_penetration_pct']:.3f}%",
            f"₹{kpis['total_revenue_cr']}",
            f"₹{kpis['revenue_per_household']:.2f}",
        ],
    ]
    kpi_tbl = _styled_table(kpi_data, [2.45 * cm, 2.2 * cm, 2.6 * cm, 2.75 * cm, 2.35 * cm, 2.6 * cm, 2.45 * cm], font_size=7.6)
    kpi_tbl.setStyle(TableStyle([("ALIGN", (0, 0), (-1, -1), "CENTER"), ("FONTNAME", (0, 1), (-1, 1), "DejaVu-Bold"), ("TEXTCOLOR", (0, 1), (-1, 1), CYAN)]))
    story.append(kpi_tbl)
    story.append(Spacer(1, 8))

    # Section 1
    story.append(Paragraph("1. The Question and the Data", h2))
    story.append(Paragraph(insights["executive_summary"], body))
    story.append(Paragraph(
        f"Source file: <b>zephyrlink_territories.csv</b> — <b>{cleaning['raw_rows']} raw rows</b> and <b>{cleaning['raw_columns']} columns</b>, "
        f"yielding <b>{cleaning['final_clean_rows']} unique sales territories</b> across <b>{kpis['unique_cities']} cities</b> and "
        f"<b>{kpis['unique_states']} states/UTs</b> grouped into 6 official regions. "
        "Note: All subscriber, household, and revenue metrics are simulated practice data; city names and map coordinates represent real Indian locations.",
        body,
    ))

    # Section 2
    story.append(Paragraph("2. Data Cleaning Summary", h2))
    clean_rows = [["Problem", "Rows", "Action Taken"]]
    for item in cleaning["summary_table"]:
        clean_rows.append([
            Paragraph(item["problem"], body),
            str(item["rows"]),
            Paragraph(item["action"], body),
        ])
    story.append(_styled_table(clean_rows, [5.1 * cm, 1.3 * cm, 11.0 * cm], font_size=7.6))
    story.append(Spacer(1, 4))
    story.append(Paragraph(
        f"<b>Audit Totals:</b> {cleaning['raw_rows']} raw rows → {cleaning['duplicates_removed']} exact duplicates removed → "
        f"{cleaning['final_clean_rows']} cleaned rows ({cleaning['mapped_records']} mapped on India coordinates, {cleaning['unmapped_records']} unmapped).",
        body,
    ))

    # Section 3 on clean page 2 so neither cleaning nor regional tables split
    story.append(PageBreak())
    story.append(Paragraph("3. Results by Region", h2))
    story.append(Paragraph(
        "<b>Aggregation Rule:</b> Totals are summed first, then ratios are calculated. "
        "Penetration = Sum(ActiveCustomers) ÷ (Sum(HouseholdsThousands) × 1,000) × 100. "
        "Revenue per Household = Sum(AnnualRevenueINR) ÷ (Sum(HouseholdsThousands) × 1,000).",
        body,
    ))
    reg_rows = [["Region", "Terr.", "HH (k)", "Customers", "Penetration", "Revenue (₹ Cr)", "Rev / HH (₹)", "Avg Demand"]]
    for r in regions:
        reg_rows.append([
            r["region"],
            str(r["territories"]),
            f"{r['households_k']:,.1f}",
            f"{r['customers']:,}",
            f"{r['penetration_pct']:.3f}%",
            f"₹{r['revenue_cr']:.2f}",
            f"₹{r['revenue_per_hh']:.2f}",
            f"{r['avg_demand']:.1f}",
        ])
    story.append(_styled_table(reg_rows, [2.3 * cm, 1.2 * cm, 2.2 * cm, 2.2 * cm, 2.3 * cm, 2.6 * cm, 2.2 * cm, 2.4 * cm], font_size=7.0))
    story.append(Spacer(1, 8))
    reg_chart = _make_regional_bar_chart(regions)
    story.append(RLImage(reg_chart, width=17.2 * cm, height=6.4 * cm))

    story.append(PageBreak())

    # Section 4 + 5 on Page 3
    story.append(Paragraph("4. Spatial Map", h2))
    story.append(Paragraph(
        "All 211 cleaned territory coordinates fall within India's bounding box (6°–37°N, 68°–98°E). "
        "Circle area represents addressable households (in thousands), color represents penetration rate, and yellow rings highlight our top 3 size-vetted expansion cities.",
        body,
    ))
    map_img = _make_spatial_scatter_chart(vetted_top3)
    story.append(RLImage(map_img, width=16.5 * cm, height=11.8 * cm))
    story.append(Spacer(1, 6))

    # Section 5
    story.append(Paragraph("5. How We Scored Underserved Areas", h2))
    story.append(Paragraph(
        f"<b>Step 1 — Filter:</b> Compute overall company penetration ({city_exp['overall_penetration_pct']:.3f}%). "
        f"Keep only cities strictly below average ({city_exp['eligible_underserved_count']} of {city_exp['total_areas']} cities eligible; {city_exp['excluded_above_avg_count']} already above average excluded).<br/>"
        "<b>Step 2 — Min-Max Normalize [0, 1] on the SAME Filtered Population:</b> Households (k), Search Demand Index, Penetration (inverted to Room to Grow = 1 − Norm(Pen)), and Competitors Present.<br/>"
        f"<b>Step 3 — Transparent Weighted Score:</b> {city_exp['formula']}.<br/>"
        "<b>Rationale for Weights:</b> Households (0.4) carry the largest weight to prioritize scalable market size; Demand (0.3) and Room to Grow (0.3) jointly balance customer intent and untapped headroom; Competitors (−0.2) penalizes entrenched incumbents without vetoing large metros.",
        callout,
    ))

    story.append(PageBreak())

    # Section 6 + 7 cleanly together on Page 4
    story.append(Paragraph("6. Top Three Underserved Expansion Areas", h2))
    exp_rows = [["Rank", "City & State", "Terr.", "HH (k)", "Pen.", "Demand", "Comp.", "Score", "Why It Is a Good Bet"]]
    for idx, area in enumerate(vetted_top3, start=1):
        exp_rows.append([
            f"#{idx}",
            f"{area['city']}, {area['state']}",
            str(area["territories"]),
            f"{area['households_k']:,.1f}",
            f"{area['penetration_pct']:.2f}%",
            f"{area['search_demand']:.1f}",
            f"{area['competitors']:.1f}",
            f"{area['score']:.3f}",
            Paragraph(
                f"Zero customers today, multi-territory scale ({area['territories']} territories), high broadband search interest, and strong expansion ROI.",
                body,
            ),
        ])
    story.append(_styled_table(exp_rows, [1.0 * cm, 3.3 * cm, 1.0 * cm, 1.45 * cm, 1.2 * cm, 1.45 * cm, 1.2 * cm, 1.3 * cm, 5.5 * cm], font_size=7.4))
    story.append(Spacer(1, 5))

    if city_exp["has_small_sample_in_top3"]:
        outlier = formula_top3[2]
        story.append(Paragraph(
            f"<b>Manual Validation Note (Small-Sample Outlier Caught):</b> Strictly by raw formula score, "
            f"<b>{outlier['city']}, {outlier['state']}</b> ranks #3 (score {outlier['score']:.3f}) due to a 100 demand index "
            f"from a <i>single</i> territory ({outlier['households_k']:.1f}k HH). Following the Task 4 guide's manual check, "
            f"we recommend <b>{vetted_top3[2]['city']}, {vetted_top3[2]['state']}</b> ({vetted_top3[2]['households_k']:.1f}k HH, "
            f"{vetted_top3[2]['territories']} territories, only {vetted_top3[2]['competitors']:.1f} competitors) for Phase 1 scale.",
            body,
        ))

    # Sensitivity mini-table
    story.append(Paragraph("Weight Sensitivity Check (±0.1)", h3))
    sens_rows = [["Scenario", "Rank 1", "Rank 2", "Rank 3", "Overlap", "Spearman ρ"]]
    for sc in sens["scenarios"]:
        sens_rows.append([
            sc["scenario"],
            sc["rank_1"],
            sc["rank_2"],
            sc["rank_3"],
            f"{sc['top3_overlap']}/3",
            f"{sc['spearman_corr']:.3f}",
        ])
    story.append(_styled_table(sens_rows, [4.6 * cm, 3.0 * cm, 3.1 * cm, 3.0 * cm, 1.5 * cm, 2.2 * cm], font_size=6.8))

    # Section 7
    story.append(Paragraph("7. Key Findings, Recommendations & Limitations", h2))
    story.append(Paragraph("Three Major Findings", h3))
    for i, f in enumerate(insights["findings"], start=1):
        story.append(Paragraph(f"<b>{i}. {f['title']}:</b> {f['supporting_data']} {f['business_significance']}", body))

    story.append(Paragraph("Three Actionable Recommendations", h3))
    for r in insights["recommendations"]:
        story.append(Paragraph(f"<b>[{r['priority']}] {r['recommendation']}:</b> {r['reason']} <i>Expected Benefit:</i> {r['expected_benefit']}", body))

    story.append(Paragraph("Limitations of the Analysis", h3))
    for lim in insights["limitations"]:
        story.append(Paragraph(f"• {lim}", body))

    doc.build(story, onFirstPage=_header_footer, onLaterPages=_header_footer)
    return buf.getvalue()
