from datetime import datetime, timezone
from sqlalchemy import Float, ForeignKey, Integer, String, DateTime
from sqlalchemy.orm import Mapped, mapped_column
from app.database.base import Base

class BehavioralFeatures(Base):
    """Numeric session aggregates only; no pressed keys or cursor traces."""
    __tablename__ = "behavioral_features"
    session_id: Mapped[str] = mapped_column(String(80), ForeignKey("telemetry_sessions.id"), primary_key=True)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    key_samples: Mapped[int] = mapped_column(Integer, default=0)
    dwell_sum: Mapped[float] = mapped_column(Float, default=0.0)
    flight_samples: Mapped[int] = mapped_column(Integer, default=0)
    flight_sum: Mapped[float] = mapped_column(Float, default=0.0)
    mouse_samples: Mapped[int] = mapped_column(Integer, default=0)
    mouse_speed_sum: Mapped[float] = mapped_column(Float, default=0.0)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda:datetime.now(timezone.utc))
