"""CCTV clip in, raw MediaPipe landmarks out. The only file that sees footage."""

from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True)
class RawFrame:
    seconds: float
    # 33 MediaPipe world landmarks: (x, y, z, visibility), metres, hip-centred
    landmarks: list[tuple[float, float, float, float]]


def read_video(path: Path, *, max_seconds: float = 40) -> list[RawFrame]:
    """Follow the one worker doing the lifting, even if others walk past.

    Import mediapipe and cv2 inside this function, so the rest of the module
    works on a machine that does not have them installed."""
    raise NotImplementedError
