"""REBA, Rapid Entire Body Assessment (Hignett and McAtamney, 2000)."""

from dataclasses import dataclass

from shifttwin_contracts import Grip, Joints, Reba


@dataclass(frozen=True)
class Angles:
    """Degrees from upright. Positive is forward flexion."""

    trunk: float = 0
    trunk_twist: float = 0
    neck: float = 0
    knee: float = 0
    upper_arm: float = 0
    elbow: float = 80  # 0 is a straight arm
    wrist: float = 0


def angles(joints: Joints) -> Angles:
    """Read the joint angles off a posture."""
    raise NotImplementedError


def reba(angles: Angles, *, load_kg: float, grip: Grip, repetitive: bool) -> Reba:
    raise NotImplementedError
