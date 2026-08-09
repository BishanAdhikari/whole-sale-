import uuid
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class CustomerCreate(BaseModel):
    full_name: str
    phone: Optional[str] = Field(default=None, max_length=20)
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
