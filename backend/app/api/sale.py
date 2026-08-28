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
    limit: int = Query(100000, ge=1, le=1000000),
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


@router.delete("/{sale_id}", status_code=204)
def delete_sale(
    sale_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    from app.models.sale import Sale
    from app.models.product import Product
    
    sale = db.query(Sale).filter(Sale.id == sale_id).first()
    if not sale:
        raise HTTPException(status_code=404, detail="Sale not found")
        
    # Revert stock deductions
    for item in sale.line_items:
        if item.product_id:
            product = db.query(Product).filter(Product.id == item.product_id).first()
            if product:
                product.quantity += item.quantity
                
    db.delete(sale)
    db.commit()


@router.put("/{sale_id}/pay", response_model=SaleOut)
def mark_sale_as_paid(
    sale_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    sale = get_sale_by_id(db, sale_id)
    if not sale:
        raise HTTPException(status_code=404, detail="Sale not found")
    sale.payment_status = "paid"
    sale.payment_method = "cash"
    db.commit()
    db.refresh(sale)
    return sale


