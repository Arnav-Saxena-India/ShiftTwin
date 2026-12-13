import pytest

from shifttwin_advisor.limits import parse_limits


@pytest.mark.parametrize(
    ("text", "field", "low", "high"),
    [
        ("We can't move the conveyor", "place_height_cm", 80, 80),
        ("The conveyor is bolted down", "place_height_cm", 80, 80),
        ("The bin can't go higher than 90 cm", "pick_height_cm", None, 90),
        ("Keep the bin at least 40 cm off the floor", "pick_height_cm", 40, None),
        ("bin height must stay between 50 and 90 cm", "pick_height_cm", 50, 90),
        ("Nothing above 1.1 m", "pick_height_cm", None, 110),
    ],
)
def test_common_phrases(task, text, field, low, high):
    found = getattr(parse_limits(text, task).limits, field)
    assert found is not None
    if low is not None:
        assert found.min == pytest.approx(low)
    if high is not None:
        assert found.max == pytest.approx(high)


def test_two_limits_in_one_sentence(task):
    limits = parse_limits("We can't move the conveyor and the bin can't go above 90 cm", task).limits
    assert limits.place_height_cm.min == limits.place_height_cm.max == 80
    assert limits.pick_height_cm.max == 90


def test_what_it_cannot_read_is_reported(task):
    result = parse_limits("The night manager hates yellow paint", task)
    assert result.limits.model_dump(exclude_none=True) == {}
    assert result.not_understood


def test_works_without_a_model(task):
    assert parse_limits("We can't move the conveyor", task).written_by == "rules"


@pytest.mark.parametrize(
    "text",
    ["The bin isn't allowed above 90 cm", "The bin doesn't go higher than 90 cm", "Bins aren't allowed over 90 cm"],
)
def test_any_negation_keeps_a_ceiling_a_ceiling(task, text):
    limit = parse_limits(text, task).limits.pick_height_cm
    assert limit.max == 90 and limit.min < 90


def test_a_word_ending_in_nt_is_not_a_negation(task):
    assert parse_limits("Keep the pick-up point above 40 cm", task).limits.pick_height_cm.min == 40
