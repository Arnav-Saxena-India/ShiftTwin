import pytest

from shifttwin_contracts import LayoutLimits, OptimiseRequest, Range
from shifttwin_engine import assess, optimise, replay


def test_assessment_names_the_worst_off_worker(task, population):
    result = assess(task, population)
    worst = max(result.workers, key=lambda w: w.shift.damage)
    assert result.worst_worker == worst.worker.label
    assert result.source == "engine"


def test_replay_ends_where_the_assessment_does(task, population):
    end = replay(task, population).samples[-1]
    worst = max(w.shift.damage for w in assess(task, population).workers)
    assert end.hour == pytest.approx(task.shift_hours)
    assert end.damage == pytest.approx(worst, rel=0.02)


def test_the_fix_is_safer_for_every_worker(task, population):
    result = optimise(OptimiseRequest(task=task, population=population, trials=400))
    for before, after in zip(result.before.workers, result.after.workers):
        assert after.shift.damage <= before.shift.damage
    assert result.damage_cut_pct > 0


def test_limits_are_never_broken(task, population):
    limits = LayoutLimits(
        place_height_cm=Range(min=80, max=80), pick_height_cm=Range(min=35, max=60)
    )
    result = optimise(
        OptimiseRequest(task=task, population=population, limits=limits, trials=400)
    )
    for layout in [c.layout for c in result.candidates] + [result.after.layout]:
        assert layout.place_height_cm == 80
        assert 35 <= layout.pick_height_cm <= 60


def test_same_seed_same_answer(task, population):
    request = OptimiseRequest(task=task, population=population, trials=200)
    assert optimise(request).after.layout == optimise(request).after.layout


def test_nothing_beats_a_layout_on_the_front(task, population):
    found = optimise(OptimiseRequest(task=task, population=population, trials=400)).candidates
    for front in (c for c in found if c.on_front):
        assert not any(c.damage < front.damage and c.effort < front.effort for c in found)
