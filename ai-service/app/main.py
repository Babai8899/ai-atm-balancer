from datetime import UTC, datetime

from fastapi import FastAPI, HTTPException

from .forecaster import DemandForecaster
from .optimizer import cash_value, recommend_denomination
from .schemas import RecommendRequest, RecommendResponse, TrainRequest

app = FastAPI(title="AI ATM Denomination Service", version="0.1.0")
forecaster = DemandForecaster()


def utc_now() -> datetime:
    return datetime.now(UTC).replace(tzinfo=None)


@app.get("/health")
def health() -> dict:
    return {"status": "ok", "service": "ai-atm-service"}


@app.post("/ai/train")
def train(request: TrainRequest) -> dict:
    training = forecaster.fit([item.model_dump() for item in request.transactions])
    return {"status": "trained", **training}


@app.post("/ai/recommend", response_model=RecommendResponse)
def recommend(request: RecommendRequest) -> dict:
    if request.amount % 100 != 0:
        raise HTTPException(status_code=400, detail="Amount must be a multiple of 100.")

    inventory = request.inventory.model_dump()

    if cash_value(inventory) < request.amount:
        raise HTTPException(status_code=409, detail="Insufficient total cash.")

    timestamp = request.timestamp or utc_now()
    forecast = forecaster.forecast_remaining_demand(timestamp)
    recommendation = recommend_denomination(
        amount=request.amount,
        inventory=inventory,
        forecast_demand=forecast["expected"],
    )

    if recommendation is None:
        raise HTTPException(status_code=409, detail="No valid denomination combination available.")

    notes = recommendation["notes"]

    return {
        **notes,
        "remainingInventory": recommendation["remaining"],
        "riskScore": recommendation["riskScore"],
        "forecastSnapshot": {
            **forecast,
            "predicted_current_transaction": forecaster.predict_transaction_notes(
                request.amount,
                timestamp,
            ),
        },
        "explanation": "Selected the valid denomination mix with the lowest forecast stockout risk.",
    }
