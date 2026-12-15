from typing import Literal
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, HTTPException
from pydantic import AliasChoices, BaseModel, ConfigDict, Field
from sqlalchemy import delete, select, update
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.database.connection import get_db
from app.models.domain import now
from app.models.research import ResearchBatch, ResearchParticipant, ResearchSession
from app.models.user import User
from app.schemas.domain import EventInput
from app.services.auth_service import admin_user, current_user
from app.services.behavior_service import accumulate_features
from app.services.research import PROTOCOL_VERSION, SPLITS, eligible, evaluate, profiles_for

router = APIRouter(prefix="/research", tags=["Voluntary research"])


class Consent(BaseModel):
    accepted: Literal[True]
    version: Literal[PROTOCOL_VERSION]


class KeyboardMeasure(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    dwell_time: float | None = Field(default=None, ge=0, le=60000,
                                    validation_alias=AliasChoices("dwell_time", "dwell_time_ms"))
    flight_time: float | None = Field(default=None, ge=0, le=60000,
                                     validation_alias=AliasChoices("flight_time", "flight_time_ms"))


class MouseMeasure(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    speed: float | None = Field(default=None, ge=0, le=1000000)


class ResearchTelemetry(BaseModel):
    model_config = ConfigDict(extra="forbid")
    session_id: UUID
    batch_id: UUID
    keyboard_events: list[KeyboardMeasure] = Field(default_factory=list, max_length=2000)
    mouse_events: list[MouseMeasure] = Field(default_factory=list, max_length=2000)


def pilot_notice():
    settings = get_settings()
    notice = {key: getattr(settings, "pilot_" + key).strip()
              for key in ("contact", "retention", "data_access", "backups_exports")}
    missing = [key for key, value in notice.items() if not value]
    if not settings.pilot_institutionally_validated or not settings.pilot_institutional_reference.strip():
        missing.append("institutional_validation")
    return {**notice, "missing": missing, "ready": not missing}


def require_pilot_ready():
    if not pilot_notice()["ready"]:
        raise HTTPException(403, "Pilot administrative preparation is incomplete")


def participant_for(db, user, *, writable=False):
    if writable:
        # Acquire the same per-account write lock for enrollment, ingest and withdrawal.
        db.execute(update(User).where(User.id == user.id).values(id=User.id))
    return db.scalar(select(ResearchParticipant).where(ResearchParticipant.user_id == user.id))


def sessions_for(db, participant):
    return db.scalars(select(ResearchSession).where(
        ResearchSession.participant_id == participant.id
    ).order_by(ResearchSession.ordinal)).all()


def session_state(session):
    return {
        "session_id": session.id, "ordinal": session.ordinal, "split": session.split,
        "complete": session.completed_at is not None, "eligible": eligible(session),
        "completed_day_utc": session.completed_at.date().isoformat() if session.completed_at else None,
        "key_samples": session.key_samples, "flight_samples": session.flight_samples,
        "mouse_samples": session.mouse_samples,
    }


def participation_state(db, participant):
    return {
        "protocol": PROTOCOL_VERSION,
        "pilot": pilot_notice(),
        "consent_current": bool(participant and participant.consent_version == PROTOCOL_VERSION),
        "participant_id": participant.id if participant else None,
        "sessions": [session_state(item) for item in sessions_for(db, participant)] if participant else [],
        "total_sessions": len(SPLITS),
    }


def owned_session(db, user, session_id):
    participant = participant_for(db, user, writable=True)
    if not participant or participant.consent_version != PROTOCOL_VERSION:
        raise HTTPException(403, "Research consent required")
    session = db.get(ResearchSession, session_id)
    if not session or session.participant_id != participant.id:
        raise HTTPException(404, "Research session not found")
    return session


@router.get("/participation")
def participation(db: Session = Depends(get_db), user: User = Depends(current_user)):
    return participation_state(db, participant_for(db, user))


@router.post("/consent", dependencies=[Depends(require_pilot_ready)])
def consent(body: Consent, db: Session = Depends(get_db), user: User = Depends(current_user)):
    participant = participant_for(db, user, writable=True)
    if participant is None:
        participant = ResearchParticipant(id=str(uuid4()), user_id=user.id, consent_version=body.version)
        db.add(participant)
    elif participant.consent_version != body.version:
        raise HTTPException(409, "Withdraw the previous study participation before enrolling again")
    db.commit()
    return participation_state(db, participant)


@router.post("/sessions", dependencies=[Depends(require_pilot_ready)])
def open_session(db: Session = Depends(get_db), user: User = Depends(current_user)):
    participant = participant_for(db, user, writable=True)
    if participant is None or participant.consent_version != PROTOCOL_VERSION:
        raise HTTPException(403, "Research consent required")
    sessions = sessions_for(db, participant)
    if sessions and sessions[-1].completed_at is None:
        return session_state(sessions[-1])
    if len(sessions) == len(SPLITS):
        raise HTTPException(409, "Protocol completed")
    session = ResearchSession(id=str(uuid4()), participant_id=participant.id,
                              ordinal=len(sessions) + 1, split=SPLITS[len(sessions)])
    db.add(session)
    db.commit()
    return session_state(session)


@router.post("/telemetry", dependencies=[Depends(require_pilot_ready)])
def ingest(body: ResearchTelemetry, db: Session = Depends(get_db), user: User = Depends(current_user)):
    session = owned_session(db, user, str(body.session_id))
    batch_id = str(body.batch_id)
    keys = [EventInput(dwell_time=item.dwell_time, flight_time=item.flight_time) for item in body.keyboard_events
            if item.dwell_time is not None or item.flight_time is not None]
    moves = [EventInput(speed=item.speed) for item in body.mouse_events if item.speed is not None]
    if not keys and not moves:
        raise HTTPException(422, "Research requires usable measurements")
    if db.get(ResearchBatch, (session.id, batch_id)) is None:
        if session.completed_at is not None:
            raise HTTPException(409, "Research session is closed")
        accumulate_features(session, keys, moves)
        db.add(ResearchBatch(session_id=session.id, id=batch_id))
        db.commit()
    return {**session_state(session), "keyboard_events_received": len(keys),
            "mouse_events_received": len(moves)}


@router.post("/sessions/{session_id}/complete", dependencies=[Depends(require_pilot_ready)])
def complete(session_id: str, db: Session = Depends(get_db), user: User = Depends(current_user)):
    session = owned_session(db, user, session_id)
    if not eligible(session):
        raise HTTPException(422, "Research session needs at least five samples for each feature")
    if session.completed_at is None:
        session.completed_at = now()
        db.commit()
    return session_state(session)


@router.delete("/participation", status_code=204)
def withdraw(db: Session = Depends(get_db), user: User = Depends(current_user)):
    participant = participant_for(db, user, writable=True)
    if participant:
        session_ids = select(ResearchSession.id).where(ResearchSession.participant_id == participant.id)
        db.execute(delete(ResearchBatch).where(ResearchBatch.session_id.in_(session_ids)))
        db.execute(delete(ResearchSession).where(ResearchSession.participant_id == participant.id))
        db.delete(participant)
        db.commit()


@router.get("/pilot")
def pilot_progress(db: Session = Depends(get_db), _user: User = Depends(admin_user)):
    rows = db.execute(select(ResearchParticipant, ResearchSession).outerjoin(ResearchSession)
                      .order_by(ResearchParticipant.id, ResearchSession.ordinal)).all()
    participants = {}
    for participant, session in rows:
        record = participants.setdefault(participant.id, {
            "pseudonym": participant.id,
            "consented_at": participant.consented_at,
            "consent_current": participant.consent_version == PROTOCOL_VERSION,
            "sessions": [],
        })
        if session:
            record["sessions"].append(session_state(session))
    return {"pilot": pilot_notice(), "participants": list(participants.values())}


@router.get("/evaluation/{split}")
def evaluation(split: Literal["validation", "test"], db: Session = Depends(get_db),
               _user: User = Depends(admin_user)):
    sessions = db.scalars(select(ResearchSession).join(ResearchParticipant).where(
        ResearchParticipant.consent_version == PROTOCOL_VERSION,
        ResearchSession.completed_at.is_not(None),
        ResearchSession.split.in_(("train", split)),
    ).order_by(ResearchSession.participant_id, ResearchSession.ordinal)).all()
    return {"split": split, **evaluate(profiles_for(sessions, split))}
