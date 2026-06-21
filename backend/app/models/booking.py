import enum
import uuid
from datetime import datetime

from sqlalchemy import (
    Column,
    String,
    Integer,
    Boolean,
    DateTime,
    ForeignKey,
    Enum as SAEnum,
    Text,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.db.session import Base


class CollectionType(str, enum.Enum):
    household = "Household"
    apartment = "Apartment"
    office = "Office"
    retail_store = "Retail Store"
    restaurant_cafe = "Restaurant / Cafe"


class BookingStatus(str, enum.Enum):
    pending = "Pending"
    assigned = "Assigned"
    collected = "Collected"
    cancelled = "Cancelled"


class Booking(Base):
    __tablename__ = "bookings"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    customer_name = Column(String, nullable=False)
    phone_number = Column(String, nullable=False)
    email = Column(String, nullable=False)
    address = Column(Text, nullable=False)
    collection_type = Column(SAEnum(CollectionType), nullable=False)
    estimated_package_count = Column(Integer, nullable=False)
    preferred_collection_date = Column(DateTime, nullable=False)
    notes = Column(Text, nullable=True)

    status = Column(
        SAEnum(BookingStatus), nullable=False, default=BookingStatus.pending
    )
    is_high_priority = Column(Boolean, nullable=False, default=False)

    agent_name = Column(String, nullable=True)
    vehicle_id = Column(String, nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    activities = relationship(
        "BookingActivity", back_populates="booking", cascade="all, delete-orphan"
    )


class BookingActivity(Base):
    __tablename__ = "booking_activities"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    booking_id = Column(UUID(as_uuid=True), ForeignKey("bookings.id"), nullable=False)
    event = Column(String, nullable=False)
    detail = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    booking = relationship("Booking", back_populates="activities")
