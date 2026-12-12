"""Turns a moving person into the five numbers that describe the station."""

import numpy as np

from shifttwin_contracts import Joint, Measured, PoseFrame, VideoMeasurement

from .body import _smooth
from .lifts import find_lifts, hands, reach

# How far lifts may disagree before we trust a number less: the accuracy we
# promise against the tape measure (README), and a guess for the turn.
TOLERANCE = {"height": 8.0, "distance": 10.0, "turn": 15.0}
ENOUGH_LIFTS = 3


def _twist(frame: PoseFrame) -> float:
    """Degrees the shoulders are turned away from the hips, seen from above."""
    def heading(left: Joint, right: Joint) -> float:
        dx, _, dz = np.subtract(frame.joints[right], frame.joints[left])
        return np.degrees(np.arctan2(dz, dx))
    turn = heading(Joint.SHOULDER_L, Joint.SHOULDER_R) - heading(Joint.HIP_L, Joint.HIP_R)
    return abs((turn + 180) % 360 - 180)


def _measured(values: list[float], tolerance: float, seen: float) -> Measured:
    """The median, trusted less when lifts disagree, the body is hard to see, or
    there are too few lifts to compare."""
    spread = float(np.median(np.abs(np.subtract(values, np.median(values)))))
    agree = max(0.0, 1 - spread / tolerance)
    confidence = seen * agree * min(1.0, len(values) / ENOUGH_LIFTS)
    return Measured(value=round(float(np.median(values)), 1), confidence=round(confidence, 2))


def _pick_on_x(frames: list[PoseFrame], direction: np.ndarray) -> list[PoseFrame]:
    """Turn every frame about y so x points at the pick, as the contract asks."""
    angle = np.arctan2(direction[1], direction[0])
    cos, sin = np.cos(angle), np.sin(angle)
    rotation = np.array([[cos, 0, sin], [0, 1, 0], [-sin, 0, cos]])
    return [
        f.model_copy(update={"joints": {j: tuple(float(v) for v in rotation @ p) for j, p in f.joints.items()}})
        for f in frames
    ]


def measure(frames: list[PoseFrame], *, fps: float) -> VideoMeasurement:
    """Take the median over all lifts in the clip. Report low confidence, and
    say why in `warnings`, when the camera angle hides something."""
    lifts = find_lifts(frames)
    warnings = []
    seen = float(np.mean([f.visibility for f in frames])) if frames else 0.0

    if not lifts:
        nothing = Measured(value=0, confidence=0)
        return VideoMeasurement(
            pick_height_cm=nothing, pick_distance_cm=nothing, place_height_cm=nothing,
            place_distance_cm=nothing, turn_deg=nothing, lifts_seen=0, fps=fps, frames=frames,
            warnings=["No lift was found. Film at least one whole pick and place, with the hands in view."],
            source="video",
        )

    t = np.array([f.seconds for f in frames])
    path = _smooth(t, hands(frames)[:, None, :])[:, 0]
    out = reach(frames, path)
    picks = [lift.pick for lift in lifts]
    places = [lift.place for lift in lifts]

    found = {
        "pick_height_cm": _measured(list(path[picks, 1] * 100), TOLERANCE["height"], seen),
        "pick_distance_cm": _measured(list(out[picks] * 100), TOLERANCE["distance"], seen),
        "place_height_cm": _measured(list(path[places, 1] * 100), TOLERANCE["height"], seen),
        "place_distance_cm": _measured(list(out[places] * 100), TOLERANCE["distance"], seen),
        "turn_deg": _measured([_twist(frames[i]) for i in places], TOLERANCE["turn"], seen),
    }

    if len(lifts) < ENOUGH_LIFTS:
        warnings.append(f"Only {len(lifts)} lift(s) seen. Film {ENOUGH_LIFTS} or more so we can check the numbers agree.")
    if seen < 0.5:
        warnings.append("The worker is hard to see in much of the clip. Please check every number.")
    for name, value in found.items():
        if value.confidence < 0.5 and len(lifts) >= ENOUGH_LIFTS and seen >= 0.5:
            warnings.append(f"{name.replace('_', ' ')} changes a lot from lift to lift. Please check it.")

    direction = np.median(path[picks][:, [0, 2]], axis=0)
    return VideoMeasurement(
        **found, lifts_seen=len(lifts), fps=fps, frames=_pick_on_x(frames, direction),
        warnings=warnings, source="video",
    )
