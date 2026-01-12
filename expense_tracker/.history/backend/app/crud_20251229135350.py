from sqlalchemy.orm import Session
from . import models, schemas


def create_expense(db: Session, expense: schemas.ExpenseCreate):
    db_expense = models.Expense(**expense.model_dump())
    db.add(db_expense)
    db.commit()
    db.refresh(db_expense)
    return db_expense

def get_expenses(db: Session):
    return db.query(models.Expense).order_by(models.Expense.date.desc()).all()

from sqlalchemy import func
from datetime import date

def get_category_totals(db: Session):
    results = (
        db.query(
            models.Expense.category,
            func.sum(models.Expense.amount)
        )
        .group_by(models.Expense.category)
        .all()
    )

    return {category: total for category, total in results}


def get_monthly_totals(db: Session):
    results = (
        db.query(
            func.strftime("%Y-%m", models.Expense.date),
            func.sum(models.Expense.amount)
        )
        .group_by(func.strftime("%Y-%m", models.Expense.date))
        .order_by(func.strftime("%Y-%m", models.Expense.date))
        .all()
    )

    return {month: total for month, total in results}

def delete_expense(db: Session, expense_id: int):
    expense = db.query(models.Expense).filter(models.Expense.id == expense_id).first()
    if expense is None:
        return None

    db.delete(expense)
    db.commit()
    return expense


def update_expense(db: Session, expense_id: int, updated_data: schemas.ExpenseCreate):
    expense = db.query(models.Expense).filter(models.Expense.id == expense_id).first()
    if expense is None:
        return None

    for field, value in updated_data.model_dump().items():
        setattr(expense, field, value)

    db.commit()
    db.refresh(expense)
    return expense

