"""HTTP routes. Run this module alone with:

    uvicorn shifttwin_advisor.service:app --port 8103 --reload
"""

from fastapi import APIRouter, FastAPI

from shifttwin_contracts import Advice, AdviceRequest, LimitsRequest, ParsedLimits, sample

from .explain import explain
from .limits import parse_limits

router = APIRouter(prefix="/advisor", tags=["advisor"])


@router.post("/limits")
def post_limits(request: LimitsRequest) -> ParsedLimits:
    try:
        return parse_limits(request.text, request.task)
    except NotImplementedError:
        return sample(ParsedLimits, "parsed_limits")


@router.post("/explain")
def post_explain(request: AdviceRequest) -> Advice:
    try:
        return explain(request.task, request.result, request.language)
    except NotImplementedError:
        return sample(Advice, "advice")


app = FastAPI(title="ShiftTwin advisor")
app.include_router(router)
