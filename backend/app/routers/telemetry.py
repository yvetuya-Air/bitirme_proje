from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select, update
from statistics import mean
from sqlalchemy.orm import Session
from app.database.connection import get_db
from app.models.domain import TelemetrySession, AuditLog, BehavioralAnalysis
from app.models.user import User
from app.schemas.domain import TelemetryInput
from app.services.auth_service import current_user
from app.services.behavior_service import update_features, analyze, features_of

router = APIRouter(prefix='/security', tags=['Security'])

@router.post('/process-telemetry')
def process_telemetry(body: TelemetryInput, db: Session=Depends(get_db), user: User=Depends(current_user)):
    if not body.keyboard_events and not body.mouse_events:
        raise HTTPException(422, 'No events supplied')
    # Serialize updates for the same user before reading the current aggregates.
    db.execute(update(User).where(User.id == user.id).values(id=User.id))
    batch_id = str(body.batch_id) if body.batch_id else None
    session = db.get(TelemetrySession, body.session_id)
    if session and session.user_id != user.id:
        raise HTTPException(403, 'Session belongs to another user')
    if session is not None and batch_id:
        existing = db.scalar(select(BehavioralAnalysis).where(
            BehavioralAnalysis.session_id == session.id,
            BehavioralAnalysis.batch_id == batch_id,
        ))
        if existing:
            return existing.result
    if session is None:
        session = TelemetrySession(id=body.session_id, user_id=user.id)
        db.add(session)
    # Do not persist raw keys, cursor coordinates or supplied identity claims.
    session.keyboard_count = (session.keyboard_count or 0) + len(body.keyboard_events)
    session.mouse_count = (session.mouse_count or 0) + len(body.mouse_events)
    row = update_features(db, user.id, body.session_id, body.keyboard_events, body.mouse_events)
    metrics = features_of(row)
    session.average_dwell_ms = round(metrics['average_dwell_ms'], 2) if metrics['average_dwell_ms'] is not None else None
    session.average_mouse_speed = round(metrics['average_mouse_speed'], 2) if metrics['average_mouse_speed'] is not None else None
    db.flush()
    result = analyze(db, user.id, body.session_id)
    measurements = {}
    for field in ('acceleration', 'direction_change', 'click_interval_ms'):
        values = [value for event in body.mouse_events if (value := getattr(event, field)) is not None]
        if values:
            measurements[field] = round(mean(values), 2)
    if body.keyboard_events:
        measurements.update(typing_speed_wpm=body.typing_speed_wpm,
                            typing_consistency=body.typing_consistency)
    result = {'status': 'accepted', 'session_id': body.session_id,
              'keyboard_events_received': len(body.keyboard_events),
              'mouse_events_received': len(body.mouse_events),
              'session_state': 'UNKNOWN', 'behavioral_confidence': None,
              'batch_measurements': measurements, **result}
    db.add(BehavioralAnalysis(session_id=body.session_id, batch_id=batch_id,
                             status=result['behavioral_status'], result=result))
    # An anomaly is not a verified attack. Record cautiously and never auto-lock.
    if result['behavioral_status'] == 'POTENTIAL_ANOMALY':
        db.add(AuditLog(user_id=user.id, event='Potential behavioral deviation', category='Security', status='Review', session_id=body.session_id))
    db.add(AuditLog(user_id=user.id, event='Telemetry batch received', category='Security', status='Accepted', session_id=body.session_id))
    db.commit()
    return result
