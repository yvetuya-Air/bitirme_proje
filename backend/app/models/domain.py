from datetime import datetime, timezone
from sqlalchemy import Integer, String, Float, DateTime, ForeignKey, JSON, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column
from app.database.base import Base

def now(): return datetime.now(timezone.utc)

class Project(Base):
    __tablename__ = 'projects'
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    description: Mapped[str] = mapped_column(String(2000), default='')
    owner_id: Mapped[int] = mapped_column(ForeignKey('users.id'), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)

class Vote(Base):
    __tablename__ = 'votes'
    __table_args__ = (UniqueConstraint('user_id', 'project_id', name='uq_vote_user_project'),)
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey('users.id'), nullable=False)
    project_id: Mapped[int] = mapped_column(ForeignKey('projects.id'), nullable=False)

class TelemetrySession(Base):
    __tablename__ = 'telemetry_sessions'
    id: Mapped[str] = mapped_column(String(80), primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey('users.id'), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    keyboard_count: Mapped[int] = mapped_column(Integer, default=0)
    mouse_count: Mapped[int] = mapped_column(Integer, default=0)
    average_dwell_ms: Mapped[float | None] = mapped_column(Float, nullable=True)
    average_mouse_speed: Mapped[float | None] = mapped_column(Float, nullable=True)

class AuditLog(Base):
    __tablename__ = 'audit_logs'
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey('users.id'), nullable=False)
    timestamp: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    event: Mapped[str] = mapped_column(String(100))
    category: Mapped[str] = mapped_column(String(30))
    status: Mapped[str] = mapped_column(String(30))
    session_id: Mapped[str | None] = mapped_column(String(80), nullable=True)


class BehavioralAnalysis(Base):
    __tablename__ = 'behavioral_analyses'
    __table_args__ = (UniqueConstraint('session_id', 'batch_id'),)

    id: Mapped[int] = mapped_column(primary_key=True)
    session_id: Mapped[str] = mapped_column(ForeignKey('telemetry_sessions.id'), index=True)
    batch_id: Mapped[str | None] = mapped_column(String(36), nullable=True)
    timestamp: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    status: Mapped[str] = mapped_column(String(30))
    result: Mapped[dict] = mapped_column(JSON)
