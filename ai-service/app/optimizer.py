from __future__ import annotations

from statistics import pstdev

NOTE_FIELDS = ("notes_100", "notes_200", "notes_500")
NOTE_VALUES = {"notes_100": 100, "notes_200": 200, "notes_500": 500}


def normalize_counts(counts: dict | None) -> dict[str, int]:
    counts = counts or {}
    return {
        "notes_100": max(0, int(counts.get("notes_100", counts.get(100, 0)) or 0)),
        "notes_200": max(0, int(counts.get("notes_200", counts.get(200, 0)) or 0)),
        "notes_500": max(0, int(counts.get("notes_500", counts.get(500, 0)) or 0)),
    }


def cash_value(counts: dict) -> int:
    normalized = normalize_counts(counts)
    return sum(normalized[field] * NOTE_VALUES[field] for field in NOTE_FIELDS)


def subtract_counts(inventory: dict, notes: dict) -> dict[str, int]:
    current = normalize_counts(inventory)
    dispense = normalize_counts(notes)
    return {field: current[field] - dispense[field] for field in NOTE_FIELDS}


def generate_combinations(amount: int, inventory: dict) -> list[dict[str, int]]:
    amount = int(amount)
    counts = normalize_counts(inventory)

    if amount <= 0 or amount % 100 != 0:
        return []

    combinations: list[dict[str, int]] = []
    max_500 = min(amount // 500, counts["notes_500"])

    for notes_500 in range(max_500, -1, -1):
        after_500 = amount - notes_500 * 500
        max_200 = min(after_500 // 200, counts["notes_200"])

        for notes_200 in range(max_200, -1, -1):
            after_200 = after_500 - notes_200 * 200

            if after_200 % 100 != 0:
                continue

            notes_100 = after_200 // 100

            if notes_100 <= counts["notes_100"]:
                combinations.append(
                    {
                        "notes_100": notes_100,
                        "notes_200": notes_200,
                        "notes_500": notes_500,
                    }
                )

    return combinations


def _stockout_pressure(remaining: dict, forecast_demand: dict) -> float:
    forecast = normalize_counts(forecast_demand)
    risk = 0.0

    for field in NOTE_FIELDS:
        expected_need = forecast[field]
        after = remaining[field]
        low_inventory_penalty = 0.3 if after == 0 else 0.12 if after <= 2 else 0
        forecast_gap = max(0, expected_need - after) / max(1, expected_need)
        risk += forecast_gap * 0.55 + low_inventory_penalty

    return risk


def _balance_penalty(remaining: dict) -> float:
    values = [remaining[field] for field in NOTE_FIELDS]
    mean = sum(values) / len(values)

    if mean == 0:
        return 0.0

    return pstdev(values) / mean


def recommend_denomination(
    amount: int,
    inventory: dict,
    forecast_demand: dict | None = None,
) -> dict | None:
    combinations = generate_combinations(amount, inventory)

    if not combinations:
        return None

    scored = []
    for notes in combinations:
        remaining = subtract_counts(inventory, notes)
        note_count = sum(notes[field] for field in NOTE_FIELDS)
        stockout_risk = _stockout_pressure(remaining, forecast_demand or {})
        balance = _balance_penalty(remaining)
        score = stockout_risk * 100 + balance * 12 + note_count * 0.15
        scored.append(
            {
                "notes": notes,
                "remaining": remaining,
                "riskScore": min(1.0, max(0.0, stockout_risk / 3)),
                "score": score,
            }
        )

    return min(scored, key=lambda item: item["score"])
