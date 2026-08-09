import uuid
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user, require_role
from app.models.user import User, UserRole
from app.schemas.product import ProductCreate, ProductUpdate, ProductOut, StockAdjustIn
from app.crud.product import (
    create_product, get_product_by_id, get_product_by_code,
    get_products, update_product, deactivate_product, adjust_stock
)

router = APIRouter(prefix="/products", tags=["Products"])

_WRITE_ROLES = (UserRole.ADMIN, UserRole.STAFF)


@router.post("/", response_model=ProductOut, status_code=201)
def add_product(
    product_in: ProductCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(*_WRITE_ROLES)),
):
    existing = get_product_by_code(db, product_in.product_code)
    if existing:
        raise HTTPException(status_code=400, detail="Product code already exists")
    return create_product(db, product_in)


@router.get("/", response_model=list[ProductOut])
def list_products(
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    low_stock_only: bool = False,
    out_of_stock_only: bool = False,
    q: str = Query("", description="Search term for name/sku/code"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_products(
        db, limit=limit, offset=offset,
        low_stock_only=low_stock_only, out_of_stock_only=out_of_stock_only, q=q
    )


@router.get("/{product_id}", response_model=ProductOut)
def get_product(
    product_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    product = get_product_by_id(db, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product


@router.put("/{product_id}", response_model=ProductOut)
def edit_product(
    product_id: uuid.UUID,
    product_in: ProductUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(*_WRITE_ROLES)),
):
    product = get_product_by_id(db, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    if product_in.product_code:
        existing = get_product_by_code(db, product_in.product_code)
        if existing and existing.id != product_id:
            raise HTTPException(status_code=400, detail="Product code already in use")
    return update_product(db, product, product_in)


@router.delete("/{product_id}", status_code=204)
def remove_product(
    product_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.ADMIN)),
):
    product = get_product_by_id(db, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    deactivate_product(db, product)


@router.post("/{product_id}/adjust-stock", response_model=ProductOut)
def adjust_product_stock(
    product_id: uuid.UUID,
    data: StockAdjustIn,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(*_WRITE_ROLES)),
):
    product = get_product_by_id(db, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    try:
        return adjust_stock(db, product, data.delta)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
