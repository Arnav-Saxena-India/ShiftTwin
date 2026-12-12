import pytest

from shifttwin_contracts import Grip, Joint
from shifttwin_engine.posture import keyframes, lever_arm_cm, reach
from shifttwin_engine.reba import Angles, angles, reba


def test_standing_relaxed_is_the_lowest_score():
    result = reba(Angles(), load_kg=1, grip=Grip.GOOD, repetitive=False)
    assert (result.score, result.level) == (1, "negligible")


def test_each_strain_makes_reba_worse():
    easy = dict(load_kg=1, grip=Grip.GOOD, repetitive=False)
    base = reba(Angles(trunk=30), **easy).score
    assert reba(Angles(trunk=70), **easy).score > base
    assert reba(Angles(trunk=30, trunk_twist=30), **easy).score > base
    assert reba(Angles(trunk=30), **{**easy, "load_kg": 15}).score > base


def test_hands_reach_the_point_for_every_body(population):
    for worker in population:
        joints = reach(worker, distance_cm=45, height_cm=40, turn_deg=0)
        x = (joints[Joint.HAND_L][0] + joints[Joint.HAND_R][0]) / 2
        y = (joints[Joint.HAND_L][1] + joints[Joint.HAND_R][1]) / 2
        assert x == pytest.approx(0.45, abs=0.02)
        assert y == pytest.approx(0.40, abs=0.02)


def test_bones_keep_their_length(population):
    """A body that stretches to reach would make a bad layout look fine."""

    def length(joints, a, b):
        return sum((p - q) ** 2 for p, q in zip(joints[a], joints[b])) ** 0.5

    worker = population[0]
    low = reach(worker, distance_cm=50, height_cm=20, turn_deg=0)
    high = reach(worker, distance_cm=30, height_cm=100, turn_deg=0)
    for a, b in [("hip_l", "knee_l"), ("knee_l", "ankle_l"), ("shoulder_l", "elbow_l"), ("elbow_l", "wrist_l")]:
        assert length(low, a, b) == pytest.approx(length(high, a, b), abs=0.005)


def test_a_low_bin_bends_the_back_more(population):
    low = angles(reach(population[1], distance_cm=40, height_cm=25, turn_deg=0))
    high = angles(reach(population[1], distance_cm=40, height_cm=85, turn_deg=0))
    assert low.trunk + low.knee > high.trunk + high.knee


def test_a_closer_bin_shortens_the_lever_arm(population):
    far = lever_arm_cm(reach(population[1], distance_cm=60, height_cm=80, turn_deg=0))
    near = lever_arm_cm(reach(population[1], distance_cm=30, height_cm=80, turn_deg=0))
    assert near < far


def test_replay_starts_and_ends_standing(population, task):
    frames = keyframes(population[1], task.layout)
    assert [f.phase for f in frames] == ["stand", "pick", "lift", "place", "stand"]
    assert (frames[0].at, frames[-1].at) == (0, 1)
    assert all(set(f.joints) == set(Joint) for f in frames)
