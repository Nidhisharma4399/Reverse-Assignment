from typing import Optional, List
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.booking import Booking, BookingActivity, BookingStatus
from app.schemas.booking import (
    BookingCreate,
    BookingOut,
    BookingDetailOut,
    BookingStatusUpdate,
    BookingAssign,
    DashboardOut,
)

router = APIRouter(prefix="/bookings", tags=["bookings"])

HIGH_PRIORITY_THRESHOLD = 100


def _log_activity(db: Session, booking_id, event: str, detail: Optional[str] = None):
    activity = BookingActivity(booking_id=booking_id, event=event, detail=detail)
    db.add(activity)


@router.post("", response_model=BookingOut, status_code=201)
def create_booking(payload: BookingCreate, db: Session = Depends(get_db)):
    booking = Booking(
        **payload.model_dump(),
        is_high_priority=payload.estimated_package_count > HIGH_PRIORITY_THRESHOLD,
    )
    db.add(booking)
    db.flush()
    _log_activity(db, booking.id, "Booking Created", f"Created by {booking.customer_name}")
    db.commit()
    db.refresh(booking)
    return booking


@router.get("", response_model=List[BookingOut])
def list_bookings(
    db: Session = Depends(get_db),
    status: Optional[BookingStatus] = Query(default=None),
    search: Optional[str] = Query(default=None),
    high_priority: Optional[bool] = Query(default=None),
):
    query = db.query(Booking)
    if status:
        query = query.filter(Booking.status == status)
    if high_priority is not None:
        query = query.filter(Booking.is_high_priority == high_priority)
    if search:
        like = f"%{search}%"
        query = query.filter(
            or_(
                Booking.customer_name.ilike(like),
                Booking.phone_number.ilike(like),
                Booking.email.ilike(like),
                Booking.address.ilike(like),
            )
        )
    return query.order_by(Booking.created_at.desc()).all()


@router.get("/{booking_id}", response_model=BookingDetailOut)
def get_booking(booking_id: uuid.UUID, db: Session = Depends(get_db)):
    booking = db.query(Booking).filter(Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    return booking


@router.patch("/{booking_id}/status", response_model=BookingOut)
def update_status(
    booking_id: uuid.UUID, payload: BookingStatusUpdate, db: Session = Depends(get_db)
):
    booking = db.query(Booking).filter(Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")

    old_status = booking.status
    booking.status = payload.status
    _log_activity(
        db,
        booking.id,
        "Status Updated",
        f"{old_status.value} -> {payload.status.value}",
    )
    if payload.status == BookingStatus.collected:
        _log_activity(db, booking.id, "Collection Completed")

    db.commit()
    db.refresh(booking)
    return booking


@router.post("/{booking_id}/assign", response_model=BookingOut)
def assign_booking(
    booking_id: uuid.UUID, payload: BookingAssign, db: Session = Depends(get_db)
):
    booking = db.query(Booking).filter(Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")

    booking.agent_name = payload.agentName
    booking.vehicle_id = payload.vehicleId
    if booking.status == BookingStatus.pending:
        booking.status = BookingStatus.assigned

    _log_activity(
        db,
        booking.id,
        "Assigned to Collection Agent",
        f"{payload.agentName} (Vehicle: {payload.vehicleId})",
    )

    db.commit()
    db.refresh(booking)
    return booking
