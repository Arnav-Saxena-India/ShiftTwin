"""Finds each lift in a clip."""

from dataclasses import dataclass

import numpy as np

from shifttwin_contracts import Joint, PoseFrame

from .body import _smooth


@dataclass(frozen=True)
class Lift:
    pick: int  # frame index where the hands take the load
    place: int  # frame index where they let it go


DIP_SECONDS = 0.5  # a pick is the lowest point within this long either side
MIN_DIP = 0.10  # m: the pick is at least this far below the clip's usual hand height
STOP_SPEED = 0.4  # m/s: slower than this, the hands have stopped
MIN_TRAVEL = 0.15  # m: the place is at least this far from the pick


def hands(frames: list[PoseFrame]) -> np.ndarray:
    """(n, 3) midpoint of the two hands: they hold the load together."""
    return np.array([np.add(f.joints[Joint.HAND_L], f.joints[Joint.HAND_R]) / 2 for f in frames])


def reach(frames: list[PoseFrame], points: np.ndarray) -> np.ndarray:
    """(n,) horizontal distance from the midpoint of the ankles, as NIOSH measures it."""
    ankles = np.array([np.add(f.joints[Joint.ANKLE_L], f.joints[Joint.ANKLE_R]) / 2 for f in frames])
    return np.hypot(*(points - ankles)[:, [0, 2]].T)


def _first_lowest(t: np.ndarray, values: np.ndarray, half: float) -> np.ndarray:
    """True where a value is the first lowest within half seconds either side."""
    lo = np.searchsorted(t, t - half)
    hi = np.searchsorted(t, t + half, side="right")
    return np.array([lo[i] + np.argmin(values[lo[i]:hi[i]]) == i for i in range(len(t))])


def find_lifts(frames: list[PoseFrame]) -> list[Lift]:
    """The load is low at a dip in hand height. A lift stops there and then at a
    surface further on; a lowering stops at a surface first, then at the dip."""
    if len(frames) < 3:
        return []
    t = np.array([f.seconds for f in frames])
    path = _smooth(t, hands(frames)[:, None, :])[:, 0]
    height, out = path[:, 1], reach(frames, path)

    # Speed over 0.1 s either side, by time: jitter cancels and dropped frames don't matter.
    step = 0.1
    ahead = np.stack([np.interp(t + step, t, path[:, k]) for k in range(3)], axis=1)
    behind = np.stack([np.interp(t - step, t, path[:, k]) for k in range(3)], axis=1)
    speed = np.linalg.norm(ahead - behind, axis=1) / (2 * step)

    dips = np.flatnonzero(_first_lowest(t, height, DIP_SECONDS) & (height < np.median(height) - MIN_DIP))
    stops = np.flatnonzero(_first_lowest(t, speed, 0.15) & (speed < STOP_SPEED))

    # Between two dips the hands come back to the body: the stop with the least
    # reach. Stops before it belong to the first dip, stops after it to the second.
    # shortcut: with no rest between tasks a pause at the top of a lift can be
    # taken for the rest; time how long each stop lasts if real clips do that.
    bounds = [-1]
    for a, b in zip(dips, dips[1:]):
        between = stops[(stops > a) & (stops < b)]
        bounds.append(int(between[np.argmin(out[between])]) if len(between) else int(a + b) // 2)
    bounds.append(len(frames))

    lifts = []
    for k, dip in enumerate(dips):
        mine = stops[(stops > bounds[k]) & (stops < bounds[k + 1]) & (stops != dip)]
        candidates = mine[np.linalg.norm(path[mine] - path[dip], axis=1) >= MIN_TRAVEL]
        if len(candidates):
            # The stop where the hands reach furthest out: the load on a
            # surface, not the rest or a pause at the top of the lift.
            other = int(candidates[np.argmax(out[candidates])])
            lifts.append(Lift(int(dip), other) if other > dip else Lift(other, int(dip)))
    return lifts
