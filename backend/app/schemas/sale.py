import uuid
from decimal import Decimal
from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field


class SaleItemCreate(BaseModel):
    product_id: uuid.UUID
    quantity: int = Field(gt=0, description="Quantity must be greater than zero")
    unit_price: Optional[Decimal] = Field(default=None, ge=0)


class SaleCreate(BaseModel):
    customer_id: Optional[uuid.UUID] = None
    discount: Decimal = Field(default=Decimal("0"), ge=0)
    payment_method: str = Field(default="cash")  # cash, card, qr, etc.
    line_items: List[SaleItemCreate] = Field(..., min_items=1)


class SaleItemOut(BaseModel):
    id: uuid.UUID
    product_id: Optional[uuid.UUID]
    product_name: str
    sku: Optional[str] = None
    quantity: int
    unit_price: Decimal
    cost_price: Optional[Decimal] = None
    line_total: Decimal

    class Config:
        from_attributes = True


class SaleOut(BaseModel):
    id: uuid.UUID
    customer_id: Optional[uuid.UUID]
    invoice_number: Optional[str]
    subtotal: Decimal
    discount: Decimal
    total: Decimal
    payment_method: Optional[str]
    payment_status: str
    created_at: datetime
    line_items: List[SaleItemOut]

    class Config:
        from_attributes = True
