"""Turns a moving person into the five numbers that describe the station."""

from shifttwin_contracts import PoseFrame, VideoMeasurement


def measure(frames: list[PoseFrame], *, fps: float) -> VideoMeasurement:
    """Take the median over all lifts in the clip. Report low confidence, and
    say why in `warnings`, when the camera angle hides something."""
    raise NotImplementedError
