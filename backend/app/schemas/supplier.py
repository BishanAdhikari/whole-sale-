import uuid
from decimal import Decimal
from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field


class SupplierCreate(BaseModel):
    name: str = Field(..., min_length=1, description="Supplier company name is mandatory")
    contact_person: Optional[str] = None
    phone: str = Field(..., min_length=1, max_length=25, description="Phone number is mandatory")
    email: Optional[str] = None
    address: Optional[str] = None
    pan_vat: Optional[str] = None


class SupplierUpdate(BaseModel):
    name: Optional[str] = None
    contact_person: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None
    pan_vat: Optional[str] = None


class SupplierOut(BaseModel):
    id: uuid.UUID
    name: str
    contact_person: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None
    pan_vat: Optional[str] = None
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


class SupplierPurchaseItemCreate(BaseModel):
    product_id: uuid.UUID
    quantity: int = Field(gt=0, description="Quantity must be greater than zero")
    unit_cost: Decimal = Field(ge=0, description="Cost price per unit")


class SupplierPurchaseCreate(BaseModel):
    supplier_id: Optional[uuid.UUID] = None
    bill_number: Optional[str] = None
    line_items: List[SupplierPurchaseItemCreate] = Field(..., min_items=1)


class SupplierPurchaseItemOut(BaseModel):
    id: uuid.UUID
    product_id: Optional[uuid.UUID]
    product_name: str
    quantity: int
    unit_cost: Decimal
    line_total: Decimal

    class Config:
        from_attributes = True


class SupplierPurchaseOut(BaseModel):
    id: uuid.UUID
    supplier_id: Optional[uuid.UUID]
    bill_number: Optional[str] = None
    purchase_date: datetime
    total_amount: Decimal
    created_at: datetime
    line_items: List[SupplierPurchaseItemOut]
    supplier: Optional[SupplierOut] = None

    class Config:
        from_attributes = True
