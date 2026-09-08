import uuid
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class CustomerCreate(BaseModel):
    full_name: str = Field(..., min_length=1, description="Full name is mandatory")
    phone: str = Field(..., min_length=1, max_length=25, description="Phone number is mandatory")
    address: Optional[str] = None
    pan_vat: Optional[str] = None


class CustomerUpdate(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    pan_vat: Optional[str] = None


class CustomerOut(BaseModel):
    id: uuid.UUID
    full_name: str
    phone: Optional[str] = None
    address: Optional[str] = None
    pan_vat: Optional[str] = None
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True
