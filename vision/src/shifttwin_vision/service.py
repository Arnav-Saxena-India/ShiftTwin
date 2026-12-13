"""HTTP routes. Run this module alone with:

    uvicorn shifttwin_vision.service:app --port 8102 --reload
"""

import tempfile
from pathlib import Path
from typing import Annotated

from fastapi import APIRouter, FastAPI, File, Form, HTTPException, UploadFile

from shifttwin_contracts import VideoMeasurement

from .body import to_station_axes
from .landmarks import read_video
from .measure import measure, with_camera_checks

MAX_BYTES = 30 * 1024 * 1024  # Cloud Run refuses anything over 32 MB
# CCTV recorders often export AVI or MKV
ALLOWED = {".mp4", ".mov", ".webm", ".avi", ".mkv"}

router = APIRouter(prefix="/vision", tags=["vision"])


@router.post("/measure")
def post_measure(
    video: Annotated[UploadFile, File()],
    stature_cm: Annotated[float, Form(ge=120, le=220)],
) -> VideoMeasurement:
    suffix = Path(video.filename or "").suffix.lower()
    if suffix not in ALLOWED:
        raise HTTPException(415, "Upload an MP4, AVI, MKV, MOV or WebM clip.")
    data = video.file.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise HTTPException(413, "That clip is over 30 MB. Trim it to 30 seconds.")

    # The clip exists only inside this block. We keep joint positions, never
    # the footage.
    with tempfile.TemporaryDirectory() as folder:
        path = Path(folder) / f"clip{suffix}"
        path.write_bytes(data)
        try:
            raw = read_video(path)
            if len(raw) < 2:
                raise HTTPException(422, "We could not see a person in that clip.")
            fps = (len(raw) - 1) / (raw[-1].seconds - raw[0].seconds)
            found = measure(to_station_axes(raw, stature_cm=stature_cm), fps=fps)
            return with_camera_checks(found, raw)
        except ImportError:  # installed without vision[video]
            raise HTTPException(503, "Measuring clips isn't set up on this server. Please type the numbers in.")
        except ValueError:  # body.py could not make sense of the pose
            raise HTTPException(422, "We could not follow the worker in that clip. Try one that shows the whole body.")


app = FastAPI(title="ShiftTwin vision")
app.include_router(router)
