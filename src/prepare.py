"""One westbound traffic count per observed local timestamp. Author: Chitrang."""
from pathlib import Path
import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
raw_fields = {"holiday":"Holiday label when supplied", "temp":"Recorded temperature, kelvin",
              "rain_1h":"Recorded hourly rain in mm", "snow_1h":"Recorded hourly snow in mm",
              "clouds_all":"Cloud cover in percent", "weather_main":"Weather category",
              "weather_description":"Weather narrative", "date_time":"Local timestamp",
              "traffic_volume":"Hourly westbound traffic count"}
fields = {
    "Timestamp":"Local timestamp, unique after merging repeated weather records",
    "Date":"Observed local calendar date", "Hour":"Start of hour in 24-hour time",
    "Day":"Weekday name with Monday-first sort key",
    "Weather":"Grouped weather; snow, wet, reduced visibility, clouds, clear, other in precedence order",
    "Year":"Calendar year", "Month":"Calendar month with year",
    "Vehicles":"Westbound vehicle count during the observed hour",
    "Busy":"1 at 5,000 vehicles or more; descriptive threshold, not a capacity rating",
    "DayType":"Weekend is Saturday or Sunday", "Labels":"Source rows for this timestamp",
    "Quiet":"1 below 1,000 vehicles; not a measure of safety",
}


def prepare():
    raw = pd.read_csv(ROOT / "data/raw/traffic.csv.gz", keep_default_na=False)
    groups = raw.groupby("date_time")
    assert groups.traffic_volume.nunique().eq(1).all()
    priority = {"Snow":0, "Rain":1, "Drizzle":1, "Thunderstorm":1, "Squall":1,
                "Fog":2, "Haze":2, "Mist":2, "Smoke":2, "Clouds":3, "Clear":4}
    weather = raw.weather_main.map(priority).fillna(5).groupby(raw.date_time).min()
    names = ["Snow", "Rain or storm", "Low visibility", "Clouds", "Clear", "Other"]
    data = groups.traffic_volume.first().to_frame("Vehicles")
    data["Weather"] = weather.map(dict(enumerate(names)))
    data["Labels"] = groups.size()
    data = data.rename_axis("Timestamp").reset_index()
    stamp = pd.to_datetime(data.Timestamp)
    data["Date"] = stamp.dt.strftime("%Y-%m-%d")
    data["Hour"] = stamp.dt.strftime("%H:00")
    data["Day"] = stamp.dt.strftime("%u %a")
    data["DayType"] = np.where(stamp.dt.weekday < 5, "Weekday", "Weekend")
    data["Year"] = stamp.dt.year
    data["Month"] = stamp.dt.strftime("%Y-%m")
    data["Busy"] = data.Vehicles.ge(5000).astype(int)
    data["Quiet"] = data.Vehicles.lt(1000).astype(int)
    assert data.Labels.sum() == len(raw) and data.Vehicles.ge(0).all()
    return raw, data[list(fields)]


def benchmark(data):
    train, test = data[data.Year < 2018], data[data.Year == 2018]
    typical = train.groupby(["Day", "Hour"]).Vehicles.median().rename("Expected")
    scored = test.join(typical, on=["Day", "Hour"], validate="many_to_one")
    assert scored.Expected.notna().all()
    return {"holdout_hours":len(scored), "calendar_mae":float((scored.Expected-scored.Vehicles).abs().mean()),
            "baseline_mae":float((scored.Vehicles-train.Vehicles.median()).abs().mean())}


def findings(data):
    hours = data[data.DayType == "Weekday"].groupby("Hour").Vehicles.mean()
    days = data.groupby("DayType").Vehicles.mean()
    result = benchmark(data)
    return [
        f"The busiest weekday hour starts at {hours.idxmax()}, averaging {hours.max():,.0f} vehicles. The lightest starts at {hours.idxmin()}, averaging {hours.min():,.0f}.",
        f"Weekdays average {days.Weekday:,.0f} vehicles per hour versus {days.Weekend:,.0f} on weekends.",
        f"{data.Busy.sum():,} of {len(data):,} observed hours reached 5,000 vehicles. This is a planning threshold, not a congestion measure.",
        f"On {result['holdout_hours']:,} held-out hours in 2018, the day-and-hour median missed by {result['calendar_mae']:,.0f} vehicles on average versus {result['baseline_mae']:,.0f} for a single median.",
    ]


if __name__ == "__main__":
    source, clean = prepare()
    clean.to_csv(ROOT / "data/clean/records.csv", index=False)
    print(*findings(clean), sep="\n")
