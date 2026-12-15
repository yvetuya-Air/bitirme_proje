from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool
from app.database.base import Base
from app.models import User, RevokedToken, BehavioralFeatures
from app.services.behavior_service import analyze, update_features
from app.models.domain import TelemetrySession
from types import SimpleNamespace

def test_baseline_learning_and_conservative_deviation():
    engine=create_engine('sqlite://', connect_args={'check_same_thread':False}, poolclass=StaticPool)
    Base.metadata.create_all(engine)
    with Session(engine) as db:
        user=User(username='baseline_user', password_hash='not-used', role='user', is_active=True)
        db.add(user)
        db.flush()
        for i in range(6):
            sid=f'session_{i:03}'
            db.add(TelemetrySession(id=sid, user_id=user.id))
            keys=[SimpleNamespace(dwell_time_ms=100+i, dwell_time=None, flight_time_ms=75+i, flight_time=None) for _ in range(10)]
            moves=[SimpleNamespace(speed=200+i) for _ in range(10)]
            update_features(db,user.id,sid,keys,moves)
            db.flush()
            state=analyze(db,user.id,sid)
            if i<5: assert state['behavioral_status']=='LEARNING'
        assert state['behavioral_status']=='CONSISTENT'
        assert state['confidence_score'] is None
        db.add(TelemetrySession(id='session_outlier',user_id=user.id))
        update_features(db,user.id,'session_outlier',
            [SimpleNamespace(dwell_time_ms=3000,dwell_time=None,flight_time_ms=5000,flight_time=None) for _ in range(10)],
            [SimpleNamespace(speed=9500) for _ in range(10)])
        db.flush()
        deviation=analyze(db,user.id,'session_outlier')
        assert deviation['behavioral_status']=='POTENTIAL_ANOMALY'
        assert deviation['security_state']=='UNKNOWN'
    engine.dispose()
