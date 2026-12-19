# Data dictionary

Oct 2012 – Sep 2018 · 48,204 source rows in the extract · 40,575 hours after preparation.

Use local timestamps from October 2, 2012 through September 30, 2018. Repeated weather rows have identical counts within each timestamp. Keep one count per local timestamp and classify weather using the precedence in the dictionary. The source lacks UTC offsets, so repeated daylight-saving hours cannot be separated. Missing hours are not imputed. Cards compare the last two selected months; gaps and partial months affect totals. Busy means at least 5,000 vehicles per hour, not a speed or congestion threshold.

## Raw Data

- **holiday** (str, 0 missing): Holiday label when supplied
- **temp** (float64, 0 missing): Recorded temperature, kelvin
- **rain_1h** (float64, 0 missing): Recorded hourly rain in mm
- **snow_1h** (float64, 0 missing): Recorded hourly snow in mm
- **clouds_all** (int64, 0 missing): Cloud cover in percent
- **weather_main** (str, 0 missing): Weather category
- **weather_description** (str, 0 missing): Weather narrative
- **date_time** (str, 0 missing): Local timestamp
- **traffic_volume** (int64, 0 missing): Hourly westbound traffic count

## Cleaned Data

- **Timestamp** (str, 0 missing): Local timestamp, unique after merging repeated weather records
- **Date** (str, 0 missing): Observed local calendar date
- **Hour** (str, 0 missing): Start of hour in 24-hour time
- **Day** (str, 0 missing): Weekday name with Monday-first sort key
- **Weather** (str, 0 missing): Grouped weather; snow, wet, reduced visibility, clouds, clear, other in precedence order
- **Year** (int32, 0 missing): Calendar year
- **Month** (str, 0 missing): Calendar month with year
- **Vehicles** (int64, 0 missing): Westbound vehicle count during the observed hour
- **Busy** (int64, 0 missing): 1 at 5,000 vehicles or more; descriptive threshold, not a capacity rating
- **DayType** (str, 0 missing): Weekend is Saturday or Sunday
- **Labels** (int64, 0 missing): Source rows for this timestamp
- **Quiet** (int64, 0 missing): 1 below 1,000 vehicles; not a measure of safety
