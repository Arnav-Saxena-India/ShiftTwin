"""The shift, hour by hour, for the worst-off worker."""

from shifttwin_contracts import LiftTask, ShiftReplay, Worker


def replay(task: LiftTask, population: list[Worker]) -> ShiftReplay:
    raise NotImplementedError
