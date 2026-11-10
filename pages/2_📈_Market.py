"""
KrishiSathi AI — Market Intelligence Page

Displays synthetic demonstration market price data for Karnataka crops.
All data is clearly labelled as DEMO/SYNTHETIC.
"""

import streamlit as st
import pandas as pd

st.set_page_config(
    page_title="Market Intelligence — KrishiSathi AI",
    page_icon="📈",
    layout="wide",
)

# ---------------------------------------------------------------------------
# Header + demo disclaimer
# ---------------------------------------------------------------------------
st.title("📈 Market Intelligence")
st.caption("Agricultural crop price trends — Karnataka markets")

st.warning(
    "⚠️ **DEMO DATA ONLY** — All prices shown are synthetic and generated for "
    "demonstration purposes. This is NOT real mandi price data. "
    "For real prices, visit [Agmarknet](https://agmarknet.gov.in) or "
    "contact your local APMC mandi.",
    icon="⚠️",
)

# ---------------------------------------------------------------------------
# Load data
# ---------------------------------------------------------------------------
@st.cache_data
def load_market_data():
    from backend.services.pipeline import get_market_loader
    loader = get_market_loader()
    return loader


try:
    loader = load_market_data()
    crops = loader.get_crops()
    markets = loader.get_markets()
    latest_df = loader.get_latest_prices()
    data_ok = True
except Exception as exc:
    st.error(f"Could not load market data: {exc}")
    data_ok = False
    crops, markets = [], []

if not data_ok:
    st.stop()

# ---------------------------------------------------------------------------
# Filters
# ---------------------------------------------------------------------------
st.divider()
fcol1, fcol2 = st.columns(2)

with fcol1:
    selected_crop = st.selectbox(
        "🌾 Select Crop",
        options=crops,
        index=0,
    )

with fcol2:
    market_options = ["All Markets"] + markets
    selected_market = st.selectbox(
        "🏪 Select Market",
        options=market_options,
        index=0,
    )

# ---------------------------------------------------------------------------
# Latest price table
# ---------------------------------------------------------------------------
st.subheader(f"Latest Prices — {selected_crop}")

try:
    summary = loader.get_price_summary(selected_crop)
    mcol1, mcol2, mcol3 = st.columns(3)
    with mcol1:
        st.metric("Min Price (₹/quintal)", f"₹{summary['min_price']:,}")
    with mcol2:
        st.metric("Average Price (₹/quintal)", f"₹{summary['mean_price']:,}")
    with mcol3:
        st.metric("Max Price (₹/quintal)", f"₹{summary['max_price']:,}")
except Exception:
    pass

# Market comparison
comparison_df = loader.get_market_comparison(selected_crop)
if not comparison_df.empty:
    st.markdown("**Average price by market:**")
    comp_display = comparison_df.copy()
    comp_display.columns = ["Market", "Avg Price (₹/quintal)"]
    comp_display["Avg Price (₹/quintal)"] = comp_display[
        "Avg Price (₹/quintal)"
    ].apply(lambda x: f"₹{int(x):,}")
    st.dataframe(comp_display, use_container_width=True, hide_index=True)

# ---------------------------------------------------------------------------
# Price trend chart
# ---------------------------------------------------------------------------
st.divider()
st.subheader(f"📉 Price Trend — {selected_crop}")

market_filter = None if selected_market == "All Markets" else selected_market

try:
    trend_df = loader.get_price_trend(selected_crop, market_filter)

    if trend_df.empty:
        st.info("No price data available for this selection.")
    else:
        # Pivot for multi-market chart
        if selected_market == "All Markets":
            pivot = trend_df.pivot_table(
                index="date",
                columns="market",
                values="price_per_quintal_inr",
                aggfunc="mean",
            )
            st.line_chart(
                pivot,
                use_container_width=True,
            )
        else:
            chart_df = trend_df.set_index("date")[["price_per_quintal_inr"]]
            chart_df.columns = [f"{selected_crop} — {selected_market}"]
            st.line_chart(chart_df, use_container_width=True)

        st.caption(
            f"Monthly prices (₹/quintal) | "
            f"{trend_df['date'].min().strftime('%b %Y')} — "
            f"{trend_df['date'].max().strftime('%b %Y')}"
        )

except Exception as exc:
    st.error(f"Could not render trend chart: {exc}")

# ---------------------------------------------------------------------------
# Full data table with download
# ---------------------------------------------------------------------------
st.divider()
st.subheader("📋 Raw Data Table")

with st.expander("View full dataset", expanded=False):
    df = loader.load()
    display_df = df[["date", "crop", "market", "price_per_quintal_inr", "unit"]].copy()
    display_df["date"] = display_df["date"].dt.strftime("%Y-%m-%d")
    display_df.columns = ["Date", "Crop", "Market", "Price (₹/quintal)", "Unit"]

    if selected_crop and selected_crop != "All Crops":
        display_df = display_df[display_df["Crop"] == selected_crop]

    st.dataframe(display_df, use_container_width=True, hide_index=True)

    csv_bytes = display_df.to_csv(index=False).encode("utf-8")
    st.download_button(
        label="⬇️ Download as CSV",
        data=csv_bytes,
        file_name=f"krishisathi_demo_{selected_crop.replace(' ', '_').lower()}.csv",
        mime="text/csv",
    )

# ---------------------------------------------------------------------------
# Data source notice
# ---------------------------------------------------------------------------
st.info(
    "**Data Source Notice:** The prices shown are synthetically generated for "
    "demonstration purposes only. They are designed to show seasonal variation "
    "patterns typical of Karnataka markets but do not represent actual mandi prices. "
    "For real-time prices, integrate with the [Agmarknet API](https://agmarknet.gov.in)."
)
