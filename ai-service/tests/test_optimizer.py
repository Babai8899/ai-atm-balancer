from app.optimizer import cash_value, generate_combinations, recommend_denomination, subtract_counts


def test_generate_combinations_returns_exact_amounts():
    combinations = generate_combinations(
        900,
        {"notes_100": 10, "notes_200": 10, "notes_500": 10},
    )

    assert combinations
    assert all(cash_value(item) == 900 for item in combinations)


def test_generate_combinations_rejects_impossible_amounts():
    assert generate_combinations(750, {"notes_100": 10, "notes_200": 10, "notes_500": 10}) == []
    assert generate_combinations(500, {"notes_100": 1, "notes_200": 0, "notes_500": 0}) == []


def test_optimizer_preserves_forecast_needed_note_when_possible():
    recommendation = recommend_denomination(
        500,
        {"notes_100": 20, "notes_200": 20, "notes_500": 1},
        {"notes_100": 5, "notes_200": 5, "notes_500": 5},
    )

    assert recommendation is not None
    assert recommendation["notes"]["notes_500"] == 0


def test_subtract_counts_updates_each_note_type():
    assert subtract_counts(
        {"notes_100": 4, "notes_200": 3, "notes_500": 2},
        {"notes_100": 1, "notes_200": 2, "notes_500": 0},
    ) == {"notes_100": 3, "notes_200": 1, "notes_500": 2}
