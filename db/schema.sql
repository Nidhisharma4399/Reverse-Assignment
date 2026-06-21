-- Reference schema (auto-created by SQLAlchemy at app startup; kept here for
-- documentation and to satisfy "database schema/migrations" submission requirement).

CREATE TYPE collectiontype AS ENUM (
    'Household', 'Apartment', 'Office', 'Retail Store', 'Restaurant / Cafe'
);

CREATE TYPE bookingstatus AS ENUM (
    'Pending', 'Assigned', 'Collected', 'Cancelled'
);

CREATE TABLE bookings (
    id UUID PRIMARY KEY,
    customer_name VARCHAR NOT NULL,
    phone_number VARCHAR NOT NULL,
    email VARCHAR NOT NULL,
    address TEXT NOT NULL,
    collection_type collectiontype NOT NULL,
    estimated_package_count INTEGER NOT NULL,
    preferred_collection_date TIMESTAMP NOT NULL,
    notes TEXT,
    status bookingstatus NOT NULL DEFAULT 'Pending',
    is_high_priority BOOLEAN NOT NULL DEFAULT FALSE,
    agent_name VARCHAR,
    vehicle_id VARCHAR,
    created_at TIMESTAMP DEFAULT now(),
    updated_at TIMESTAMP DEFAULT now()
);

CREATE TABLE booking_activities (
    id UUID PRIMARY KEY,
    booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    event VARCHAR NOT NULL,
    detail TEXT,
    created_at TIMESTAMP DEFAULT now()
);

CREATE INDEX idx_booking_activities_booking_id ON booking_activities(booking_id);
CREATE INDEX idx_bookings_status ON bookings(status);
CREATE INDEX idx_bookings_high_priority ON bookings(is_high_priority);
