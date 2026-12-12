"""Explains a fix to the person who has to carry it out.

Every number in the text must come from the result it is given. The model never
calculates and never invents one.
"""

from shifttwin_contracts import Advice, Language, LiftTask, OptimiseResult


def explain(task: LiftTask, result: OptimiseResult, language: Language) -> Advice:
    raise NotImplementedError
