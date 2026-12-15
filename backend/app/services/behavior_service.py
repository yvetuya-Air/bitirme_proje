"""Non-biometric statistical deviations: NOT proof of identity or a calibrated confidence."""
from statistics import median
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.models.domain import TelemetrySession
from app.models.behavior import BehavioralFeatures

MIN_BASELINE_SESSIONS = 5
MIN_KEY_SAMPLES = 5
MIN_MOUSE_SAMPLES = 5
DEVIATION_THRESHOLD = 3.5

def features_of(row):
    return {
        "average_dwell_ms": row.dwell_sum / row.key_samples if row.key_samples else None,
        "average_flight_ms": row.flight_sum / row.flight_samples if row.flight_samples else None,
        "average_mouse_speed": row.mouse_speed_sum / row.mouse_samples if row.mouse_samples else None,
    }

def statistical_deviations(observed, history):
    deviations = {}
    for key, value in observed.items():
        reference = [sample[key] for sample in history if sample[key] is not None]
        if value is None or len(reference) < MIN_BASELINE_SESSIONS:
            continue
        center = median(reference)
        mad = median(abs(sample - center) for sample in reference)
        scale = max(1.4826 * mad, abs(center) * 0.2, 1.0)
        deviations[key] = {
            "observed": round(value, 3),
            "historical_median": round(center, 3),
            "historical_mad": round(mad, 3),
            "normalization_scale": round(scale, 3),
            "deviation": round(abs(value - center) / scale, 3),
        }
    return deviations


def analyze(db: Session, user_id: int, session_id: str):
    current = db.get(BehavioralFeatures, session_id)
    session = db.get(TelemetrySession, session_id)
    if not current or not session or current.user_id != user_id or session.user_id != user_id:
        return {"behavioral_status": "INSUFFICIENT_DATA", "baseline_sessions": 0, "reason": "No current session features"}
    history = db.scalars(select(BehavioralFeatures).join(
        TelemetrySession, TelemetrySession.id == BehavioralFeatures.session_id
    ).where(
        BehavioralFeatures.user_id == user_id,
        TelemetrySession.created_at < session.created_at,
        BehavioralFeatures.key_samples >= MIN_KEY_SAMPLES,
        BehavioralFeatures.mouse_samples >= MIN_MOUSE_SAMPLES
    ).order_by(TelemetrySession.created_at.desc()).limit(50)).all()
    return evaluate_session(current, [features_of(row) for row in history])


def evaluate_session(current, history):
    """Score a session from explicit reference features, independently of storage."""
    if current.key_samples < MIN_KEY_SAMPLES or current.mouse_samples < MIN_MOUSE_SAMPLES:
        status = "INSUFFICIENT_DATA"
        reason = "Collect more keyboard and mouse samples in this session"
    elif len(history) < MIN_BASELINE_SESSIONS:
        status = "LEARNING"
        reason = "Baseline needs at least five other sessions with both modalities"
    else:
        comparison = statistical_deviations(features_of(current), history)
        deviations = {key: item["deviation"] for key, item in comparison.items()}
        unusual = [key for key, deviation in deviations.items() if deviation >= DEVIATION_THRESHOLD]
        if len(deviations) >= 2:
            status = "POTENTIAL_ANOMALY" if len(unusual) >= 2 else "CONSISTENT"
            reason = "Multiple features deviate from historical medians" if len(unusual) >= 2 else "No substantial multimodal deviation observed"
            return {"behavioral_status": status, "baseline_sessions": len(history),
                    "feature_deviations": deviations, "feature_comparison": comparison,
                    "unusual_features": unusual, "reason": reason,
                    "model_status": "STATISTICAL_BASELINE", "confidence_score": None,
                    "security_state": "UNKNOWN"}
        status = "INSUFFICIENT_DATA"
        reason = "Fewer than two features have sufficient historical measurements"
    return {"behavioral_status":status,"baseline_sessions":len(history),"reason":reason,
            "model_status":"MODEL_NOT_TRAINED","confidence_score":None,"security_state":"UNKNOWN"}

def update_features(db: Session, user_id: int, session_id: str, keyboard_events, mouse_events):
    row = db.get(BehavioralFeatures, session_id)
    if row is None:
        row = BehavioralFeatures(session_id=session_id,user_id=user_id)
        db.add(row)
    accumulate_features(row, keyboard_events, mouse_events)
    return row


def accumulate_features(row, keyboard_events, mouse_events):
    for ev in keyboard_events:
        dwell = ev.dwell_time_ms if ev.dwell_time_ms is not None else ev.dwell_time
        flight = ev.flight_time_ms if ev.flight_time_ms is not None else ev.flight_time
        if dwell is not None:
            row.key_samples = (row.key_samples or 0) + 1
            row.dwell_sum = (row.dwell_sum or 0) + dwell
        if flight is not None:
            row.flight_samples = (row.flight_samples or 0) + 1
            row.flight_sum = (row.flight_sum or 0) + flight
    for ev in mouse_events:
        if ev.speed is not None:
            row.mouse_samples = (row.mouse_samples or 0) + 1
            row.mouse_speed_sum = (row.mouse_speed_sum or 0) + ev.speed
