"""Finds each lift in a clip."""

from dataclasses import dataclass

from shifttwin_contracts import PoseFrame


@dataclass(frozen=True)
class Lift:
    pick: int  # frame index where the hands take the load
    place: int  # frame index where they let it go


def find_lifts(frames: list[PoseFrame]) -> list[Lift]:
    raise NotImplementedError
