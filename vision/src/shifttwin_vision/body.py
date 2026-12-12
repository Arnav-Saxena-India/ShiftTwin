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


# MediaPipe Pose landmark numbers. Odd is the person's left.
SHOULDERS, HIPS, ANKLES = (11, 12), (23, 24), (27, 28)


def _mid(xyz: np.ndarray, pair: tuple[int, int]) -> np.ndarray:
    return xyz[:, pair, :].mean(axis=1)


def _upright(xyz: np.ndarray, share: float = 0.25) -> np.ndarray:
    """The frames where ankles-to-shoulders is longest: the worker stands straight."""
    length = np.linalg.norm(_mid(xyz, SHOULDERS) - _mid(xyz, ANKLES), axis=1)
    return length >= np.quantile(length, 1 - share)


def _rotation_onto(a: np.ndarray, b: np.ndarray) -> np.ndarray:
    """The 3x3 rotation that turns unit vector a onto unit vector b (Rodrigues)."""
    v, c = np.cross(a, b), float(a @ b)
    if c < -0.999999:  # opposite: half a turn about any axis at right angles
        axis = np.cross(a, [1.0, 0.0, 0.0] if abs(a[0]) < 0.9 else [0.0, 0.0, 1.0])
        axis /= np.linalg.norm(axis)
        return 2 * np.outer(axis, axis) - np.eye(3)
    k = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + k + k @ k / (1 + c)


def _level(xyz: np.ndarray) -> np.ndarray:
    """Turn the whole clip so the upright worker's ankles-to-shoulders points up.

    One rotation for every frame: the camera doesn't move, and a forward bend
    during a lift is real posture the engine has to score."""
    upright = _upright(xyz)
    up = (_mid(xyz, SHOULDERS) - _mid(xyz, ANKLES))[upright].mean(axis=0)
    rotation = _rotation_onto(up / np.linalg.norm(up), np.array([0.0, 1.0, 0.0]))
    return xyz @ rotation.T


def _face_forward(xyz: np.ndarray) -> np.ndarray:
    """Turn the levelled clip about y so the upright worker faces +x.

    Then z points to the worker's right, as the contract asks. Turning x
    towards the pick needs the lifts, so measure.py does that later."""
    left = (xyz[:, HIPS[0]] - xyz[:, HIPS[1]])[_upright(xyz)].mean(axis=0)
    forward = np.cross(left, [0.0, 1.0, 0.0])
    forward[1] = 0.0
    angle = np.arctan2(forward[2], forward[0])  # +x is angle 0
    cos, sin = np.cos(angle), np.sin(angle)
    rotation = np.array([[cos, 0, sin], [0, 1, 0], [-sin, 0, cos]])  # turns forward onto +x
    return xyz @ rotation.T


FEET = (29, 30, 31, 32)  # heels and toes
SHOULDER_TO_STATURE = 0.818  # shoulder height / standing height, adult average


def _floor(xyz: np.ndarray) -> float:
    """Floor height: the median lowest heel or toe over the upright frames."""
    return float(np.median(xyz[:, FEET, 1].min(axis=1)[_upright(xyz)]))


def _scale(xyz: np.ndarray, stature_cm: float) -> np.ndarray:
    """MediaPipe is only roughly in metres. Scale so the upright shoulders sit at
    the height they would on a worker of the height the user typed in."""
    shoulders = float(np.median(_mid(xyz, SHOULDERS)[_upright(xyz), 1])) - _floor(xyz)
    if shoulders <= 0:
        raise ValueError("Shoulders are not above the feet: the pose is unusable")
    return xyz * (SHOULDER_TO_STATURE * stature_cm / 100 / shoulders)


def _to_origin(xyz: np.ndarray) -> np.ndarray:
    """Floor at y = 0, and x = z = 0 midway between the upright worker's ankles.

    One shift for the whole clip, so a step towards the pick still shows."""
    ankles = np.median(_mid(xyz, ANKLES)[_upright(xyz)], axis=0)
    return xyz - np.array([ankles[0], _floor(xyz), ankles[2]])


def to_station_axes(frames: list[RawFrame], *, stature_cm: float) -> list[PoseFrame]:
    """Level the body first: a CCTV camera looks down, so its "up" is not ours.
    Then scale to the worker's real height, put the floor at y = 0 and the origin
    between the ankles, turn x towards the pick, and smooth out the jitter.

    MediaPipe has no l5s1, neck or hand joints. Derive them.
    """
    seconds, xyz, visibility = _to_arrays(frames)
    xyz = _to_origin(_scale(_face_forward(_level(xyz)), stature_cm))
    raise NotImplementedError  # steps 6-8 still to come
