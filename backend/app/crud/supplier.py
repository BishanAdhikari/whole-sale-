import uuid
from sqlalchemy.orm import Session
from fastapi import HTTPException
from app.models.supplier import Supplier, SupplierPurchase, SupplierPurchaseItem
from app.models.product import Product
from app.schemas.supplier import SupplierCreate, SupplierUpdate, SupplierPurchaseCreate


def get_supplier_by_id(db: Session, supplier_id: uuid.UUID) -> Supplier | None:
    return db.query(Supplier).filter(Supplier.id == supplier_id).first()


def get_suppliers(db: Session, limit: int = 1000, offset: int = 0, q: str = "") -> list[Supplier]:
    query = db.query(Supplier).filter(Supplier.is_active == True)
    if q:
        search_term = f"%{q.strip()}%"
        query = query.filter(
            Supplier.name.ilike(search_term) |
            (Supplier.phone.isnot(None) & Supplier.phone.ilike(search_term)) |
            (Supplier.contact_person.isnot(None) & Supplier.contact_person.ilike(search_term))
        )
    return query.order_by(Supplier.created_at.desc()).offset(offset).limit(limit).all()


def create_supplier(db: Session, supplier_in: SupplierCreate) -> Supplier:
    supplier = Supplier(**supplier_in.model_dump())
    db.add(supplier)
    db.commit()
    db.refresh(supplier)
    return supplier


def update_supplier(db: Session, supplier: Supplier, supplier_in: SupplierUpdate) -> Supplier:
    for field, value in supplier_in.model_dump(exclude_unset=True).items():
        setattr(supplier, field, value)
    db.commit()
    db.refresh(supplier)
    return supplier


def create_supplier_purchase(db: Session, purchase_in: SupplierPurchaseCreate) -> SupplierPurchase:
    purchase = SupplierPurchase(
        supplier_id=purchase_in.supplier_id,
        bill_number=purchase_in.bill_number,
        total_amount=0
    )
    db.add(purchase)
    db.flush()

    running_total = 0

    for item_in in purchase_in.line_items:
        product = db.query(Product).filter(Product.id == item_in.product_id, Product.is_active == True).with_for_update().first()
        if not product:
            db.rollback()
            raise HTTPException(
                status_code=400,
                detail=f"Product with ID '{item_in.product_id}' not found or is inactive."
            )

        line_total = item_in.unit_cost * item_in.quantity
        running_total += line_total

        # Buying stock: Stock increases, cost price is updated!
        product.quantity += item_in.quantity
        product.cost_price = item_in.unit_cost

        purchase_item = SupplierPurchaseItem(
            purchase_id=purchase.id,
            product_id=product.id,
            product_name=product.name,
            quantity=item_in.quantity,
            unit_cost=item_in.unit_cost,
            line_total=line_total
        )
        db.add(purchase_item)

    purchase.total_amount = running_total

    try:
        db.commit()
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Failed to save supplier purchase transaction: {str(e)}"
        )

    db.refresh(purchase)
    return purchase


def get_supplier_purchases(db: Session, limit: int = 50, offset: int = 0, supplier_id: uuid.UUID | None = None) -> list[SupplierPurchase]:
    query = db.query(SupplierPurchase)
    if supplier_id:
        query = query.filter(SupplierPurchase.supplier_id == supplier_id)
    return query.order_by(SupplierPurchase.purchase_date.desc()).offset(offset).limit(limit).all()


def update_supplier_purchase(db: Session, purchase: SupplierPurchase, purchase_in: SupplierPurchaseCreate) -> SupplierPurchase:
    # 1. Revert old stock additions
    for item in purchase.line_items:
        if item.product_id:
            product = db.query(Product).filter(Product.id == item.product_id).with_for_update().first()
            if product:
                product.quantity -= item.quantity

    # 2. Clear old purchase items
    purchase.line_items.clear()
    db.flush()

    # 3. Apply new purchase items & details
    purchase.supplier_id = purchase_in.supplier_id
    purchase.bill_number = purchase_in.bill_number

    running_total = 0
    for item_in in purchase_in.line_items:
        product = db.query(Product).filter(Product.id == item_in.product_id, Product.is_active == True).with_for_update().first()
        if not product:
            db.rollback()
            raise HTTPException(
                status_code=400,
                detail=f"Product with ID '{item_in.product_id}' not found or is inactive."
            )

        line_total = item_in.unit_cost * item_in.quantity
        running_total += line_total

        # Buying stock: Stock increases, cost price is updated!
        product.quantity += item_in.quantity
        product.cost_price = item_in.unit_cost

        purchase_item = SupplierPurchaseItem(
            purchase_id=purchase.id,
            product_id=product.id,
            product_name=product.name,
            quantity=item_in.quantity,
            unit_cost=item_in.unit_cost,
            line_total=line_total
        )
        db.add(purchase_item)

    purchase.total_amount = running_total

    try:
        db.commit()
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Failed to update purchase transaction: {str(e)}"
        )

    db.refresh(purchase)
    return purchase

