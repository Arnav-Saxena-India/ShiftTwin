"""One service for the website. It stores stations and mounts each module's
routes. It does no calculations of its own.

    uvicorn shifttwin_api.main:app --port 8000 --reload
"""

import os
from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware

from shifttwin_advisor.service import router as advisor_router
from shifttwin_contracts import OptimiseRequest, Station, StationInput
from shifttwin_engine.service import post_optimise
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
    station.result = post_optimise(
        OptimiseRequest(
            task=station.task, population=station.population, limits=station.limits
        )
    )
    # The search takes seconds. If someone edited or deleted the station meanwhile,
    # saving now would undo their change.
    if found(store, station_id).model_dump(exclude={"result"}) != station.model_dump(exclude={"result"}):
        raise HTTPException(409, "Someone changed this station during the search. Please run it again.")
    store.save(station)
    return station
