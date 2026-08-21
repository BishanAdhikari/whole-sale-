from datetime import datetime, time
from sqlalchemy.orm import Session
from fastapi import APIRouter, Depends
from app.core.database import get_db
from app.core.deps import get_current_user
from sqlalchemy import func
from app.models.sale import Sale
from app.models.product import Product
from app.models.customer import Customer
from app.models.expense import Expense
from app.models.supplier import SupplierPurchase
from app.models.user import User

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


def compute_sales_stats(sales):
    revenue = sum(s.total for s in sales)
    total_cost = 0
    for s in sales:
        for item in s.line_items:
            cost = item.cost_price if item.cost_price is not None else item.unit_price
            total_cost += cost * item.quantity
    profit = revenue - total_cost
    return float(revenue), float(profit)


@router.get("/summary")
def get_dashboard_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    now = datetime.now()
    today_start = datetime.combine(now.date(), time.min)
    month_start = datetime(now.year, now.month, 1)
    year_start = datetime(now.year, 1, 1)

    # Today's sales
    today_sales = db.query(Sale).filter(Sale.created_at >= today_start).all()
    today_revenue, today_profit = compute_sales_stats(today_sales)
    today_count = len(today_sales)

    # Month's sales
    month_sales = db.query(Sale).filter(Sale.created_at >= month_start).all()
    month_revenue, month_profit = compute_sales_stats(month_sales)

    # Year's sales
    year_sales = db.query(Sale).filter(Sale.created_at >= year_start).all()
    year_revenue, year_profit = compute_sales_stats(year_sales)

    # Query Expenses
    today_expenses = db.query(Expense).filter(Expense.expense_date >= today_start).all()
    today_expenses_total = sum(float(e.amount) for e in today_expenses)

    month_expenses = db.query(Expense).filter(Expense.expense_date >= month_start).all()
    month_expenses_total = sum(float(e.amount) for e in month_expenses)

    year_expenses = db.query(Expense).filter(Expense.expense_date >= year_start).all()
    year_expenses_total = sum(float(e.amount) for e in year_expenses)

    # Deduct operating expenses from earnings
    today_profit_net = today_profit - today_expenses_total
    month_profit_net = month_profit - month_expenses_total
    year_profit_net = year_profit - year_expenses_total

    # Products & Stock Value (Total Purchases minus Sales Cost)
    products = db.query(Product).filter(Product.is_active == True).all()
    total_products = len(products)
    
    total_purchases_cost = db.query(func.sum(SupplierPurchase.total_amount)).scalar() or 0
    all_sales = db.query(Sale).all()
    total_sales_cost = 0
    for s in all_sales:
        for item in s.line_items:
            cost = item.cost_price if item.cost_price is not None else item.unit_price
            total_sales_cost += float(cost) * item.quantity

    total_stock_value_cost = max(0.0, float(total_purchases_cost) - total_sales_cost)
    total_stock_value_selling = total_stock_value_cost / 0.7

    # Low stock
    low_stock = db.query(Product).filter(
        Product.is_active == True,
        Product.quantity <= Product.reorder_threshold,
        Product.quantity > 0
    ).count()

    # Out of stock
    out_of_stock = db.query(Product).filter(
        Product.is_active == True,
        Product.quantity == 0
    ).count()

    # Total customers
    total_customers = db.query(Customer).filter(Customer.is_active == True).count()

    return {
        "today_revenue": today_revenue,
        "today_profit": today_profit_net,
        "today_expenses": today_expenses_total,
        "today_sales_count": today_count,
        "month_revenue": month_revenue,
        "month_profit": month_profit_net,
        "month_expenses": month_expenses_total,
        "year_revenue": year_revenue,
        "year_profit": year_profit_net,
        "year_expenses": year_expenses_total,
        "total_stock_value_cost": total_stock_value_cost,
        "total_stock_value_selling": total_stock_value_selling,
        "total_products": total_products,
        "low_stock_products_count": low_stock,
        "out_of_stock_products_count": out_of_stock,
        "total_customers": total_customers
    }
