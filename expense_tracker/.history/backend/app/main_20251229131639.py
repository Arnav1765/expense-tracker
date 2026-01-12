from sqlalchemy.orm import Session

from fastapi import FastAPI, Depends


from fastapi.middleware.cors import CORSMiddleware
from .database import SessionLocal, engine
from . import models, schemas, crud

app = FastAPI(title="Expense Tracker API")




app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="Expense Tracker API")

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

