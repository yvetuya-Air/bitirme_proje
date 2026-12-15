from datetime import datetime
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field

class ProjectCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    description: str = Field(default='', max_length=2000)
class ProjectOut(ProjectCreate):
    model_config = ConfigDict(from_attributes=True)
    id: int
    owner_id: int
class VoteRequest(BaseModel):
    project_id: int = Field(gt=0)
class EventInput(BaseModel):
    model_config = ConfigDict(extra='ignore')
    timestamp: float | int | str | None = None
    event: str | None = None
    event_type: str | None = None
    dwell_time: float | None = Field(default=None, ge=0, le=60000)
    flight_time: float | None = Field(default=None, ge=0, le=60000)
    dwell_time_ms: float | None = Field(default=None, ge=0, le=60000)
    flight_time_ms: float | None = Field(default=None, ge=0, le=60000)
    x: float | None = Field(default=None, ge=-100000, le=100000)
    y: float | None = Field(default=None, ge=-100000, le=100000)
    speed: float | None = Field(default=None, ge=0, le=1000000)
    distance: float | None = Field(default=None, ge=0, le=1000000)
    acceleration: float | None = Field(default=None, ge=-1e9, le=1e9)
    direction_change: float | None = Field(default=None, ge=0, le=180)
    click_interval_ms: float | None = Field(default=None, ge=0, le=3600000)

class TelemetryInput(BaseModel):
    batch_id: UUID | None = None
    typing_speed_wpm: float | None = Field(default=None, ge=0, le=10000)
    typing_consistency: float | None = Field(default=None, ge=0, le=100)
    session_id: str = Field(min_length=8, max_length=80)
    keyboard_events: list[EventInput] = Field(default_factory=list, max_length=2000)
    mouse_events: list[EventInput] = Field(default_factory=list, max_length=2000)
    timestamp: datetime | None = None
class VerificationInput(BaseModel):
    model_config = ConfigDict(extra='ignore')
    session_id: str = Field(min_length=8, max_length=80)
    timestamp: datetime | None = None
    image: str | None = Field(default=None, max_length=2000000)
    behavior_summary: dict | None = None
