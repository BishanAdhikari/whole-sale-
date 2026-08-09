import uuid
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user, require_role
from app.models.user import User, UserRole
from app.schemas.sale import SaleCreate, SaleOut
from app.crud.sale import checkout_sale, get_sale_by_id, get_sales

router = APIRouter(prefix="/sales", tags=["Sales"])

_WRITE_ROLES = (UserRole.ADMIN, UserRole.STAFF)


@router.post("/checkout", response_model=SaleOut, status_code=201)
def checkout(
    sale_in: SaleCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(*_WRITE_ROLES)),
):
    return checkout_sale(db, sale_in, created_by=current_user.id)


@router.get("/", response_model=list[SaleOut])
def list_sales(
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    customer_id: uuid.UUID = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_sales(db, limit=limit, offset=offset, customer_id=customer_id)


@router.get("/{sale_id}", response_model=SaleOut)
def get_sale(
    sale_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    sale = get_sale_by_id(db, sale_id)
    if not sale:
        raise HTTPException(status_code=404, detail="Sale not found")
    return sale
