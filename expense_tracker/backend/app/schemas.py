from pydantic import BaseModel
from datetime import date, datetime

class ExpenseCreate(BaseModel):
    amount: float
    category: str
    description: str | None = None
    date: date

class ExpenseResponse(ExpenseCreate):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True
