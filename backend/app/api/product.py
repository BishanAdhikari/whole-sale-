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
    limit: int = Query(100000, ge=1, le=1000000),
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


@router.get("/{product_id}/sales-summary")
def get_product_sales_summary(
    product_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    from datetime import datetime, time
    from app.models.sale import SaleItem, Sale
    
    product = get_product_by_id(db, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    items = db.query(SaleItem).filter(SaleItem.product_id == product_id).all()

    now = datetime.now()
    today_start = datetime.combine(now.date(), time.min)
    month_start = datetime(now.year, now.month, 1)
    year_start = datetime(now.year, 1, 1)

    today_units = 0
    today_rev = 0.0
    today_profit = 0.0

    month_units = 0
    month_rev = 0.0
    month_profit = 0.0

    year_units = 0
    year_rev = 0.0
    year_profit = 0.0

    recent_sales = []

    for item in items:
        sale = item.sale
        if not sale:
            continue
        
        qty = item.quantity
        rev = float(item.line_total)
        cost = float(item.cost_price if item.cost_price is not None else item.unit_price)
        prof = rev - (cost * qty)

        created_at_naive = sale.created_at.replace(tzinfo=None) if sale.created_at else None
        if created_at_naive and created_at_naive >= year_start:
            year_units += qty
            year_rev += rev
            year_profit += prof
            
            if created_at_naive >= month_start:
                month_units += qty
                month_rev += rev
                month_profit += prof
                
                if created_at_naive >= today_start:
                    today_units += qty
                    today_rev += rev
                    today_profit += prof

        recent_sales.append({
            "invoice_number": sale.invoice_number,
            "created_at": sale.created_at.isoformat(),
            "quantity": qty,
            "unit_price": float(item.unit_price),
            "line_total": rev
        })

    recent_sales.sort(key=lambda x: x["created_at"], reverse=True)

    return {
        "product_name": product.name,
        "product_code": product.product_code,
        "sku": product.sku,
        "unit": product.unit or "pcs",
        "today": {
            "units_sold": today_units,
            "revenue": today_rev,
            "profit": today_profit
        },
        "month": {
            "units_sold": month_units,
            "revenue": month_rev,
            "profit": month_profit
        },
        "year": {
            "units_sold": year_units,
            "revenue": year_rev,
            "profit": year_profit
        },
        "recent_sales": recent_sales[:10]
    }

