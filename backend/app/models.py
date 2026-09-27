from sqlalchemy import (
    Column,
    Integer,
    String,
    Float,
    DateTime,
    UniqueConstraint,
)

from datetime import datetime

from .database import Base


# ============================================================
# PROPERTY TABLE
# ============================================================

class Property(Base):
    __tablename__ = "properties"

    id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    title = Column(
        String(255),
        index=True
    )

    city = Column(
        String(100),
        index=True
    )

    locality = Column(
        String(100),
        index=True
    )

    location = Column(
        String(255),
        index=True
    )

    property_type = Column(
        String(100),
        default="Apartment"
    )

    bhk = Column(
        Integer,
        default=2
    )

    area_sqft = Column(
        Float,
        default=900.0
    )

    bathrooms = Column(
        Integer,
        default=2
    )

    furnishing = Column(
        String(100),
        default="Semi-Furnished"
    )

    parking = Column(
        String(50),
        default="Yes"
    )

    rent = Column(
        Float
    )

    fair_rent = Column(
        Float,
        nullable=True
    )

    status = Column(
        String(50),
        nullable=True
    )

    status_label = Column(
        String(50),
        nullable=True
    )

    difference = Column(
        Float,
        nullable=True
    )

    difference_pct = Column(
        Float,
        nullable=True
    )

    latitude = Column(
        Float,
        nullable=True
    )

    longitude = Column(
        Float,
        nullable=True
    )


# ============================================================
# LEGACY USER TABLE
# ============================================================

class User(Base):
    __tablename__ = "users"

    id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    user_id = Column(
        String(100),
        unique=True,
        index=True,
        nullable=False
    )

    password = Column(
        String(255),
        nullable=False
    )

    created_at = Column(
        DateTime,
        default=datetime.utcnow
    )


# ============================================================
# SAVED PROPERTIES
# ============================================================

class SavedProperty(Base):
    __tablename__ = "saved_properties"

    id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    # Supabase Auth user UUID
    user_id = Column(
        String(100),
        index=True,
        nullable=False
    )

    # ID of the rental property from the catalog
    property_id = Column(
        Integer,
        index=True,
        nullable=False
    )

    created_at = Column(
        DateTime,
        default=datetime.utcnow,
        nullable=False
    )

    # A user cannot save the same property twice
    __table_args__ = (
        UniqueConstraint(
            "user_id",
            "property_id",
            name="uq_saved_user_property"
        ),
    )