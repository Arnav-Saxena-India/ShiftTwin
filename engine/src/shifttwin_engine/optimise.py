"""Searches layouts for the least work that makes the station safe.

Two goals pull against each other: less back damage for the worst-off worker,
and less of the station to move. Search both with Optuna's NSGAIISampler, keep
the trade-off front, then recommend the lowest-effort layout whose lifting
index is 1.0 or less. If no layout reaches 1.0, recommend the safest one.
"""

from shifttwin_contracts import Layout, OptimiseRequest, OptimiseResult


def effort(before: Layout, after: Layout) -> float:
    """0 when nothing moves, 100 when everything moves as far as it can."""
    raise NotImplementedError


def optimise(request: OptimiseRequest) -> OptimiseResult:
    raise NotImplementedError
