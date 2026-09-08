import sys
import os
import csv
from decimal import Decimal
from datetime import datetime
from uuid import UUID

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.core.database import SessionLocal
from app.models.user import User, UserRole
from app.models.product import Product
from app.models.customer import Customer
from app.models.supplier import Supplier, SupplierPurchase, SupplierPurchaseItem
from app.models.sale import Sale, SaleItem
from app.models.expense import Expense

db = SessionLocal()

BACKUP_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "backups"))

# 1. Seed Users (Since this is a fresh database, restore active users)
users_to_seed = [
    {
        "id": UUID("81deef7f-2c4d-47bd-9efb-81f5dba1dbdd"),
        "full_name": "Wholesale Stores Admin",
        "email": "admin@wholesale.com",
        "hashed_password": "$argon2id$v=19$m=65536,t=3,p=4$iHFu7b3XOickxJgTQogxxg$z0dhDCeOClpcKP/apMUcE1dlRq0GVm9VhZ2683rRdW8",
        "role": UserRole.ADMIN,
        "is_active": True
    },
    {
        "id": UUID("803a66a9-dd0d-4687-ab9d-6dad89ad8872"),
        "full_name": "Admin User",
        "email": "test_admin@example.com",
        "hashed_password": "$argon2id$v=19$m=65536,t=3,p=4$iHFu7b3XOickxJgTQogxxg$z0dhDCeOClpcKP/apMUcE1dlRq0GVm9VhZ2683rRdW8",
        "role": UserRole.ADMIN,
        "is_active": True
    }
]

for ud in users_to_seed:
    existing = db.query(User).filter(User.id == ud["id"]).first()
    if not existing:
        u = User(**ud)
        db.add(u)
db.commit()
print("Preserved admin user accounts successfully.")

def parse_val(col_name, val_str, column_type):
    if val_str == "" or val_str is None:
        return None
        
    type_str = str(column_type).upper()
    
    if "BOOLEAN" in type_str:
        return val_str == "True"
    elif "INTEGER" in type_str:
        return int(val_str)
    elif "NUMERIC" in type_str or "DECIMAL" in type_str:
        return Decimal(val_str)
    elif "FLOAT" in type_str:
        return float(val_str)
    elif "DATETIME" in type_str or "TIMESTAMP" in type_str:
        # Handle datetime parsing
        try:
            return datetime.fromisoformat(val_str)
        except ValueError:
            return datetime.strptime(val_str, "%Y-%m-%d %H:%M:%S")
    elif "UUID" in type_str:
        return UUID(val_str)
    return val_str

def restore_table(model_class, filename: str):
    csv_path = os.path.join(BACKUP_DIR, f"{filename}.csv")
    if not os.path.exists(csv_path):
        print(f"Skipping {filename}: Backup file does not exist.")
        return
        
    print(f"Restoring {model_class.__tablename__} from {filename}.csv...")
    
    columns_map = {c.name: c for c in model_class.__table__.columns}
    
    with open(csv_path, mode="r", encoding="utf-8") as f:
        reader = csv.reader(f)
        headers = next(reader)
        
        count = 0
        for row in reader:
            row_data = {}
            for col_name, val in zip(headers, row):
                if col_name in columns_map:
                    col_obj = columns_map[col_name]
                    row_data[col_name] = parse_val(col_name, val, col_obj.type)
            
            # Check if row already exists by primary key
            pk_col = model_class.__table__.primary_key.columns.keys()[0]
            pk_val = row_data[pk_col]
            
            existing = db.query(model_class).filter(getattr(model_class, pk_col) == pk_val).first()
            if not existing:
                obj = model_class(**row_data)
                db.add(obj)
                count += 1
        db.commit()
        print(f"Successfully restored {count} rows in {model_class.__tablename__}.")

# Table order: suppliers -> customers -> products -> supplier_purchases -> supplier_purchase_items -> sales -> sale_items -> expenses
restore_table(Supplier, "suppliers")
restore_table(Customer, "customers")
restore_table(Product, "products")
restore_table(SupplierPurchase, "supplier_purchases")
restore_table(SupplierPurchaseItem, "supplier_purchase_items")
restore_table(Sale, "sales")
restore_table(SaleItem, "sale_items")
restore_table(Expense, "expenses")

db.close()
print("All tables restored successfully from backups!")
