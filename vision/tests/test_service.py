import tempfile
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from shifttwin_contracts import VideoMeasurement
from shifttwin_vision import service

client = TestClient(service.app)


def post(name, data=b"not really a video"):
    return client.post(
        "/vision/measure", files={"video": (name, data)}, data={"stature_cm": 170}
    )


def test_answers_with_the_agreed_shape(monkeypatch):
    def not_written(path):
        raise NotImplementedError

    monkeypatch.setattr(service, "read_video", not_written)
    response = post("lift.mp4")
    assert response.status_code == 200
    VideoMeasurement.model_validate(response.json())


@pytest.mark.parametrize("name", ["cam3.avi", "cam3.MKV", "cam3.mp4"])
def test_takes_what_cctv_recorders_export(monkeypatch, name):
    monkeypatch.setattr(service, "read_video", lambda path: [])
    assert post(name).status_code == 422  # opened it, found nobody


def test_refuses_other_files():
    assert post("notes.pdf").status_code == 415


def test_the_video_is_deleted(monkeypatch, tmp_path):
    monkeypatch.setattr(tempfile, "tempdir", str(tmp_path))
    seen = []

    def spy(path: Path):
        assert path.exists()
        seen.append(path)
        return []

    monkeypatch.setattr(service, "read_video", spy)
    assert post("lift.mp4").status_code == 422
    assert seen and not seen[0].exists()
