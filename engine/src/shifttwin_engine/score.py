"""Everything we know about one layout, for every body size."""

import numpy as np

from shifttwin_contracts import Assessment, LiftTask, ShiftLoad, Worker, WorkerAssessment

from .lifft import damage, risk
from .niosh import niosh
from .posture import keyframes, lever_arm_cm, lever_arms_m
from .reba import angles, reba

GRAVITY = 9.81


def total_lifts(task: LiftTask) -> int:
    return max(1, round(task.lifts_per_hour * task.shift_hours))


def assess_worker(task: LiftTask, worker: Worker) -> WorkerAssessment:
    """The harder end of the lift decides both scores."""
    frames = keyframes(worker, task.layout, load_kg=task.load_kg)
    ends = [frame.joints for frame in frames if frame.phase in ("pick", "place")]
    lifts = total_lifts(task)
    moment = task.load_kg * GRAVITY * max(lever_arm_cm(joints) for joints in ends) / 100
    dose = damage(moment, lifts)
    postures = [
        reba(
            angles(joints),
            load_kg=task.load_kg,
            grip=task.grip,
            repetitive=task.lifts_per_hour > 4 * 60,
        )
        for joints in ends
    ]
    return WorkerAssessment(
        worker=worker,
        reba=max(postures, key=lambda r: r.score),
        shift=ShiftLoad(moment_nm=moment, lifts=lifts, damage=dose, risk=risk(dose)),
        keyframes=frames,
    )


def assess(task: LiftTask, population: list[Worker]) -> Assessment:
    workers = [assess_worker(task, worker) for worker in population]
    return Assessment(
        layout=task.layout,
        niosh=niosh(task),
        workers=workers,
        worst_worker=max(workers, key=lambda w: w.shift.damage).worker.label,
        source="engine",
    )


def damages(task: LiftTask, worker: Worker, pick, place) -> np.ndarray:
    """One worker's daily damage for many layouts at once, without the postures.

    `pick` and `place` are (distances, heights) in cm. Damage is infinite where
    the worker can't reach, because that layout is not an option."""
    levers = [
        lever_arms_m(worker, distance_cm=distance, height_cm=height, load_kg=task.load_kg)
        for distance, height in (pick, place)
    ]
    moments = task.load_kg * GRAVITY * np.maximum(*levers)
    lifts = total_lifts(task)
    return np.array([damage(m, lifts) if np.isfinite(m) else np.inf for m in moments])
