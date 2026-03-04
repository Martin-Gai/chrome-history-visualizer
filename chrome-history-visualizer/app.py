from __future__ import annotations

import shutil
import sqlite3
import tempfile
from pathlib import Path
from urllib.parse import urlparse

import pandas as pd
import plotly.express as px
import streamlit as st

# Chrome stores microseconds since 1601-01-01. Converting through Unix epoch
# avoids pandas nanosecond overflow for modern timestamps.
CHROME_TO_UNIX_EPOCH_US = 11644473600000000
DEFAULT_HISTORY_PATH = (
    Path.home() / "Library/Application Support/Google/Chrome/Default/History"
)

CATEGORY_RULES = {
    "Search": ["google.", "bing.", "duckduckgo.", "search.yahoo."],
    "Social": ["facebook.", "instagram.", "x.com", "twitter.", "reddit.", "tiktok."],
    "Video": ["youtube.", "vimeo.", "netflix.", "twitch."],
    "Work/Docs": ["docs.google.", "notion.", "slack.", "github.", "atlassian."],
    "News": ["nytimes.", "cnn.", "bbc.", "reuters.", "theguardian."],
    "Shopping": ["amazon.", "ebay.", "walmart.", "target.", "etsy."],
    "Learning": ["wikipedia.", "coursera.", "udemy.", "khanacademy.", "edx."],
    "Entertainment": ["spotify.", "hulu.", "disneyplus.", "primevideo."],
}


def chrome_time_to_datetime(chrome_us: int) -> pd.Timestamp:
    unix_us = int(chrome_us) - CHROME_TO_UNIX_EPOCH_US
    return pd.to_datetime(unix_us, unit="us", origin="unix", utc=True, errors="coerce")


def normalize_domain(url: str) -> str:
    try:
        host = urlparse(url).hostname or ""
        return host.lower().removeprefix("www.")
    except Exception:
        return ""


def classify_site(domain: str, title: str) -> str:
    text = f"{domain} {title.lower()}"
    for category, patterns in CATEGORY_RULES.items():
        if any(pattern in text for pattern in patterns):
            return category
    if domain.endswith(".edu"):
        return "Learning"
    if domain.endswith(".gov"):
        return "Government"
    return "Other"


def safe_copy_db(db_path: Path) -> Path:
    tmp_dir = Path(tempfile.mkdtemp(prefix="chrome-history-"))
    copied = tmp_dir / "History"
    shutil.copy2(db_path, copied)
    return copied


def load_history(db_path: Path) -> pd.DataFrame:
    copied = safe_copy_db(db_path)
    query = """
        SELECT
            v.visit_time,
            u.url,
            u.title
        FROM visits v
        JOIN urls u ON v.url = u.id
        ORDER BY v.visit_time ASC
    """
    with sqlite3.connect(copied) as conn:
        df = pd.read_sql_query(query, conn)

    if df.empty:
        return df

    df["visited_at"] = df["visit_time"].apply(chrome_time_to_datetime)
    df = df[df["visited_at"].notna()].copy()
    df["visited_at"] = pd.to_datetime(df["visited_at"], utc=True).dt.tz_convert(None)
    df["domain"] = df["url"].map(normalize_domain)
    df["title"] = df["title"].fillna("")
    df["category"] = [
        classify_site(domain, title) for domain, title in zip(df["domain"], df["title"])
    ]

    # Estimate dwell time from gap to next visit, capped to avoid long idle overestimation.
    max_gap = 30 * 60
    min_gap = 5
    next_visited = df["visited_at"].shift(-1)
    gaps = (next_visited - df["visited_at"]).dt.total_seconds().fillna(min_gap)
    df["seconds_spent"] = gaps.clip(lower=min_gap, upper=max_gap)
    df["minutes_spent"] = df["seconds_spent"] / 60.0
    return df


def aggregate(df: pd.DataFrame, granularity: str) -> pd.DataFrame:
    freq_map = {
        "Daily": "D",
        "Weekly": "W-MON",
        "Monthly": "MS",
    }
    freq = freq_map[granularity]
    grouped = (
        df.groupby([pd.Grouper(key="visited_at", freq=freq), "category"], dropna=False)[
            "minutes_spent"
        ]
        .sum()
        .reset_index()
        .rename(columns={"visited_at": "period_start"})
    )
    grouped["hours_spent"] = grouped["minutes_spent"] / 60.0
    return grouped


def aggregate_domains(df: pd.DataFrame) -> pd.DataFrame:
    domain_df = (
        df.groupby(["domain", "category"], dropna=False)["minutes_spent"]
        .sum()
        .reset_index()
        .sort_values("minutes_spent", ascending=False)
    )
    domain_df["hours_spent"] = domain_df["minutes_spent"] / 60.0
    return domain_df


def main() -> None:
    st.set_page_config(page_title="Chrome History Time Visualizer", layout="wide")
    st.title("Chrome Browsing Time Visualizer")
    st.caption(
        "Parses Chrome History and estimates time spent by category. "
        "Estimation uses gap-to-next-visit with a 30-minute cap."
    )

    with st.sidebar:
        st.header("Data Source")
        history_path = st.text_input("Chrome History path", str(DEFAULT_HISTORY_PATH))
        load_clicked = st.button("Load History", type="primary")

    if not load_clicked:
        st.info("Set your History path and click 'Load History' to begin.")
        return

    db_path = Path(history_path).expanduser()
    if not db_path.exists():
        st.error(f"File not found: {db_path}")
        return

    try:
        df = load_history(db_path)
    except Exception as exc:
        st.exception(exc)
        return

    if df.empty:
        st.warning("No visits found in this history database.")
        return

    min_date = df["visited_at"].min().date()
    max_date = df["visited_at"].max().date()

    col1, col2, col3 = st.columns([1, 1, 1])
    with col1:
        granularity = st.selectbox("Aggregation", ["Daily", "Weekly", "Monthly"])
    with col2:
        start_date = st.date_input("Start date", min_date, min_value=min_date, max_value=max_date)
    with col3:
        end_date = st.date_input("End date", max_date, min_value=min_date, max_value=max_date)

    if start_date > end_date:
        st.error("Start date must be before or equal to end date.")
        return

    filtered = df[(df["visited_at"].dt.date >= start_date) & (df["visited_at"].dt.date <= end_date)]
    if filtered.empty:
        st.warning("No data in selected date range.")
        return

    agg = aggregate(filtered, granularity)
    domain_agg = aggregate_domains(filtered)

    total_hours = filtered["minutes_spent"].sum() / 60.0
    unique_domains = filtered["domain"].nunique()
    visits = len(filtered)

    m1, m2, m3 = st.columns(3)
    m1.metric("Estimated Hours", f"{total_hours:,.2f}")
    m2.metric("Visits", f"{visits:,}")
    m3.metric("Unique Domains", f"{unique_domains:,}")

    bar = px.bar(
        agg,
        x="period_start",
        y="hours_spent",
        color="category",
        title=f"{granularity} Time Spent by Website Category",
        barmode="stack",
        labels={"period_start": "Period", "hours_spent": "Hours"},
    )
    st.plotly_chart(bar, use_container_width=True)

    category_totals = (
        filtered.groupby("category", dropna=False)["minutes_spent"]
        .sum()
        .reset_index()
        .sort_values("minutes_spent", ascending=False)
    )
    category_totals["hours_spent"] = category_totals["minutes_spent"] / 60.0
    pie = px.pie(
        category_totals,
        names="category",
        values="hours_spent",
        title="Category Share (Selected Range)",
    )
    st.plotly_chart(pie, use_container_width=True)

    st.subheader("Top Domains")
    st.dataframe(
        domain_agg[["domain", "category", "hours_spent"]]
        .rename(columns={"domain": "Domain", "category": "Category", "hours_spent": "Hours"})
        .head(50),
        use_container_width=True,
    )


if __name__ == "__main__":
    main()
