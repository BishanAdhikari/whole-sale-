import uuid
from sqlalchemy.orm import Session
from app.models.product import Product
from app.schemas.product import ProductCreate, ProductUpdate


def get_product_by_id(db: Session, product_id: uuid.UUID) -> Product | None:
    return db.query(Product).filter(Product.id == product_id, Product.is_active == True).first()


def get_product_by_code(db: Session, product_code: str) -> Product | None:
    return db.query(Product).filter(Product.product_code == product_code, Product.is_active == True).first()


def get_products(
    db: Session,
    limit: int = 1000,
    offset: int = 0,
    low_stock_only: bool = False,
    out_of_stock_only: bool = False,
    q: str = ""
) -> list[Product]:
    query = db.query(Product).filter(Product.is_active == True)
    
    if q:
        query = query.filter(
            Product.name.ilike(f"%{q}%") | 
            Product.product_code.ilike(f"%{q}%") | 
            (Product.sku.ilike(f"%{q}%") if Product.sku else False)
        )
    if out_of_stock_only:
        query = query.filter(Product.quantity <= 0)
    elif low_stock_only:
        query = query.filter(Product.quantity <= Product.reorder_threshold)
        
    return query.offset(offset).limit(limit).all()


def create_product(db: Session, product_in: ProductCreate) -> Product:
    data = product_in.model_dump()
    if not data.get("product_code"):
        import random
        while True:
            code = f"PROD-{''.join(random.choices('0123456789', k=6))}"
            existing = db.query(Product).filter(Product.product_code == code).first()
            if not existing:
                data["product_code"] = code
                break
    if data.get("selling_price") is None:
        data["selling_price"] = 0.0

    db_product = Product(**data)
    db.add(db_product)
    db.commit()
    db.refresh(db_product)
    return db_product


def update_product(db: Session, product: Product, product_in: ProductUpdate) -> Product:
    for field, value in product_in.model_dump(exclude_unset=True).items():
        setattr(product, field, value)
    db.commit()
    db.refresh(product)
    return product


def deactivate_product(db: Session, product: Product) -> Product:
    product.is_active = False
    db.commit()
    db.refresh(product)
    return product


def adjust_stock(db: Session, product: Product, delta: int) -> Product:
    new_qty = product.quantity + delta
    if new_qty < 0:
        raise ValueError(f"Adjustment would result in negative stock ({new_qty}). Current: {product.quantity}")
    product.quantity = new_qty
    db.commit()
    db.refresh(product)
    return product
