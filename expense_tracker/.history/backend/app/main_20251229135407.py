from sqlalchemy.orm import Session

from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware

from .database import SessionLocal, engine
from . import models, schemas, crud
from fastapi import HTTPException

app = FastAPI(title="Expense Tracker API")


app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


models.Base.metadata.create_all(bind=engine)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@app.post("/expenses", response_model=schemas.ExpenseResponse)
def add_expense(
    expense: schemas.ExpenseCreate,
    db: Session = Depends(get_db)
):
    return crud.create_expense(db, expense)

@app.get("/expenses", response_model=list[schemas.ExpenseResponse])
def list_expenses(db: Session = Depends(get_db)):
    return crud.get_expenses(db)

@app.get("/analytics/categories", tags=["Analytics"])
def category_totals(db: Session = Depends(get_db)):
    return crud.get_category_totals(db)


@app.get("/analytics/monthly", tags=["Analytics"])
def monthly_totals(db: Session = Depends(get_db)):
    return crud.get_monthly_totals(db)



@app.delete("/expenses/{expense_id}", tags=["Expenses"])
def delete_expense(expense_id: int, db: Session = Depends(get_db)):
    expense = crud.delete_expense(db, expense_id)
    if expense is None:
        raise HTTPException(status_code=404, detail="Expense not found")
    return {"message": "Expense deleted"}


@app.put("/expenses/{expense_id}", response_model=schemas.ExpenseResponse, tags=["Expenses"])
def update_expense(
    expense_id: int,
    updated_expense: schemas.ExpenseCreate,
    db: Session = Depends(get_db),
):
    expense = crud.update_expense(db, expense_id, updated_expense)
    if expense is None:
        raise HTTPException(status_code=404, detail="Expense not found")
    return expense
