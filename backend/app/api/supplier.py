import uuid
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.deps import get_current_user
from app.schemas.supplier import SupplierCreate, SupplierUpdate, SupplierOut, SupplierPurchaseCreate, SupplierPurchaseOut
from app.crud.supplier import (
    create_supplier, get_supplier_by_id, get_suppliers, update_supplier,
    create_supplier_purchase, get_supplier_purchases
)
from app.models.user import User

router = APIRouter(prefix="/suppliers", tags=["Suppliers"])


@router.post("/", response_model=SupplierOut, status_code=201)
def add_supplier(
    supplier_in: SupplierCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return create_supplier(db, supplier_in)


@router.get("/", response_model=list[SupplierOut])
def list_suppliers(
    limit: int = Query(100000, ge=1, le=1000000),
    offset: int = Query(0, ge=0),
    q: str = Query("", description="Search suppliers"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return get_suppliers(db, limit=limit, offset=offset, q=q)


@router.put("/{supplier_id}", response_model=SupplierOut)
def edit_supplier(
    supplier_id: uuid.UUID,
    supplier_in: SupplierUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    supplier = get_supplier_by_id(db, supplier_id)
    if not supplier:
        raise HTTPException(status_code=404, detail="Supplier not found")
    return update_supplier(db, supplier, supplier_in)


@router.post("/purchases", response_model=SupplierPurchaseOut, status_code=201)
def add_supplier_purchase(
    purchase_in: SupplierPurchaseCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return create_supplier_purchase(db, purchase_in)


@router.get("/purchases", response_model=list[SupplierPurchaseOut])
def list_supplier_purchases(
    limit: int = Query(100000, ge=1, le=1000000),
    offset: int = Query(0, ge=0),
    supplier_id: Optional[uuid.UUID] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return get_supplier_purchases(db, limit=limit, offset=offset, supplier_id=supplier_id)


@router.delete("/{supplier_id}", status_code=204)
def delete_supplier(
    supplier_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    supplier = get_supplier_by_id(db, supplier_id)
    if not supplier:
        raise HTTPException(status_code=404, detail="Supplier not found")
    supplier.is_active = False
    db.commit()


@router.delete("/purchases/{purchase_id}", status_code=204)
def delete_purchase(
    purchase_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    from app.models.supplier import SupplierPurchase
    from app.models.product import Product
    
    purchase = db.query(SupplierPurchase).filter(SupplierPurchase.id == purchase_id).first()
    if not purchase:
        raise HTTPException(status_code=404, detail="Purchase log not found")
        
    # Revert stock additions
    for item in purchase.line_items:
        if item.product_id:
            product = db.query(Product).filter(Product.id == item.product_id).first()
            if product:
                product.quantity = max(0, product.quantity - item.quantity)
                
    db.delete(purchase)
    db.commit()


@router.put("/purchases/{purchase_id}", response_model=SupplierPurchaseOut)
def edit_supplier_purchase(
    purchase_id: uuid.UUID,
    purchase_in: SupplierPurchaseCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    from app.models.supplier import SupplierPurchase
    from app.crud.supplier import update_supplier_purchase
    
    purchase = db.query(SupplierPurchase).filter(SupplierPurchase.id == purchase_id).first()
    if not purchase:
        raise HTTPException(status_code=404, detail="Purchase log not found")
        
    return update_supplier_purchase(db, purchase, purchase_in)


