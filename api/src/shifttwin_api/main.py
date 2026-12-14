"""One service for the website. It stores stations and mounts each module's
routes. It does no calculations of its own.

    uvicorn shifttwin_api.main:app --port 8000 --reload
"""

import os
from collections.abc import Iterator
from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse

from shifttwin_advisor.service import router as advisor_router
from shifttwin_contracts import OptimiseRequest, OptimiseResult, SearchUpdate, Station, StationInput
from shifttwin_engine import live_search
from shifttwin_engine.service import explained, post_optimise
from shifttwin_engine.service import router as engine_router
from shifttwin_vision.service import router as vision_router

from .store import Store


def get_store() -> Store:
    if not hasattr(get_store, "store"):
        get_store.store = Store()
        get_store.store.add_samples()
    return get_store.store


Db = Annotated[Store, Depends(get_store)]

app = FastAPI(title="ShiftTwin")
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("WEB_ORIGINS", "http://localhost:3000").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(engine_router)
app.include_router(vision_router)
app.include_router(advisor_router)


def found(store: Store, station_id: str) -> Station:
    station = store.get(station_id)
    if station is None:
        raise HTTPException(404, "We could not find that station.")
    return station


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/stations")
def list_stations(store: Db) -> list[Station]:
    return store.all()


@app.post("/stations", status_code=201)
def create_station(data: StationInput, store: Db) -> Station:
    return store.create(data)


@app.get("/stations/{station_id}")
def get_station(station_id: str, store: Db) -> Station:
    return found(store, station_id)


@app.put("/stations/{station_id}")
def update_station(station_id: str, data: StationInput, store: Db) -> Station:
    """New inputs make the old result wrong, so it is cleared."""
    old = found(store, station_id)
    station = Station(id=old.id, created_at=old.created_at, **data.model_dump())
    store.save(station)
    return station


@app.delete("/stations/{station_id}", status_code=204)
def delete_station(station_id: str, store: Db) -> Response:
    if not store.delete(station_id):
        raise HTTPException(404, "We could not find that station.")
    return Response(status_code=204)


@app.post("/stations/{station_id}/optimise")
def optimise_station(station_id: str, store: Db) -> Station:
    station = found(store, station_id)
    return save_result(store, station, post_optimise(question(station)))


@app.post("/stations/{station_id}/search", response_class=StreamingResponse)
def search_station(station_id: str, store: Db) -> StreamingResponse:
    """The same search as `optimise`, sent while it runs: one `SearchUpdate` on
    each line. The result is saved before the last line goes out."""
    station = found(store, station_id)

    def lines() -> Iterator[str]:
        try:
            with explained():
                for update in live_search(question(station)):
                    if update.result:
                        save_result(store, station, update.result)
                    yield update.model_dump_json() + "\n"
        except HTTPException as problem:  # too late to answer with an error code
            yield SearchUpdate(problem=problem.detail).model_dump_json() + "\n"

    return StreamingResponse(lines(), media_type="application/x-ndjson")


def question(station: Station) -> OptimiseRequest:
    return OptimiseRequest(task=station.task, population=station.population, limits=station.limits)


def save_result(store: Store, station: Station, result: OptimiseResult) -> Station:
    station.result = result
    # The search takes seconds. If someone edited or deleted the station meanwhile,
    # saving now would undo their change.
    if found(store, station.id).model_dump(exclude={"result"}) != station.model_dump(exclude={"result"}):
        raise HTTPException(409, "Someone changed this station during the search. Please run it again.")
    store.save(station)
    return station
