import uuid
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.deps import get_current_user
from app.schemas.expense import ExpenseCreate, ExpenseOut
from app.crud.expense import create_expense, get_expenses, get_expense_by_id, delete_expense
from app.models.user import User

router = APIRouter(prefix="/expenses", tags=["Expenses"])


@router.post("/", response_model=ExpenseOut, status_code=201)
def add_expense(
    expense_in: ExpenseCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return create_expense(db, expense_in)


@router.get("/", response_model=list[ExpenseOut])
def list_expenses(
    limit: int = Query(100000, ge=1, le=1000000),
    offset: int = Query(0, ge=0),
    q: str = Query("", description="Search by reason"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return get_expenses(db, limit=limit, offset=offset, q=q)


@router.delete("/{expense_id}", status_code=204)
def remove_expense(
    expense_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    expense = get_expense_by_id(db, expense_id)
    if not expense:
        raise HTTPException(status_code=404, detail="Expense not found")
    delete_expense(db, expense)
