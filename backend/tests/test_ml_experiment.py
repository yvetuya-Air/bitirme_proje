from dataclasses import replace
from uuid import uuid4

from fastapi.testclient import TestClient
import pytest

from app.main import app
from app.services.ml_experiment import (
    FEATURES, MIN_TRAINING, compare_partition, fit_isolation,
    fixture_partitions, metric_summary, synthetic_comparison, vector,
)
from test_demo import snapshot


def test_training_does_not_consume_probes_and_filters_invalid_records():
    training, probes = fixture_partitions()
    all_ids = [item.id for item in training]
    for pairs in probes.values():
        all_ids.extend(item.id for pair in pairs for item in pair)
    assert len(set(all_ids)) == len(all_ids)

    assert fit_isolation(training[:5]) is None
    assert fit_isolation(training[:MIN_TRAINING - 1]) is None
    invalid = replace(training[0], features={FEATURES[0]: float("nan")})
    assert vector(invalid) is None
    assert fit_isolation([invalid, *training[:MIN_TRAINING - 1]]) is None
    for value in (-1, 1e10, float("inf"), None, "100", True):
        assert vector(replace(training[0], features={**training[0].features, FEATURES[0]: value})) is None

    first_test = probes["test"][0][0]
    with pytest.raises(ValueError, match="Only labeled genuine training"):
        fit_isolation([*training, first_test])
    with pytest.raises(ValueError, match="Only labeled genuine training"):
        fit_isolation([*training, probes["validation"][0][0]])

    model = fit_isolation(training)
    scaler = model.named_steps["standardscaler"]
    assert list(scaler.mean_) == pytest.approx([
        sum(item.features[key] for item in training) / len(training) for key in FEATURES
    ])
    reference = [item.features for item in training]
    validation_before = compare_partition("validation", probes["validation"], reference, model)
    changed_test = replace(first_test, features={key: 3000 for key in FEATURES})
    test_before = compare_partition("test", probes["test"], reference, model)
    modified_pairs = [(changed_test, probes["test"][0][1]), *probes["test"][1:]]
    test_after = compare_partition("test", modified_pairs, reference, model)
    validation_after = compare_partition("validation", probes["validation"], reference, model)
    assert test_before["observations"][0] != test_after["observations"][0]
    assert test_before["observations"][1:] == test_after["observations"][1:]
    assert validation_before["observations"] == validation_after["observations"]
    assert validation_before["metrics"] == validation_after["metrics"]

    invalid_pairs = [(invalid, probes["test"][0][1]), *probes["test"][1:]]
    available = compare_partition("test", invalid_pairs, reference, model)
    assert available["excluded_pairs"] == 1
    assert len(available["observations"]) == 2 * (len(probes["test"]) - 1)
    empty = compare_partition("test", [], reference, model)
    assert empty["metrics"] == {"statistical": None, "isolation": None}


def test_synthetic_confusion_and_boundary_rules():
    assert metric_summary([], isolation=True) is None
    result = metric_summary([(0, 1), (1, 0)], isolation=True)
    assert result["far"]["estimate"] == result["frr"]["estimate"] == 0.5
    assert result["eer"]["estimate"] == 0.5
    assert set(result["confusion"].values()) == {1}
    assert metric_summary([(3.5, 3.5)] * 2, isolation=False)["frr"]["estimate"] == 1
    assert metric_summary([(0, 0)] * 2, isolation=True)["frr"]["estimate"] == 0


def stable_fields(result):
    return {
        **result,
        "training": {"sessions": result["training"]["sessions"]},
        "partitions": {key: {name: value for name, value in partition.items() if name != "prediction_ms"}
                       for key, partition in result["partitions"].items()},
    }


def test_synthetic_comparison_deterministic_and_isolated():
    expected = stable_fields(synthetic_comparison())
    assert expected["pilot"]["status"] == "INSUFFICIENT_TRAINING_DATA"
    assert expected["pilot"]["metrics"] is None
    assert expected["partitions"]["test"]["pairs"] == 24
    with TestClient(app) as client:
        route = "/ml-experiment/synthetic-comparison"
        assert client.get(route).status_code == 401
        owners = []
        for _ in range(2):
            credentials = {"username": f"ml_test_{uuid4().hex[:10]}", "password": uuid4().hex}
            assert client.post("/auth/register", json=credentials).status_code == 201
            token = client.post("/auth/login", json=credentials).json()["access_token"]
            owners.append((credentials["username"], {"Authorization": f"Bearer {token}"}))
        before = snapshot()
        for username, auth in owners:
            dashboard = client.get("/dashboard/summary", headers=auth).json()
            study = client.get("/research/participation", headers=auth).json()
            demo = client.get("/demo/timeline", headers=auth).json()
            response = client.get(route, headers=auth)
            assert response.status_code == 200
            assert username not in response.text
            assert stable_fields(response.json()) == expected
            assert client.get("/dashboard/summary", headers=auth).json() == dashboard
            assert client.get("/research/participation", headers=auth).json() == study
            assert client.get("/demo/timeline", headers=auth).json() == demo
        assert snapshot() == before
