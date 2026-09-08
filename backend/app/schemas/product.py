import uuid
from decimal import Decimal
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field, field_validator


class ProductCreate(BaseModel):
    name: str
    product_code: Optional[str] = None
    sku: Optional[str] = None
    selling_price: Decimal = Field(..., gt=0, description="Selling price is mandatory and must be > 0")
    cost_price: Optional[Decimal] = Field(default=None, ge=0)
    quantity: int = Field(default=0, ge=0)
    reorder_threshold: int = Field(default=5, ge=0)
    unit: Optional[str] = "pcs"


class ProductUpdate(BaseModel):
    name: Optional[str] = None
    product_code: Optional[str] = None
    sku: Optional[str] = None
    selling_price: Optional[Decimal] = None
    cost_price: Optional[Decimal] = None
    quantity: Optional[int] = None
    reorder_threshold: Optional[int] = None
    unit: Optional[str] = None

    @field_validator("selling_price")
    @classmethod
    def price_positive(cls, v: Optional[Decimal]) -> Optional[Decimal]:
        if v is not None and v <= 0:
            raise ValueError("selling_price must be > 0")
        return v

    @field_validator("quantity")
    @classmethod
    def qty_non_negative(cls, v: Optional[int]) -> Optional[int]:
        if v is not None and v < 0:
            raise ValueError("quantity must be >= 0")
        return v

    @field_validator("cost_price")
    @classmethod
    def cost_non_negative(cls, v: Optional[Decimal]) -> Optional[Decimal]:
        if v is not None and v < 0:
            raise ValueError("cost_price must be >= 0")
        return v


class StockAdjustIn(BaseModel):
    delta: int = Field(..., description="Stock adjustment delta (can be positive or negative)")
    reason: str


class ProductOut(BaseModel):
    id: uuid.UUID
    name: str
    product_code: str
    sku: Optional[str] = None
    selling_price: Decimal
    cost_price: Optional[Decimal] = None
    quantity: int
    reorder_threshold: int
    unit: Optional[str] = None
    is_active: bool
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True
