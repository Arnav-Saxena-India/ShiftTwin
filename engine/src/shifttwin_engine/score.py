"""Everything we know about one layout, for every body size."""

from shifttwin_contracts import Assessment, LiftTask, Worker


def assess(task: LiftTask, population: list[Worker]) -> Assessment:
    raise NotImplementedError
