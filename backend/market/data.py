"""
KrishiSathi AI — Market Data Module

Provides synthetic demonstration market price data for Karnataka
agricultural markets. All data is clearly labelled as SYNTHETIC/DEMO.

Important: This module does NOT provide live mandi prices.
It demonstrates the kind of data visualisation that would be possible
with a real mandi API connection (e.g., data.gov.in Agmarknet API).
"""

from __future__ import annotations

import logging
from pathlib import Path
from typing import Optional

import pandas as pd

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------

DEMO_LABEL = "⚠️ DEMO DATA — Synthetic prices for illustration only. Not real market data."
DEMO_LABEL_KN = "⚠️ ಡೆಮೊ ಡೇಟಾ — ಇವು ಕೇವಲ ಉದಾಹರಣೆಗಾಗಿ ನಿರ್ಮಿಸಿದ ಬೆಲೆಗಳು. ನೈಜ ಮಾರುಕಟ್ಟೆ ಡೇಟಾ ಅಲ್ಲ."

DEFAULT_CSV = (
    Path(__file__).resolve().parents[2]
    / "data"
    / "market"
    / "demo_prices.csv"
)


# ---------------------------------------------------------------------------
# MarketDataLoader
# ---------------------------------------------------------------------------

class MarketDataLoader:
    """
    Loads and filters the synthetic market price dataset.

    Data schema:
        date                     — first day of the month (YYYY-MM-DD)
        crop                     — crop name
        market                   — mandi/market location
        price_per_quintal_inr    — price in Indian Rupees per quintal
        unit                     — always "quintal"
        state                    — Karnataka
    """

    def __init__(self, csv_path: Optional[Path] = None) -> None:
        self.csv_path = csv_path or DEFAULT_CSV
        self._df: Optional[pd.DataFrame] = None

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    def load(self) -> pd.DataFrame:
        """Load the CSV, parse dates, and return the full DataFrame."""
        if self._df is not None:
            return self._df

        if not self.csv_path.exists():
            logger.error("Market data CSV not found: %s", self.csv_path)
            raise FileNotFoundError(
                f"Demo market data not found at: {self.csv_path}"
            )

        df = pd.read_csv(self.csv_path, parse_dates=["date"])
        df = df.sort_values(["crop", "market", "date"])
        df["month_label"] = df["date"].dt.strftime("%b %Y")
        self._df = df
        logger.info(
            "Market data loaded: %d rows from %s", len(df), self.csv_path
        )
        return df

    def get_crops(self) -> list[str]:
        """Return sorted list of available crop names."""
        df = self.load()
        return sorted(df["crop"].unique().tolist())

    def get_markets(self) -> list[str]:
        """Return sorted list of available market names."""
        df = self.load()
        return sorted(df["market"].unique().tolist())

    def get_price_trend(
        self,
        crop: str,
        market: Optional[str] = None,
    ) -> pd.DataFrame:
        """
        Return monthly price trend for a crop, optionally filtered by market.
        Returns columns: date, market, price_per_quintal_inr, month_label.
        """
        df = self.load()
        filtered = df[df["crop"] == crop].copy()

        if market:
            filtered = filtered[filtered["market"] == market]

        return filtered[
            ["date", "market", "price_per_quintal_inr", "month_label"]
        ].reset_index(drop=True)

    def get_latest_prices(self) -> pd.DataFrame:
        """
        Return the most recent price for every crop × market combination.
        Useful for a price comparison table.
        """
        df = self.load()
        latest_date = df["date"].max()
        latest = df[df["date"] == latest_date].copy()
        return latest[
            ["crop", "market", "price_per_quintal_inr", "unit"]
        ].sort_values(["crop", "market"]).reset_index(drop=True)

    def get_price_summary(self, crop: str) -> dict:
        """
        Return a summary dict for a crop: min, max, mean price across
        all markets and all months.
        """
        df = self.load()
        crop_df = df[df["crop"] == crop]["price_per_quintal_inr"]

        if crop_df.empty:
            return {}

        return {
            "crop": crop,
            "min_price": int(crop_df.min()),
            "max_price": int(crop_df.max()),
            "mean_price": int(crop_df.mean()),
            "unit": "INR per quintal",
        }

    def get_market_comparison(self, crop: str) -> pd.DataFrame:
        """
        Return average price per market for a given crop.
        """
        df = self.load()
        filtered = df[df["crop"] == crop]
        comparison = (
            filtered.groupby("market")["price_per_quintal_inr"]
            .mean()
            .round(0)
            .reset_index()
        )
        comparison.columns = ["market", "avg_price_inr"]
        return comparison.sort_values("avg_price_inr", ascending=False)
