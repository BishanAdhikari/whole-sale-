import pytest
from decimal import Decimal
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.database import Base
from app.models.user import User, UserRole
from app.models.product import Product
from app.models.customer import Customer
from app.models.sale import Sale, SaleItem
from app.models.supplier import Supplier, SupplierPurchase, SupplierPurchaseItem
from app.schemas.sale import SaleCreate, SaleItemCreate
from app.crud.sale import checkout_sale
from app.crud.product import create_product
from app.crud.customer import create_customer
from app.schemas.product import ProductCreate
from app.schemas.customer import CustomerCreate
from app.core.config import settings

# Test database safety guard
if "wholesale" in settings.DATABASE_URL or "rb_adhikari_stores_db" in settings.DATABASE_URL:
    raise RuntimeError(
        "TEST ERROR: Running tests on production/main database is forbidden to prevent data loss! "
        "Please specify a test database instead (e.g. DATABASE_URL=postgresql://postgres@localhost/wholesale_test pytest)"
    )

# Test database session setup
engine = create_engine(settings.DATABASE_URL)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


@pytest.fixture(scope="module")
def db():
    # Make sure tables exist
    Base.metadata.create_all(bind=engine)
    session = TestingSessionLocal()
    try:
        # Clear tables if they have dirty records
        session.query(SupplierPurchaseItem).delete()
        session.query(SupplierPurchase).delete()
        session.query(Supplier).delete()
        session.query(SaleItem).delete()
        session.query(Sale).delete()
        session.query(Product).delete()
        session.query(Customer).delete()
        session.query(User).delete()
        session.commit()
        yield session
    finally:
        # Re-seed default admin user so developer can log in after tests run
        from app.core.security import hash_password
        admin = User(
            full_name="Wholesale Stores Admin",
            email="admin@wholesale.com",
            hashed_password=hash_password("wholesale123"),
            role=UserRole.ADMIN,
            is_active=True
        )
        session.add(admin)
        try:
            session.commit()
        except Exception:
            session.rollback()
        session.close()


def test_wholesale_stores_workflow(db):
    # Setup test User
    user = User(
        full_name="Admin User",
        email="test_admin@example.com",
        hashed_password="fakehashpassword",
        role=UserRole.ADMIN
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    # Test 1 — Product (Create: Product A, Price = Rs. 100, Stock = 10)
    p_in = ProductCreate(
        name="Product A",
        product_code="PROD-A",
        sku="SKU-A",
        selling_price=Decimal("100.00"),
        quantity=10,
        reorder_threshold=2
    )
    product_a = create_product(db, p_in)
    assert product_a.name == "Product A"
    assert product_a.quantity == 10
    assert product_a.selling_price == Decimal("100.00")

    # Test 2 — Customer (Create: Customer Ram Sharma)
    c_in = CustomerCreate(
        full_name="Ram Sharma",
        phone="9876543210",
        address="Kathmandu"
    )
    customer = create_customer(db, c_in)
    assert customer.full_name == "Ram Sharma"

    # Test 3 — Sale (Sell: Product A x 3)
    sale_in = SaleCreate(
        customer_id=customer.id,
        discount=Decimal("0"),
        payment_method="cash",
        line_items=[
            SaleItemCreate(product_id=product_a.id, quantity=3)
        ]
    )
    sale = checkout_sale(db, sale_in, created_by=user.id)

    # Verify: Sale created, Customer linked, Product stock = 7
    assert sale.invoice_number.startswith("RBA-")
    assert sale.customer_id == customer.id
    assert sale.total == Decimal("300.00")

    db.refresh(product_a)
    assert product_a.quantity == 7

    # Test 4 — Customer history (Verify purchase appears: Product A x 3)
    db.refresh(customer)
    customer_sales = db.query(Sale).filter(Sale.customer_id == customer.id).all()
    assert len(customer_sales) == 1
    assert customer_sales[0].line_items[0].product_name == "Product A"
    assert customer_sales[0].line_items[0].quantity == 3
    assert customer_sales[0].total == Decimal("300.00")

    # Test 5 — Stock protection (Try to sell: Product A x 8 when only 7 are available)
    from fastapi import HTTPException
    sale_insufficient = SaleCreate(
        customer_id=customer.id,
        discount=Decimal("0"),
        payment_method="cash",
        line_items=[
            SaleItemCreate(product_id=product_a.id, quantity=8)
        ]
    )
    with pytest.raises(HTTPException) as excinfo:
        checkout_sale(db, sale_insufficient, created_by=user.id)
    assert excinfo.value.status_code == 409
    assert "Insufficient stock" in excinfo.value.detail

    # Verify stock remains 7
    db.refresh(product_a)
    assert product_a.quantity == 7

    # Test 6 — Multiple products (Create sale with multiple products)
    p_in_b = ProductCreate(
        name="Product B",
        product_code="PROD-B",
        sku="SKU-B",
        selling_price=Decimal("50.00"),
        quantity=5,
        reorder_threshold=1
    )
    product_b = create_product(db, p_in_b)

    sale_multi = SaleCreate(
        customer_id=customer.id,
        discount=Decimal("20.00"),  # Apply Rs. 20 discount
        payment_method="qr",
        line_items=[
            SaleItemCreate(product_id=product_a.id, quantity=2),  # 2 * 100 = 200
            SaleItemCreate(product_id=product_b.id, quantity=3)   # 3 * 50 = 150
        ]
    )
    sale2 = checkout_sale(db, sale_multi, created_by=user.id)
    assert sale2.subtotal == Decimal("350.00")
    assert sale2.discount == Decimal("20.00")
    assert sale2.total == Decimal("330.00")

    db.refresh(product_a)
    db.refresh(product_b)
    assert product_a.quantity == 5  # 7 - 2
    assert product_b.quantity == 2  # 5 - 3
