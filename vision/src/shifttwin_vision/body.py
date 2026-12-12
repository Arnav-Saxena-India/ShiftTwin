"""Raw landmarks in, a person standing in our coordinates out."""

from shifttwin_contracts import PoseFrame

from .landmarks import RawFrame


def to_station_axes(frames: list[RawFrame], *, stature_cm: float) -> list[PoseFrame]:
    """Level the body first: a CCTV camera looks down, so its "up" is not ours.
    Then scale to the worker's real height, put the floor at y = 0 and the origin
    between the ankles, turn x towards the pick, and smooth out the jitter.

    MediaPipe has no l5s1, neck or hand joints. Derive them.
    """
    raise NotImplementedError
