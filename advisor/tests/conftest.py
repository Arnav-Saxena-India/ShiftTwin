"""A test for a function nobody has written yet shows as "xfailed", not as a
failure. Once the function exists, the same test has to pass."""

import pytest

from shifttwin_contracts import LiftTask, OptimiseResult, sample


def pytest_collection_modifyitems(items):
    for item in items:
        item.add_marker(pytest.mark.xfail(raises=NotImplementedError, strict=False))


@pytest.fixture(autouse=True)
def no_model(monkeypatch):
    """Tests never call a real model. The rules must be good enough alone."""
    for name in ("MODEL_URL", "MODEL_NAME", "MODEL_KEY"):
        monkeypatch.delenv(name, raising=False)


@pytest.fixture
def task():
    return sample(LiftTask, "lift_task")


@pytest.fixture
def result():
    return sample(OptimiseResult, "optimise_result")
