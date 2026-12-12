"""Revised NIOSH lifting equation (Waters et al., 1993), metric form.

RWL = 23 kg x HM x VM x DM x AM x FM x CM
Lifting index = load / RWL, taking the lower RWL of the origin and destination.
"""

from shifttwin_contracts import Grip, LiftTask, Niosh, NioshPoint


def point(
    *,
    horizontal_cm: float,
    vertical_cm: float,
    travel_cm: float,
    turn_deg: float,
    lifts_per_min: float,
    hours: float,
    grip: Grip,
) -> NioshPoint:
    """The six multipliers and the weight limit at one end of the lift."""
    raise NotImplementedError


def niosh(task: LiftTask) -> Niosh:
    """Both ends of the lift, and the index of the worse one."""
    raise NotImplementedError
