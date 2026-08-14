import uuid
from sqlalchemy.orm import Session
from app.models.expense import Expense
from app.schemas.expense import ExpenseCreate


def get_expense_by_id(db: Session, expense_id: uuid.UUID) -> Expense | None:
    return db.query(Expense).filter(Expense.id == expense_id).first()


def get_expenses(db: Session, limit: int = 50, offset: int = 0, q: str = "") -> list[Expense]:
    query = db.query(Expense)
    if q:
        query = query.filter(Expense.reason.ilike(f"%{q}%"))
    return query.order_by(Expense.expense_date.desc()).offset(offset).limit(limit).all()


def create_expense(db: Session, expense_in: ExpenseCreate) -> Expense:
    expense = Expense(**expense_in.model_dump())
    db.add(expense)
    db.commit()
    db.refresh(expense)
    return expense


def delete_expense(db: Session, expense: Expense) -> None:
    db.delete(expense)
    db.commit()
