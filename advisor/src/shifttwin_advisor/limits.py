"""Plain language in, hard limits for the optimiser out.

"We can't move the conveyor, and nothing above 110 cm" becomes ranges the
optimiser is never allowed to leave. This is the job we fine-tune a model for:
it is the part formulas cannot do.
"""

from shifttwin_contracts import LiftTask, ParsedLimits


def parse_limits(text: str, task: LiftTask) -> ParsedLimits:
    """Try the model first and fall back to rules. Anything you are not sure of
    goes into `not_understood`. Never drop a phrase silently."""
    raise NotImplementedError
