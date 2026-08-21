import csv
import os
from decimal import Decimal
from datetime import datetime
from sqlalchemy import event
from sqlalchemy.orm import Session

BACKUP_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "backups"))

def sync_table_to_csv(db: Session, model_class, table_name: str):
    os.makedirs(BACKUP_DIR, exist_ok=True)
    csv_path = os.path.join(BACKUP_DIR, f"{table_name}.csv")
    
    rows = db.query(model_class).all()
    if not rows:
        if os.path.exists(csv_path):
            try:
                os.remove(csv_path)
            except OSError:
                pass
        return
        
    columns = [c.name for c in model_class.__table__.columns]
    
    with open(csv_path, mode="w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow(columns)
        for r in rows:
            row_data = []
            for col in columns:
                val = getattr(r, col)
                if isinstance(val, (datetime, Decimal)):
                    val = str(val)
                row_data.append(val)
            writer.writerow(row_data)

def register_backup_listeners():
    from app.models.product import Product
    from app.models.customer import Customer
    from app.models.supplier import Supplier, SupplierPurchase, SupplierPurchaseItem
    from app.models.sale import Sale, SaleItem
    from app.models.expense import Expense

    models = {
        "products": Product,
        "customers": Customer,
        "suppliers": Supplier,
        "supplier_purchases": SupplierPurchase,
        "supplier_purchase_items": SupplierPurchaseItem,
        "sales": Sale,
        "sale_items": SaleItem,
        "expenses": Expense
    }
    
    for table_name, model_class in models.items():
        def make_handler(t_name, m_cls):
            def handler(mapper, connection, target):
                db = Session(bind=connection)
                try:
                    sync_table_to_csv(db, m_cls, t_name)
                finally:
                    db.close()
            return handler
            
        event.listen(model_class, "after_insert", make_handler(table_name, model_class))
        event.listen(model_class, "after_update", make_handler(table_name, model_class))
        event.listen(model_class, "after_delete", make_handler(table_name, model_class))
