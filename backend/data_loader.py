"""Data loading and caching utilities for Zephyrlink GeoIntelligence."""
from __future__ import annotations

import os
from functools import lru_cache
from pathlib import Path
from typing import Dict, Any

import pandas as pd

from cleaning import clean_dataset

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_PATH = Path(os.environ.get("ZEPHYRLINK_DATA_PATH", BASE_DIR / "data" / "zephyrlink_territories.csv"))

EXPECTED_COLUMNS = [
    "TerritoryID",
    "City",
    "State",
    "PostalCode",
    "Latitude",
    "Longitude",
    "HouseholdsThousands",
    "ActiveCustomers",
    "AnnualRevenueINR",
    "CompetitorsPresent",
    "SearchDemandIndex",
    "AvgIncomeIndex",
]


def load_raw_dataset(csv_path: Path | None = None) -> pd.DataFrame:
    """Load the raw Zephyrlink territories CSV preserving PostalCode as string."""
    path = Path(csv_path) if csv_path else DATA_PATH
    if not path.exists():
        raise FileNotFoundError(f"Dataset not found at {path}")

    df = pd.read_csv(path, dtype={"PostalCode": str})
    missing = [col for col in EXPECTED_COLUMNS if col not in df.columns]
    if missing:
        raise ValueError(f"Dataset is missing required columns: {missing}")

    return df


@lru_cache(maxsize=1)
def get_processed_bundle() -> Dict[str, Any]:
    """Load, validate, and clean the dataset once and cache the result."""
    raw_df = load_raw_dataset()
    clean_df, cleaning_summary = clean_dataset(raw_df)
    return {
        "raw_df": raw_df,
        "clean_df": clean_df,
        "cleaning_summary": cleaning_summary,
        "data_path": str(DATA_PATH),
    }


def get_clean_df() -> pd.DataFrame:
    """Return a copy of the cleaned territory DataFrame."""
    return get_processed_bundle()["clean_df"].copy()


def get_raw_df() -> pd.DataFrame:
    """Return a copy of the raw territory DataFrame."""
    return get_processed_bundle()["raw_df"].copy()


def get_cleaning_summary() -> Dict[str, Any]:
    """Return the structured data cleaning audit summary."""
    return get_processed_bundle()["cleaning_summary"]
