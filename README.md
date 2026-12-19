# I-94 traffic patterns

Author: Chitrang

[Interactive dashboard](https://metro-traffic-analytics.vercel.app) · [Excel workbook](https://github.com/CHITRANGrai/metro-traffic-analytics/raw/refs/heads/main/excel/metro-traffic-analytics.xlsx) · [Power BI report](https://github.com/CHITRANGrai/metro-traffic-analytics/raw/refs/heads/main/powerbi/Published/Metro.pbix) · [Executed notebook](notebooks/analysis.ipynb)

## Decision

Which hours are candidates for maintenance windows, and how well can a calendar-only baseline anticipate volumes?

![Overview](docs/screenshots/overview.png)

## Key insights

- The busiest weekday hour starts at 16:00, averaging 6,241 vehicles. The lightest starts at 02:00, averaging 303.
- Weekdays average 3,557 vehicles per hour versus 2,624 on weekends.
- 9,715 of 40,575 observed hours reached 5,000 vehicles. This is a planning threshold, not a congestion measure.
- On 6,533 held-out hours in 2018, the day-and-hour median missed by 252 vehicles on average versus 1,723 for a single median.

## Business impact

Shortlist low-volume hours for planned work, then check lane restrictions, visibility, incidents and crew safety before scheduling. Use the calendar baseline as a staffing reference. It has no event or incident inputs and cannot forecast exceptional closures.

## Methodology

Oct 2012 – Sep 2018. The [source extract](data/raw/traffic.csv.gz) has 48,204 rows. The [analysis file](data/clean/records.csv) contains 40,575 hours. Use local timestamps from October 2, 2012 through September 30, 2018. Repeated weather rows have identical counts within each timestamp. Keep one count per local timestamp and classify weather using the precedence in the dictionary. The source lacks UTC offsets, so repeated daylight-saving hours cannot be separated. Missing hours are not imputed. Cards compare the last two selected months; gaps and partial months affect totals. Busy means at least 5,000 vehicles per hour, not a speed or congestion threshold.

[Data dictionary](docs/data_dictionary.md) · [Breakdown](docs/screenshots/breakdown.png) · [Record browser](docs/screenshots/records.png) · [Mobile layout](docs/screenshots/mobile.png)

## Working with the files

- Excel: change the gold selector on Dashboard. Microsoft Excel recalculated the workbook and all four figures matched independent calculations for every dropdown selection. The source table supports adding pivot tables and slicers manually.
- Power BI Desktop: open the PBIX with embedded data. All three pages and 12 measures were tested after reopening. [Editable source](powerbi/Published/Metro.pbip) · [Rebuild and verification](powerbi/BUILD_GUIDE.md).
- Web: choose a segment or select a chart mark. Use Records to sort, search and export the selection. The key insights describe the full sample. Built with Apache ECharts and JavaScript. The included dashboard and workbook are snapshots.

## Reproduce the analysis

From the repository root, use Python 3.12 and pandas. The preparation script writes the clean CSV. Run the notebook with a Python kernel to review the calculations. Serve the dashboard locally:

```bash
python -m pip install -r requirements.txt
python src/prepare.py
python -m http.server 8800 --directory dashboard
```

Open http://localhost:8800. For browser checks and screenshots run `python -m playwright install chromium` and `python docs/capture.py`.

Data source: Metro Interstate Traffic Volume, John Hogue, UCI Machine Learning Repository, https://archive.ics.uci.edu/dataset/492/metro+interstate+traffic+volume (CC BY 4.0).
