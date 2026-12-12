"""HTTP routes. Run this module alone with:

    uvicorn shifttwin_engine.service:app --port 8101 --reload

Until a function is written, its route answers with sample data marked
"source": "sample", so the website can be built at the same time.
"""

from fastapi import APIRouter, FastAPI

from shifttwin_contracts import (
    Assessment,
    AssessRequest,
    OptimiseRequest,
    OptimiseResult,
    ShiftReplay,
    sample,
)

from .optimise import optimise
from .replay import replay
from .score import assess

router = APIRouter(prefix="/engine", tags=["engine"])


@router.post("/assess")
def post_assess(request: AssessRequest) -> Assessment:
    try:
        return assess(request.task, request.population)
    except NotImplementedError:
        return sample(Assessment, "assessment")


@router.post("/replay")
def post_replay(request: AssessRequest) -> ShiftReplay:
    try:
        return replay(request.task, request.population)
    except NotImplementedError:
        return sample(ShiftReplay, "shift_replay")


@router.post("/optimise")
def post_optimise(request: OptimiseRequest) -> OptimiseResult:
    try:
        return optimise(request)
    except NotImplementedError:
        return sample(OptimiseResult, "optimise_result")


app = FastAPI(title="ShiftTwin engine")
app.include_router(router)
