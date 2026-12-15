from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select, func
from sqlalchemy.orm import Session
from app.database.connection import get_db
from app.models.domain import AuditLog, TelemetrySession, Project, BehavioralAnalysis
from app.services.behavior_service import analyze
from app.models.user import User
from app.services.auth_service import current_user
router=APIRouter(tags=['Reporting'])
@router.get('/dashboard/summary')
def summary(db:Session=Depends(get_db),user:User=Depends(current_user)):
    owner = TelemetrySession.user_id == user.id
    session_count, event_count = db.execute(select(
        func.count(), func.coalesce(func.sum(TelemetrySession.keyboard_count + TelemetrySession.mouse_count), 0)
    ).where(owner)).one()
    recorded = select(BehavioralAnalysis).join(TelemetrySession).where(TelemetrySession.user_id == user.id)
    completed = recorded.where(BehavioralAnalysis.status.in_(['CONSISTENT', 'POTENTIAL_ANOMALY']))
    analyses = db.scalar(select(func.count()).select_from(completed.subquery()))
    anomalies = db.scalar(select(func.count(func.distinct(BehavioralAnalysis.session_id))).join(
        TelemetrySession
    ).where(TelemetrySession.user_id == user.id, BehavioralAnalysis.status == 'POTENTIAL_ANOMALY'))
    recent = db.scalars(select(TelemetrySession).where(owner).order_by(
        TelemetrySession.created_at.desc(), TelemetrySession.id.desc()
    ).limit(12)).all()
    history = [{'session_id': session.id, 'timestamp': session.created_at,
                'average_dwell_ms': session.average_dwell_ms,
                'average_mouse_speed': session.average_mouse_speed} for session in reversed(recent)]
    return {'analyses': analyses, 'potential_anomalies': anomalies, 'history': history,
            'sessions':session_count,'events_analyzed':event_count,'model_status':'STATISTICAL_BASELINE_AVAILABLE_WHEN_ENROLLED','security_state':'UNKNOWN','confidence':None,'projects':db.scalar(select(func.count()).select_from(Project))}
@router.get('/security/status')
def status(user:User=Depends(current_user)):
    return {'session_state':'UNKNOWN','reason':'No trained identity profile is available'}
@router.get('/audit-logs/')
def logs(limit:int=Query(25,ge=1,le=100),offset:int=Query(0,ge=0), db:Session=Depends(get_db),user:User=Depends(current_user)):
    q=select(AuditLog).where(AuditLog.user_id==user.id)
    items=db.scalars(q.order_by(AuditLog.id.desc()).offset(offset).limit(limit)).all()
    total=db.scalar(select(func.count()).select_from(AuditLog).where(AuditLog.user_id==user.id))
    return {'total':total,'items':[{'id':x.id,'timestamp':x.timestamp,'event':x.event,'type':x.category,'status':x.status,'session_id':x.session_id,'risk_level':None,'confidence':None} for x in items]}
@router.get('/telemetry/sessions/{session_id}/summary')
def session_summary(session_id:str,db:Session=Depends(get_db),user:User=Depends(current_user)):
    s=db.get(TelemetrySession,session_id)
    if s is None or s.user_id!=user.id:raise HTTPException(404,'Session not found')
    latest = db.scalar(select(BehavioralAnalysis).where(BehavioralAnalysis.session_id == s.id)
                       .order_by(BehavioralAnalysis.id.desc()).limit(1))
    result = latest.result if latest else analyze(db, user.id, s.id)
    return {'session_id':s.id,'keyboard_events':s.keyboard_count,'mouse_events':s.mouse_count,'average_dwell_time_ms':s.average_dwell_ms,'average_mouse_speed':s.average_mouse_speed,'confidence':None, **result}
