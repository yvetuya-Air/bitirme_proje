"""Offline synthetic benchmark. This module has no account or database input."""

from dataclasses import dataclass
from math import isfinite
from random import Random
from time import perf_counter

from sklearn import __version__ as sklearn_version
from sklearn.ensemble import IsolationForest
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

from app.services.behavior_service import DEVIATION_THRESHOLD, features_of
from app.services.demo import synthesize
from app.services.research import MIN_PAIRS, SPLITS, eer, score, wilson

FEATURES = ("average_dwell_ms", "average_flight_ms", "average_mouse_speed")
LIMITS = (60000, 60000, 1000000)
DATA_SEED = 804
MIN_TRAINING = 32
TRAINING_SIZE = 48
ISOLATION_THRESHOLD = 0.0
MODEL_PARAMETERS = {
    "n_estimators": 128, "max_samples": "auto", "contamination": 0.1,
    "max_features": 1.0, "bootstrap": False, "random_state": 2026, "n_jobs": 1,
}


@dataclass(frozen=True)
class Observation:
    id: str
    split: str
    label: str
    features: dict[str, float | None]


def vector(observation):
    values = tuple(observation.features.get(key) for key in FEATURES)
    if all(type(value) in (int, float) and 0 <= value <= limit and isfinite(value)
           for value, limit in zip(values, LIMITS)):
        return values
    return None


def training_only(records):
    if any(item.split != "train" or item.label != "genuine" for item in records):
        raise ValueError("Only labeled genuine training records can fit the reference")
    return [item for item in records if vector(item) is not None]


def fit_isolation(records):
    eligible = training_only(records)
    if len(eligible) < MIN_TRAINING:
        return None
    model = make_pipeline(StandardScaler(), IsolationForest(**MODEL_PARAMETERS))
    model.fit([vector(item) for item in eligible])
    return model


def metric_summary(pairs, *, isolation):
    size = len(pairs)
    if size < MIN_PAIRS:
        return None
    reject = ((lambda value: value > ISOLATION_THRESHOLD) if isolation
              else (lambda value: value >= DEVIATION_THRESHOLD))
    false_rejection = sum(reject(genuine) for genuine, _ in pairs)
    false_acceptance = sum(not reject(impostor) for _, impostor in pairs)
    rng = Random(4389)
    bootstrap = sorted(eer(rng.choices(pairs, k=size)) for _ in range(1000))
    return {
        "far": wilson(false_acceptance, size),
        "frr": wilson(false_rejection, size),
        "eer": {"estimate": eer(pairs), "ci95": [bootstrap[25], bootstrap[974]], "n": size},
        "confusion": {
            "genuine_accepted": size - false_rejection, "genuine_rejected": false_rejection,
            "impostor_accepted": false_acceptance, "impostor_rejected": size - false_acceptance,
        },
    }


def fixture_partitions():
    def generate(rng, split, index, label):
        prototype = (100, 140, 400) if label == "genuine" else (155, 225, 480)
        offsets = (16, 25, 70) if label == "genuine" else (40, 60, 100)
        means = tuple(center + rng.randint(-spread, spread) for center, spread in zip(prototype, offsets))
        features = features_of(synthesize(rng, means, (8, 13, 40)))
        return Observation(f"ml-{split}-{index}-{label}", split, label, features)

    rng = Random(DATA_SEED)
    training = [generate(rng, "train", index, "genuine") for index in range(1, TRAINING_SIZE + 1)]
    probes = {}
    for seed, split, size in ((DATA_SEED + 1, "validation", 20), (DATA_SEED + 2, "test", 24)):
        rng = Random(seed)
        probes[split] = [
            (generate(rng, split, index, "genuine"), generate(rng, split, index, "impostor"))
            for index in range(1, size + 1)
        ]
    return training, probes


def compare_partition(split, pairs, reference, model):
    eligible = [(a, b) for a, b in pairs
                if a.split == b.split == split and a.label == "genuine" and b.label == "impostor"
                and vector(a) is not None and vector(b) is not None]
    observations = [item for pair in eligible for item in pair]

    start = perf_counter()
    statistical = [score(item.features, reference) for item in observations]
    stat_ms = (perf_counter() - start) * 1000
    start = perf_counter()
    isolation = [-float(value) for value in model.decision_function(
        [vector(item) for item in observations]
    )] if observations else []
    iso_ms = (perf_counter() - start) * 1000

    return {
        "pairs": len(eligible), "excluded_pairs": len(pairs) - len(eligible),
        "prediction_ms": {"statistical": stat_ms, "isolation": iso_ms},
        "metrics": {
            "statistical": metric_summary(list(zip(statistical[::2], statistical[1::2])), isolation=False),
            "isolation": metric_summary(list(zip(isolation[::2], isolation[1::2])), isolation=True),
        },
        "observations": [
            {"id": item.id, "label": item.label, "features": item.features,
             "statistical": {"score": stat, "rejected": stat >= DEVIATION_THRESHOLD},
             "isolation": {"score": iso, "rejected": iso > ISOLATION_THRESHOLD}}
            for item, stat, iso in zip(observations, statistical, isolation)
        ],
    }


def synthetic_comparison():
    training, probes = fixture_partitions()
    start = perf_counter()
    reference = [item.features for item in training_only(training)]
    stat_ms = (perf_counter() - start) * 1000
    start = perf_counter()
    model = fit_isolation(training)
    iso_ms = (perf_counter() - start) * 1000
    return {
        "source": "SYNTHETIC",
        "data_seed": DATA_SEED,
        "sklearn_version": sklearn_version,
        "model_parameters": MODEL_PARAMETERS,
        "thresholds": {"statistical": DEVIATION_THRESHOLD, "isolation": ISOLATION_THRESHOLD},
        "training": {"sessions": len(reference), "preparation_ms": {"statistical": stat_ms, "isolation": iso_ms}},
        "pilot": {"status": "INSUFFICIENT_TRAINING_DATA", "planned_sessions": SPLITS.count("train"),
                  "experimental_minimum": MIN_TRAINING, "metrics": None},
        "partitions": {split: compare_partition(split, pairs, reference, model)
                       for split, pairs in probes.items()},
    }


if __name__ == "__main__":
    import json
    print(json.dumps(synthetic_comparison(), indent=2))
