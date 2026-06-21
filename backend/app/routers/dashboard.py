from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.booking import Booking, BookingStatus
from app.schemas.booking import DashboardOut

router = APIRouter(tags=["dashboard"])


@router.get("/dashboard", response_model=DashboardOut)
def get_dashboard(db: Session = Depends(get_db)):
    total = db.query(func.count(Booking.id)).scalar() or 0
    pending = (
        db.query(func.count(Booking.id))
        .filter(Booking.status == BookingStatus.pending)
        .scalar()
        or 0
    )
    assigned = (
        db.query(func.count(Booking.id))
        .filter(Booking.status == BookingStatus.assigned)
        .scalar()
        or 0
    )
    collected = (
        db.query(func.count(Booking.id))
        .filter(Booking.status == BookingStatus.collected)
        .scalar()
        or 0
    )
    cancelled = (
        db.query(func.count(Booking.id))
        .filter(Booking.status == BookingStatus.cancelled)
        .scalar()
        or 0
    )
    high_priority = (
        db.query(func.count(Booking.id))
        .filter(Booking.is_high_priority.is_(True))
        .scalar()
        or 0
    )
    avg_packages = db.query(func.avg(Booking.estimated_package_count)).scalar() or 0

    return DashboardOut(
        totalBookings=total,
        pending=pending,
        assigned=assigned,
        collected=collected,
        cancelled=cancelled,
        highPriority=high_priority,
        averagePackagesPerBooking=round(float(avg_packages), 2),
    )
