import sys
import os
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.core.database import SessionLocal
from app.api.dashboard import get_dashboard_summary
from app.models.user import User

db = SessionLocal()

# Retrieve a dummy admin user to run the dashboard function
admin = db.query(User).filter(User.email == "admin@rbadhikari.com").first()

if admin:
    # 1. Test normal summary
    summary_normal = get_dashboard_summary(db=db, current_user=admin)
    print("=== NORMAL SUMMARY ===")
    print(f"Today Net Profit: Rs. {summary_normal['today_profit']}")
    print(f"Month Net Profit: Rs. {summary_normal['month_profit']}")
    print(f"Year Net Profit: Rs. {summary_normal['year_profit']}")
    print(f"Is Filtered: {summary_normal.get('is_filtered')}")
    
    # 2. Test filtered summary for August 2026
    summary_filtered = get_dashboard_summary(
        start_date="2026-08-01",
        end_date="2026-08-31",
        db=db,
        current_user=admin
    )
    print("\n=== FILTERED SUMMARY (AUGUST 2026) ===")
    print(f"Is Filtered: {summary_filtered.get('is_filtered')}")
    print(f"Filtered Profit: Rs. {summary_filtered.get('filtered_profit')}")
    print(f"Filtered Revenue: Rs. {summary_filtered.get('filtered_revenue')}")
    print(f"Filtered Expenses: Rs. {summary_filtered.get('filtered_expenses')}")
    print(f"Filtered Sales Count: {summary_filtered.get('filtered_sales_count')}")

db.close()
