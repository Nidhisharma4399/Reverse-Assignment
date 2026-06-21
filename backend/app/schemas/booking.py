import uuid
from datetime import datetime
from typing import Optional, List

from pydantic import BaseModel, EmailStr, Field, ConfigDict

from app.models.booking import CollectionType, BookingStatus


class BookingCreate(BaseModel):
    customer_name: str = Field(..., min_length=1)
    phone_number: str = Field(..., min_length=6)
    email: EmailStr
    address: str = Field(..., min_length=1)
    collection_type: CollectionType
    estimated_package_count: int = Field(..., ge=1)
    preferred_collection_date: datetime
    notes: Optional[str] = None


class BookingStatusUpdate(BaseModel):
    status: BookingStatus


class BookingAssign(BaseModel):
    agentName: str = Field(..., min_length=1)
    vehicleId: str = Field(..., min_length=1)


class ActivityOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    event: str
    detail: Optional[str] = None
    created_at: datetime


class BookingOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    customer_name: str
    phone_number: str
    email: str
    address: str
    collection_type: CollectionType
    estimated_package_count: int
    preferred_collection_date: datetime
    notes: Optional[str] = None
    status: BookingStatus
    is_high_priority: bool
    agent_name: Optional[str] = None
    vehicle_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class BookingDetailOut(BookingOut):
    activities: List[ActivityOut] = []


class DashboardOut(BaseModel):
    totalBookings: int
    pending: int
    assigned: int
    collected: int
    cancelled: int
    highPriority: int
    averagePackagesPerBooking: float
