"""Locked analysis plan for the voluntary study. No authentication decisions."""

from math import sqrt
from random import Random

from app.services.behavior_service import (
    DEVIATION_THRESHOLD, MIN_BASELINE_SESSIONS, MIN_KEY_SAMPLES,
    MIN_MOUSE_SAMPLES, features_of, statistical_deviations,
)

PROTOCOL_VERSION = "BG-RESEARCH-1"
SPLITS = ("train",) * MIN_BASELINE_SESSIONS + ("validation", "test")
BINS = (0, 1, 2, 3, DEVIATION_THRESHOLD, 5, 10)
MIN_PAIRS = 2


def eligible(session):
    return (session.key_samples >= MIN_KEY_SAMPLES
            and session.flight_samples >= MIN_KEY_SAMPLES
            and session.mouse_samples >= MIN_MOUSE_SAMPLES)


def score(probe, reference):
    deviations = sorted(
        (item["deviation"] for item in statistical_deviations(probe, reference).values()),
        reverse=True,
    )
    return deviations[1] if len(deviations) >= 2 else None


def score_pairs(profiles):
    """Each participant contributes to at most one block per partition."""
    pairs = []
    for (reference, genuine), (_, other_probe) in zip(profiles[::2], profiles[1::2]):
        own_score = score(genuine, reference)
        other_score = score(other_probe, reference)
        if own_score is not None and other_score is not None:
            pairs.append((own_score, other_score))
    return pairs


def wilson(errors, size, z=1.959963984540054):
    rate = errors / size
    correction = 1 + z * z / size
    center = (rate + z * z / (2 * size)) / correction
    margin = z * sqrt(rate * (1 - rate) / size + z * z / (4 * size * size)) / correction
    return {"estimate": rate, "ci95": [max(0, center - margin), min(1, center + margin)],
            "errors": errors, "n": size}


def eer(pairs):
    # Start below all scores (reject everyone), then accept tied scores together.
    counts = {}
    for genuine, impostor in pairs:
        counts.setdefault(genuine, [0, 0])[0] += 1
        counts.setdefault(impostor, [0, 0])[1] += 1
    accepted_genuine = accepted_impostor = 0
    size = len(pairs)
    for genuine, impostor in (counts[key] for key in sorted(counts)):
        previous = size - accepted_genuine - accepted_impostor
        accepted_genuine += genuine
        accepted_impostor += impostor
        current = size - accepted_genuine - accepted_impostor
        if current <= 0:
            weight = previous / (previous - current)
            return (accepted_impostor - impostor + weight * impostor) / size


def histogram(scores):
    return [
        {"lower": lower, "upper": upper,
         "count": sum(lower <= value and (upper is None or value < upper) for value in scores)}
        for lower, upper in zip(BINS, (*BINS[1:], None))
    ]


def evaluate(profiles):
    pairs = score_pairs(profiles)
    size = len(pairs)
    result = {"protocol": PROTOCOL_VERSION, "threshold": DEVIATION_THRESHOLD,
              "eligible_participants": len(profiles), "paired_participants": size * 2,
              "genuine_trials": size, "impostor_trials": size}
    if size < MIN_PAIRS:
        return {**result, "status": "insufficient_data", "far": None, "frr": None, "eer": None,
                "histograms": None}
    genuine, impostor = zip(*pairs)
    rng = Random(4389)
    bootstrap = sorted(eer(rng.choices(pairs, k=size)) for _ in range(1000))
    lower, upper = bootstrap[25], bootstrap[974]
    return {
        **result, "status": "available",
        "far": wilson(sum(value < DEVIATION_THRESHOLD for value in impostor), size),
        "frr": wilson(sum(value >= DEVIATION_THRESHOLD for value in genuine), size),
        "eer": {"estimate": eer(pairs), "ci95": [lower, upper], "n_pairs": size,
                "method": "paired_percentile_bootstrap", "resamples": 1000},
        "histograms": {"genuine": histogram(genuine), "impostor": histogram(impostor)},
    }


def profiles_for(sessions, split):
    """Input is ordered by random pseudonym and session ordinal."""
    participants = {}
    for item in sessions:
        participants.setdefault(item.participant_id, {})[item.ordinal] = item
    probe_ordinal = SPLITS.index(split) + 1
    profiles = []
    for records in participants.values():
        reference = [records.get(i) for i in range(1, MIN_BASELINE_SESSIONS + 1)]
        probe = records.get(probe_ordinal)
        if (probe and probe.split == split and eligible(probe)
                and all(item and item.split == "train" and eligible(item) for item in reference)):
            profiles.append(([features_of(item) for item in reference], features_of(probe)))
    return profiles
