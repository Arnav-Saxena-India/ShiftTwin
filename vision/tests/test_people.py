"""Following several people, without a video: who counts, who is a double, and the order."""

from fastapi.testclient import TestClient

from shifttwin_contracts import PeopleMeasurement, VideoMeasurement
from shifttwin_vision import service
from shifttwin_vision.landmarks import RawFrame, Track, _distinct, _keep, _overlap
from test_body import standing

LEFT, MIDDLE, RIGHT = (0.05, 0.3, 0.2, 0.9), (0.4, 0.3, 0.55, 0.9), (0.7, 0.3, 0.85, 0.9)


def track(box, seconds=10.0, fps=15, scale=1.0):
    times = [i / fps for i in range(int(seconds * fps))]
    pose = standing(scale)
    return Track(
        frames=[RawFrame(seconds=t, landmarks=pose.landmarks) for t in times],
        boxes=[(t, box) for t in times],
    )


def test_overlap_is_one_for_the_same_box_and_zero_apart():
    assert _overlap(LEFT, LEFT) == 1
    assert _overlap(LEFT, RIGHT) == 0


def test_one_person_seen_in_the_whole_picture_and_a_tile_counts_once():
    almost_left = (0.06, 0.31, 0.2, 0.9)
    assert _distinct([LEFT, almost_left, RIGHT, MIDDLE], most=3) == [LEFT, RIGHT, MIDDLE]
    assert _distinct([LEFT, RIGHT, MIDDLE], most=2) == [LEFT, RIGHT]


def test_people_are_ordered_left_to_right():
    kept, passed = _keep([track(RIGHT), track(LEFT), track(MIDDLE)])
    assert [t.boxes[0][1] for t in kept] == [LEFT, MIDDLE, RIGHT]
    assert passed == 0


def test_someone_seen_for_under_3_seconds_is_walking_past():
    kept, passed = _keep([track(LEFT), track(RIGHT, seconds=2)])
    assert len(kept) == 1 and passed == 1


def test_two_crops_on_one_person_keep_the_bigger():
    bigger = (0.38, 0.25, 0.56, 0.95)
    kept, _ = _keep([track(MIDDLE), track(bigger)])
    assert [t.boxes[0][1] for t in kept] == [bigger]


def test_one_person_gets_the_same_numbers_as_measure(monkeypatch):
    """Both routes measure a person the same way."""
    one = track(MIDDLE)
    monkeypatch.setattr(service, "read_people", lambda path: ([one], 0))
    monkeypatch.setattr(service, "read_video", lambda path: one.frames)
    client = TestClient(service.app)
    form = {"stature_cm": 170}
    people = client.post("/vision/people", files={"video": ("a.mp4", b"x")}, data=form)
    single = client.post("/vision/measure", files={"video": ("a.mp4", b"x")}, data=form)
    found = PeopleMeasurement.model_validate(people.json())
    assert found.people[0].label == "Worker 1"
    assert found.people[0].measurement == VideoMeasurement.model_validate(single.json())
    assert len(found.people[0].boxes) == 20  # 10 seconds, two a second


def test_two_people_give_two_measurements_and_passers_by_are_mentioned(monkeypatch):
    monkeypatch.setattr(service, "read_people", lambda path: ([track(LEFT), track(RIGHT)], 1))
    response = TestClient(service.app).post(
        "/vision/people", files={"video": ("a.mp4", b"x")}, data={"stature_cm": 165})
    found = PeopleMeasurement.model_validate(response.json())
    assert [p.label for p in found.people] == ["Worker 1", "Worker 2"]
    assert found.warnings == ["1 person walked past and was left out."]


def test_nobody_long_enough_is_a_clear_422(monkeypatch):
    monkeypatch.setattr(service, "read_people", lambda path: ([], 2))
    response = TestClient(service.app).post(
        "/vision/people", files={"video": ("a.mp4", b"x")}, data={"stature_cm": 165})
    assert response.status_code == 422
