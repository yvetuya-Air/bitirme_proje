"""Deterministic, disposable fixtures for the demonstration. No database access."""

from dataclasses import dataclass
from random import Random

from app.services.behavior_service import (
    DEVIATION_THRESHOLD,
    MIN_BASELINE_SESSIONS,
    evaluate_session,
    features_of,
)

SEED = 731
SAMPLES = 12


@dataclass(frozen=True)
class SyntheticSession:
    key_samples: int
    flight_samples: int
    mouse_samples: int
    dwell_sum: float
    flight_sum: float
    mouse_speed_sum: float


def synthesize(rng, means, spreads, mouse_samples=SAMPLES):
    counts = (SAMPLES, SAMPLES, mouse_samples)
    totals = [
        sum(rng.randint(center - spread, center + spread) for _ in range(count))
        for center, spread, count in zip(means, spreads, counts)
    ]
    return SyntheticSession(*counts, *totals)


def demo_timeline():
    rng = Random(SEED)
    reference = []
    sessions = []

    def append(kind, scenario, sample):
        analysis = evaluate_session(sample, reference)
        sessions.append({
            "id": f"demo-{len(sessions) + 1}",
            "kind": kind,
            "scenario": scenario,
            "features": features_of(sample),
            "samples": {"dwell": sample.key_samples, "flight": sample.flight_samples,
                        "mouse": sample.mouse_samples},
            "analysis": {
                key: analysis[key] for key in (
                    "behavioral_status", "baseline_sessions", "reason",
                    "feature_comparison", "unusual_features",
                ) if key in analysis
            },
        })

    append("incomplete", "regular", synthesize(rng, (100, 140, 400), (9, 14, 40), mouse_samples=0))
    for _ in range(MIN_BASELINE_SESSIONS):
        sample = synthesize(rng, (100, 140, 400), (9, 14, 40))
        append("reference", "regular", sample)
        reference.append(features_of(sample))
    for scenario, means, spreads in (
        ("regular", (100, 140, 400), (9, 14, 40)),
        ("fast", (62, 78, 600), (8, 13, 55)),
        ("slow_irregular", (225, 340, 245), (90, 140, 95)),
    ):
        append("comparison", scenario, synthesize(rng, means, spreads))

    return {
        "mode": "DEMO",
        "subject": "DEMO-01",
        "seed": SEED,
        "threshold": DEVIATION_THRESHOLD,
        "sessions": sessions,
    }
