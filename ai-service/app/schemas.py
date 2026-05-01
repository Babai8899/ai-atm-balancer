from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field


class NoteCounts(BaseModel):
    notes_100: int = Field(default=0, ge=0)
    notes_200: int = Field(default=0, ge=0)
    notes_500: int = Field(default=0, ge=0)


class TransactionRecord(NoteCounts):
    atmId: str = "ATM-001"
    timestamp: datetime
    amount: int = Field(gt=0)
    source: str = "uploaded"


class TrainRequest(BaseModel):
    transactions: list[TransactionRecord]


class RecommendRequest(BaseModel):
    amount: int = Field(gt=0)
    atmId: str = "ATM-001"
    timestamp: datetime | None = None
    inventory: NoteCounts


class RecommendResponse(NoteCounts):
    remainingInventory: NoteCounts
    riskScore: float = Field(ge=0, le=1)
    forecastSnapshot: dict[str, Any]
    explanation: str
