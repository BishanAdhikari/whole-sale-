import uuid
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.schemas.customer import CustomerCreate, CustomerOut, CustomerUpdate
from app.schemas.sale import SaleOut
from app.crud.customer import create_customer, get_customers, get_customer_by_id, get_customer_by_phone
from app.crud.sale import get_sales
from app.models.user import User

router = APIRouter(prefix="/customers", tags=["Customers"])


@router.post("/", response_model=CustomerOut, status_code=201)
def add_customer(
    customer_in: CustomerCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if customer_in.phone:
        existing = get_customer_by_phone(db, customer_in.phone)
        if existing:
            raise HTTPException(status_code=400, detail="Customer with this phone number already exists")
    return create_customer(db, customer_in)


@router.get("/", response_model=list[CustomerOut])
def list_customers(
    limit: int = Query(100000, ge=1, le=1000000),
    offset: int = Query(0, ge=0),
    q: str = Query("", description="Search by name or phone"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_customers(db, limit=limit, offset=offset, q=q)


@router.get("/{customer_id}", response_model=CustomerOut)
def get_customer(
    customer_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    customer = get_customer_by_id(db, customer_id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer


@router.put("/{customer_id}", response_model=CustomerOut)
def edit_customer(
    customer_id: uuid.UUID,
    customer_in: CustomerUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    customer = get_customer_by_id(db, customer_id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    if customer_in.phone:
        existing = get_customer_by_phone(db, customer_in.phone)
        if existing and existing.id != customer_id:
            raise HTTPException(status_code=400, detail="Phone number already in use")
    
    for field, value in customer_in.model_dump(exclude_unset=True).items():
        setattr(customer, field, value)
    
    db.commit()
    db.refresh(customer)
    return customer


@router.get("/{customer_id}/purchase-history", response_model=list[SaleOut])
def get_customer_purchase_history(
    customer_id: uuid.UUID,
    limit: int = Query(100000, ge=1, le=1000000),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    customer = get_customer_by_id(db, customer_id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return get_sales(db, limit=limit, offset=offset, customer_id=customer_id)


@router.delete("/{customer_id}", status_code=204)
def delete_customer(
    customer_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    customer = get_customer_by_id(db, customer_id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    customer.is_active = False
    db.commit()

