# Chrome History Time Visualizer

A local Streamlit app that parses Chrome browsing history and visualizes estimated time spent by website category on a daily, weekly, or monthly basis.

## What it does
- Reads Chrome's `History` SQLite database
- Estimates time spent per visit using gap-to-next-visit
- Caps each visit estimate at 30 minutes to avoid idle overcounting
- Classifies sites into categories (Social, Video, Work/Docs, News, Shopping, Learning, etc.)
- Displays:
  - Stacked bar chart (daily/weekly/monthly)
  - Category share pie chart
  - Top domains table

## Requirements
- Python 3.10+
- macOS Chrome history file, usually:
  - `~/Library/Application Support/Google/Chrome/Default/History`

## Setup
```bash
cd /Users/yulin/Desktop/codex_projects/chrome-history-visualizer
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

## Run
```bash
streamlit run app.py
```

Then in the sidebar:
1. Confirm or update the history DB path.
2. Click **Load History**.
3. Choose daily/weekly/monthly and date range.

## Notes on time estimation
Chrome history does not store explicit "time on page". This app estimates it using:
- `time_spent(visit_i) = min(next_visit_time - visit_i_time, 30 minutes)`
- minimum 5 seconds per visit

This is a practical estimate, not an exact measure.

## Privacy
All processing happens locally on your machine.
