from __future__ import annotations

from datetime import UTC, datetime
from typing import Any

try:
    import pandas as pd
    from sklearn.ensemble import RandomForestRegressor
    from sklearn.multioutput import MultiOutputRegressor
except Exception:  # pragma: no cover - optional runtime fallback
    pd = None
    RandomForestRegressor = None
    MultiOutputRegressor = None

from .optimizer import NOTE_FIELDS, normalize_counts


def _utc_now() -> datetime:
    return datetime.now(UTC).replace(tzinfo=None)


class DemandForecaster:
    def __init__(self) -> None:
        self.records: list[dict[str, Any]] = []
        self.model = None
        self.trained_at: datetime | None = None
        self.model_type = "untrained"

    def fit(self, transactions: list[dict[str, Any]]) -> dict[str, Any]:
        self.records = [self._normalize_record(item) for item in transactions]
        self.trained_at = _utc_now()
        self.model = None
        self.model_type = "historical-average"

        if pd is not None and RandomForestRegressor is not None and len(self.records) >= 20:
            df = pd.DataFrame(self.records)
            features = self._feature_frame(df)
            target = df[list(NOTE_FIELDS)]
            regressor = RandomForestRegressor(
                n_estimators=80,
                random_state=42,
                min_samples_leaf=2,
            )
            self.model = MultiOutputRegressor(regressor).fit(features, target)
            self.model_type = "random-forest"

        return {
            "trained_records": len(self.records),
            "trained_at": self.trained_at.isoformat(),
            "model_type": self.model_type,
        }

    def forecast_remaining_demand(self, when: datetime | None = None) -> dict[str, Any]:
        when = when or _utc_now()

        if not self.records:
            return {
                "expected": normalize_counts({}),
                "model_type": self.model_type,
                "trained_records": 0,
                "trained_at": None,
            }

        expected = self._historical_remaining_average(when)

        return {
            "expected": expected,
            "model_type": self.model_type,
            "trained_records": len(self.records),
            "trained_at": self.trained_at.isoformat() if self.trained_at else None,
            "remaining_from_hour": when.hour,
        }

    def predict_transaction_notes(self, amount: int, when: datetime | None = None) -> dict[str, int]:
        when = when or _utc_now()

        if self.model is None or pd is None:
            return normalize_counts({})

        features = pd.DataFrame(
            [
                {
                    "hour": when.hour,
                    "day_of_week": when.weekday(),
                    "amount": amount,
                    "remaining_day_hours": max(0, 23 - when.hour),
                }
            ]
        )
        prediction = self.model.predict(features)[0]

        return {
            field: max(0, int(round(prediction[index])))
            for index, field in enumerate(NOTE_FIELDS)
        }

    def _historical_remaining_average(self, when: datetime) -> dict[str, int]:
        by_date: dict[str, dict[str, int]] = {}

        for record in self.records:
            timestamp = record["timestamp"]
            if timestamp.time() < when.time():
                continue

            date_key = timestamp.date().isoformat()
            by_date.setdefault(date_key, normalize_counts({}))

            for field in NOTE_FIELDS:
                by_date[date_key][field] += record[field]

        if not by_date:
            return normalize_counts({})

        return {
            field: int(round(sum(day[field] for day in by_date.values()) / len(by_date)))
            for field in NOTE_FIELDS
        }

    def _normalize_record(self, item: dict[str, Any]) -> dict[str, Any]:
        timestamp = item.get("timestamp")

        if isinstance(timestamp, str):
            timestamp = datetime.fromisoformat(timestamp.replace("Z", "+00:00")).replace(tzinfo=None)
        elif timestamp is None:
            timestamp = _utc_now()

        counts = normalize_counts(item)

        return {
            "timestamp": timestamp,
            "amount": int(item.get("amount", 0) or 0),
            **counts,
        }

    def _feature_frame(self, df):
        features = pd.DataFrame()
        features["hour"] = df["timestamp"].dt.hour
        features["day_of_week"] = df["timestamp"].dt.dayofweek
        features["amount"] = df["amount"]
        features["remaining_day_hours"] = 23 - df["timestamp"].dt.hour
        return features
