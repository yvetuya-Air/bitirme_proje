from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base
from app.models.domain import now


class ResearchParticipant(Base):
    __tablename__ = "research_participants"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), unique=True)
    consent_version: Mapped[str] = mapped_column(String(30))
    consented_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class ResearchSession(Base):
    __tablename__ = "research_sessions"
    __table_args__ = (UniqueConstraint("participant_id", "ordinal"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    participant_id: Mapped[str] = mapped_column(ForeignKey("research_participants.id"), index=True)
    ordinal: Mapped[int]
    split: Mapped[str] = mapped_column(String(12), index=True)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    key_samples: Mapped[int] = mapped_column(default=0)
    dwell_sum: Mapped[float] = mapped_column(default=0)
    flight_samples: Mapped[int] = mapped_column(default=0)
    flight_sum: Mapped[float] = mapped_column(default=0)
    mouse_samples: Mapped[int] = mapped_column(default=0)
    mouse_speed_sum: Mapped[float] = mapped_column(default=0)


class ResearchBatch(Base):
    __tablename__ = "research_batches"

    session_id: Mapped[str] = mapped_column(ForeignKey("research_sessions.id"), primary_key=True)
    id: Mapped[str] = mapped_column(String(36), primary_key=True)
