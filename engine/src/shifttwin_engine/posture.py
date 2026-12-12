"""Predicts how a person of a given size stands to reach a point.

This is what lets us score a layout nobody has tried yet: move the bin, and the
body has to move with it.
"""

from shifttwin_contracts import Joints, Keyframe, Layout, Worker


def reach(worker: Worker, *, distance_cm: float, height_cm: float, turn_deg: float) -> Joints:
    """The least awkward balanced posture that puts both hands on the point."""
    raise NotImplementedError


def lever_arm_cm(joints: Joints) -> float:
    """Horizontal distance from L5/S1 to the middle of the hands."""
    raise NotImplementedError


def keyframes(worker: Worker, layout: Layout) -> list[Keyframe]:
    """One lift cycle for the 3D replay: stand, pick, lift, place, stand."""
    raise NotImplementedError
