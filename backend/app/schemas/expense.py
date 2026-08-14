import uuid
from decimal import Decimal
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class ExpenseCreate(BaseModel):
    reason: str
    amount: Decimal = Field(..., gt=0, description="Amount must be positive")
    expense_date: Optional[datetime] = None


class ExpenseOut(BaseModel):
    id: uuid.UUID
    reason: str
    amount: Decimal
    expense_date: datetime
    created_at: datetime

    class Config:
        from_attributes = True
