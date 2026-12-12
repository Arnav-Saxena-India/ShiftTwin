from fastapi.testclient import TestClient

from shifttwin_contracts import Assessment, OptimiseResult, ShiftReplay
from shifttwin_engine.service import app

client = TestClient(app)


def test_every_route_answers_with_the_agreed_shape(task, population):
    body = {
        "task": task.model_dump(mode="json"),
        "population": [w.model_dump(mode="json") for w in population],
    }
    for path, shape in [("assess", Assessment), ("replay", ShiftReplay), ("optimise", OptimiseResult)]:
        response = client.post(f"/engine/{path}", json=body)
        assert response.status_code == 200, response.text
        shape.model_validate(response.json())
