"""Raw landmarks in, a person standing in our coordinates out."""

import numpy as np

from shifttwin_contracts import PoseFrame

from .landmarks import RawFrame


def _to_arrays(frames: list[RawFrame]) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Times (n,), positions (n, 33, 3) with y pointing up, visibility (n, 33).

    MediaPipe's y points down. Flipping y and z together is a 180 degree turn
    about x, so left and right stay the right way round."""
    seconds = np.array([f.seconds for f in frames], dtype=float)
    raw = np.array([f.landmarks for f in frames], dtype=float)  # (n, 33, 4)
    xyz = raw[:, :, :3] * np.array([1.0, -1.0, -1.0])
    return seconds, xyz, raw[:, :, 3]


def to_station_axes(frames: list[RawFrame], *, stature_cm: float) -> list[PoseFrame]:
    """Level the body first: a CCTV camera looks down, so its "up" is not ours.
    Then scale to the worker's real height, put the floor at y = 0 and the origin
    between the ankles, turn x towards the pick, and smooth out the jitter.

    MediaPipe has no l5s1, neck or hand joints. Derive them.
    """
    seconds, xyz, visibility = _to_arrays(frames)
    raise NotImplementedError  # steps 2-8 still to come
