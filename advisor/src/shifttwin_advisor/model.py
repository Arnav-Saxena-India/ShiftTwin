"""The one place that talks to a language model."""


class ModelUnavailable(Exception):
    """No key, no network, a timeout, or an answer that is not valid JSON."""


def ask_json(system: str, user: str) -> dict:
    """Call the chat model set by MODEL_URL, MODEL_NAME and MODEL_KEY and return
    its JSON answer. Raise ModelUnavailable for every kind of failure, so that
    callers have one thing to catch before they use the rules instead."""
    raise ModelUnavailable("not written yet")
