import uuid
from decimal import Decimal
from sqlalchemy import select, func
from sqlalchemy.orm import Session
from fastapi import HTTPException

from app.models.sale import Sale, SaleItem
from app.models.product import Product
from app.schemas.sale import SaleCreate


def _next_invoice_number(db: Session) -> str:
    count = db.query(func.count(Sale.id)).scalar() or 0
    return f"RBA-{count + 1:04d}"


def checkout_sale(db: Session, sale_in: SaleCreate, created_by: uuid.UUID) -> Sale:
    sale = Sale(
        customer_id=sale_in.customer_id,
        discount=sale_in.discount,
        payment_method=sale_in.payment_method,
        payment_status="pending" if sale_in.payment_method == "pending" else "paid",
        created_by=created_by,
        subtotal=Decimal("0"),
        total=Decimal("0")
    )
    db.add(sale)
    db.flush()

    running_subtotal = Decimal("0")

    for item_in in sale_in.line_items:
        # with_for_update() locks the selected product row for checkout to prevent overselling
        product = (
            db.execute(
                select(Product)
                .where(Product.id == item_in.product_id)
                .with_for_update()
            )
            .scalars()
            .first()
        )

        if not product or not product.is_active:
            db.rollback()
            raise HTTPException(
                status_code=400,
                detail=f"Product '{item_in.product_id}' not found or inactive."
            )

        if product.quantity < item_in.quantity:
            db.rollback()
            raise HTTPException(
                status_code=409,
                detail=f"Insufficient stock. Only {product.quantity} units available for '{product.name}'."
            )

        unit_price = item_in.unit_price if item_in.unit_price is not None else product.selling_price
        line_total = unit_price * item_in.quantity
        running_subtotal += line_total

        # Decrease inventory stock
        product.quantity -= item_in.quantity

        sale_item = SaleItem(
            sale_id=sale.id,
            product_id=product.id,
            product_name=product.name,
            sku=product.sku or product.product_code,
            quantity=item_in.quantity,
            unit_price=unit_price,
            cost_price=product.cost_price,
            line_total=line_total
        )
        db.add(sale_item)

    sale.subtotal = running_subtotal
    sale.total = max(Decimal("0"), running_subtotal - sale_in.discount)
    sale.invoice_number = _next_invoice_number(db)

    try:
        db.commit()
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Failed to commit sale transaction: {str(e)}"
        )

    db.refresh(sale)
    return sale


def get_sale_by_id(db: Session, sale_id: uuid.UUID) -> Sale | None:
    return db.query(Sale).filter(Sale.id == sale_id).first()


def get_sales(db: Session, limit: int = 50, offset: int = 0, customer_id: uuid.UUID | None = None) -> list[Sale]:
    query = db.query(Sale)
    if customer_id:
        query = query.filter(Sale.customer_id == customer_id)
    return query.order_by(Sale.created_at.desc()).offset(offset).limit(limit).all()
