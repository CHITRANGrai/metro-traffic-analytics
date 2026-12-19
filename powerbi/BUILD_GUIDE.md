# I-94 traffic patterns | Power BI Desktop

Author: Chitrang

Open [the saved report](Published/Metro.pbix) to explore without refreshing. SHA-256: `69158f52d99315b1c3108f4a57f8c55e224949633ad37dbc434d6edf65d42b7f`.

## Rebuild

Open [the editable project](Published/Metro.pbip). On a different machine change File.Contents in the TMDL partitions or Power Query to the local `Published/csv` folder before refreshing. Import Activity and each Axis CSV. Use the data types in Published/Metro.SemanticModel/definition/tables. Create single-direction one-to-many relationships as follows:

- `Axis1[Hour]` → `Activity[Hour]`
- `Axis2[Day]` → `Activity[Day]`
- `Axis3[Weather]` → `Activity[Weather]`
- `Axis4[Year]` → `Activity[Year]`
- `Axis5[Month]` → `Activity[Month]`
- `Axis6[Date]` → `Activity[Date]`

An optional daily calendar is supplied in csv/calendar.csv. Replace the Date axis with this calendar for daily time intelligence, and mark Date as the date column. The saved model filters on observed dates.

Use [the measure definitions](measures.dax) and [palette](theme.json). Source facts are in `csv/fact.csv`; do not load both fact copies.

## Pages

All pages have dropdowns for Hour, Day, Weather and a title and footer. Filters are page-local. Native chart tooltips show the dimension and measure. Select a mark to cross-filter or use the eraser to clear a slicer. Standard page tabs provide navigation; no bookmark is required. For a reset bookmark, clear all selections and capture the Data state on each page.

- Executive Summary: cards for Vehicles per hour, Observed hours, Busy share, Vehicle total; column chart of Vehicles per hour by Hour; horizontal bars of Observed hours by Day.
- Deep Dive: bars of Busy share by Weather; columns of Vehicle total by Hour; table by Day and Weather with Vehicles per hour, Observed hours, Busy share, Vehicle total, Busy hours, Quiet hours.
- Details: sortable Activity table with Timestamp, Date, Hour, Day, Weather, Year, Month, Vehicles, Busy, DayType.

## Verification

After refresh and again after reopening the saved PBIX, compare [these DAX queries](Published/checks.json) with the expected values. Each row returns the measures in file order, starting at m0. 84 comparisons per run. All three page views were checked after reopening.
