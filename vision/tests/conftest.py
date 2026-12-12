"""A test for a function nobody has written yet shows as "xfailed", not as a
failure. Once the function exists, the same test has to pass."""

import pytest


def pytest_collection_modifyitems(items):
    for item in items:
        item.add_marker(pytest.mark.xfail(raises=NotImplementedError, strict=False))


@pytest.fixture
def frames():
    """One clean lift, 3 seconds at 30 fps. The load goes from 35 cm high and
    50 cm away to 80 cm high and 47 cm away, with a 60 degree turn."""
    from shifttwin_contracts import VideoMeasurement, sample

    return sample(VideoMeasurement, "video_measurement").frames
