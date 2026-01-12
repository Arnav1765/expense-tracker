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
